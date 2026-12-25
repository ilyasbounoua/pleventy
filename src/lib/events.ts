import type { PriceType } from "../sources/types.ts";
import type { Category } from "./categories.ts";
import { sql } from "./db.ts";
import { type Filters, PAGE_SIZE, parseFilters, TIMEZONE } from "./filters.ts";
import { simplify } from "./places.ts";
import { searchWords } from "./search.ts";

export type EventRow = {
  id: string;
  source: string;
  url: string;
  title: string;
  summary: string | null;
  venue: string | null;
  address: string | null;
  startDate: string;
  endDate: string;
  priceType: PriceType;
  priceMin: number | null;
  priceMax: number | null;
  ageMin: number | null;
  ageMax: number | null;
  audienceText: string | null;
  categories: Category[];
  soldOut: boolean;
  alsoFrom: { source: string; url: string }[];
  checkedAt: Date;
  nextSession: Date | null;
  isOneOff: boolean;
  distance: number | null;
  total: number;
};

function position({ lat, lon }: Filters) {
  return lat === null || lon === null
    ? null
    : sql`ST_MakePoint(${lon}, ${lat})::geography`;
}

function matching(filters: Filters) {
  const {
    q,
    from,
    to,
    priceMin,
    priceMax,
    age,
    kind,
    place,
    radius,
    categories,
  } = filters;
  const words = searchWords(q);
  const here = position(filters);
  return sql`
    FROM events e
    LEFT JOIN LATERAL (
      SELECT starts_at FROM sessions
      WHERE event_id = e.id
        AND coalesce(ends_at, starts_at) >= now()
        AND starts_at >= ${from}::date::timestamp AT TIME ZONE ${TIMEZONE}
        AND starts_at < (${to}::date + 1)::timestamp AT TIME ZONE ${TIMEZONE}
      ORDER BY starts_at
      LIMIT 1
    ) s ON true
    WHERE e.status = 'approved' AND e.duplicate_of IS NULL
      AND (
        s.starts_at IS NOT NULL
        OR (NOT e.has_sessions AND e.start_date <= ${to}::date AND e.end_date >= ${from}::date)
      )
      ${priceMin === null ? sql`` : sql`AND (e.price_max IS NULL OR e.price_max >= ${priceMin})`}
      ${priceMax === null ? sql`` : sql`AND (e.price_min <= ${priceMax} OR (e.price_min IS NULL AND (e.price_type = 'conditional' OR ${priceMax > 0})))`}
      ${place === null ? sql`` : sql`AND ${place} IN (e.city, e.postal_code)`}
      ${age === null ? sql`` : sql`AND coalesce(e.age_min, 0) <= ${age} AND coalesce(e.age_max, 999) >= ${age}`}
      ${categories.length === 0 ? sql`` : sql`AND e.categories && ${categories}::text[]`}
      ${
        words.length === 0
          ? sql``
          : words.map(
              (word) => sql`AND (
        e.search_text LIKE ANY(${["", "s", "x", "es"].map((end) => `% ${word}${end} %`)}::text[])
        OR (length(${word}::text) > 4 AND strict_word_similarity(${word}, e.title) >= 0.6)
      )`,
            )
      }
      ${kind === null ? sql`` : sql`AND e.is_one_off = ${kind === "one-off"}`}
      ${here ? sql`AND ST_DWithin(e.location, ${here}, ${radius * 1000})` : sql``}
  `;
}

function columns(filters: Filters) {
  const here = position(filters);
  return sql`
      e.id, e.source, e.url, e.title, e.summary, e.venue, e.address, e.categories,
      e.sold_out AS "soldOut",
      ARRAY(
        SELECT DISTINCT ON (source) jsonb_build_object('source', source, 'url', url)
        FROM events WHERE duplicate_of = e.id AND source <> e.source
        ORDER BY source, id
      ) AS "alsoFrom",
      e.start_date::text AS "startDate", e.end_date::text AS "endDate",
      e.price_type AS "priceType", e.price_min::float8 AS "priceMin",
      e.price_max::float8 AS "priceMax", e.audience_text AS "audienceText",
      e.age_min AS "ageMin", e.age_max AS "ageMax",
      e.checked_at AS "checkedAt", s.starts_at AS "nextSession",
      e.is_one_off AS "isOneOff",
      ${here ? sql`ST_Distance(e.location, ${here})` : sql`NULL::float8`} AS distance
  `;
}

export async function findEvents(filters: Filters): Promise<EventRow[]> {
  return sql<EventRow[]>`
    SELECT ${columns(filters)}, count(*) OVER ()::int AS total
    ${matching(filters)}
    ORDER BY
      ${filters.q ? sql`strict_word_similarity(${simplify(filters.q)}, e.title) >= 0.5 DESC,` : sql``}
      e.is_one_off DESC, s.starts_at NULLS LAST, e.end_date, e.id
    LIMIT ${PAGE_SIZE} OFFSET ${(filters.page - 1) * PAGE_SIZE}
  `;
}

export async function findFreePicks(
  from: string,
  to: string,
  { place, skipped }: { place: string | null; skipped: Category[] },
  count: number,
): Promise<EventRow[]> {
  const filters = { ...parseFilters({}, from), to, place };
  const picks = await sql<EventRow[]>`
    SELECT ${columns(filters)}, count(*) OVER ()::int AS total
    ${matching(filters)}
      AND e.price_type = 'free' AND NOT e.sold_out AND s.starts_at IS NOT NULL
      AND e.categories[1] <> ALL(${skipped}::text[])
      AND e.title !~* '(don|collecte) d[eu] sang'
    ORDER BY
      row_number() OVER (
        PARTITION BY e.categories[1]
        ORDER BY e.is_one_off DESC, md5(e.id::text || ${from}::text)
      ),
      e.is_one_off DESC, md5(e.id::text || ${from}::text)
    LIMIT ${count * 3}
  `;
  const slots = new Map<string, EventRow>();
  for (const pick of picks) {
    const slot = `${pick.venue ?? pick.id} ${Number(pick.nextSession)}`;
    if (!slots.has(slot)) slots.set(slot, pick);
  }
  return [...slots.values()]
    .slice(0, count)
    .toSorted((a, b) => Number(a.nextSession) - Number(b.nextSession));
}

export type PointRow = Pick<
  EventRow,
  | "url"
  | "title"
  | "startDate"
  | "endDate"
  | "nextSession"
  | "isOneOff"
  | "priceType"
  | "priceMin"
  | "priceMax"
> & { lon: number; lat: number };

export async function findPoints(filters: Filters): Promise<PointRow[]> {
  return sql<PointRow[]>`
    SELECT
      e.url, e.title, e.start_date::text AS "startDate",
      e.end_date::text AS "endDate", s.starts_at AS "nextSession",
      e.is_one_off AS "isOneOff", e.price_type AS "priceType",
      e.price_min::float8 AS "priceMin", e.price_max::float8 AS "priceMax",
      ST_X(e.location::geometry) AS lon, ST_Y(e.location::geometry) AS lat
    ${matching(filters)} AND e.location IS NOT NULL
    LIMIT 5000
  `;
}

export async function findSourceStats() {
  return sql<{ source: string; count: number; checkedAt: Date }[]>`
    SELECT source, count(*)::int, max(checked_at) AS "checkedAt"
    FROM events
    WHERE status = 'approved' AND end_date >= (now() AT TIME ZONE ${TIMEZONE})::date
    GROUP BY source
  `;
}

export type Place = { value: string; label: string };

export async function findPlaces(): Promise<Place[]> {
  const rows = await sql<{ city: string; postalCodes: string[] }[]>`
    SELECT
      city,
      coalesce(array_agg(DISTINCT postal_code) FILTER (WHERE postal_code IS NOT NULL), '{}') AS "postalCodes"
    FROM events
    WHERE status = 'approved' AND city IS NOT NULL
      AND end_date >= (now() AT TIME ZONE ${TIMEZONE})::date
    GROUP BY city
    ORDER BY city <> 'Paris', city
  `;
  return rows.flatMap(({ city, postalCodes }) => [
    { value: city, label: city },
    ...(city === "Paris"
      ? postalCodes.map((code) => {
          const number = Number(code.slice(3));
          return {
            value: code,
            label: `Paris ${number}${number === 1 ? "er" : "e"}`,
          };
        })
      : []),
  ]);
}
