import type { PriceType } from "../sources/types.ts";
import type { Category } from "./categories.ts";
import { sql } from "./db.ts";
import { type Filters, PAGE_SIZE, TIMEZONE } from "./filters.ts";
import { districtNumber, simplify } from "./places.ts";
import { searchWords } from "./search.ts";

export type EventRow = {
  id: string;
  source: string;
  url: string;
  title: string;
  summary: string | null;
  venue: string | null;
  address: string | null;
  city: string | null;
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
      e.id, e.source, e.url, e.title, e.summary, e.venue, e.address, e.city, e.categories,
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

const SOONEST = sql`e."isOneOff" DESC, e."nextSession" NULLS LAST, e."endDate", e.id`;

function order({ sort, direction, q, categories }: Filters) {
  const way = direction === "desc" ? sql`DESC NULLS LAST` : sql`ASC NULLS LAST`;
  if (sort === "date") {
    return sql`
      e.day ${way}, e."isOneOff" DESC, e."nextSession" ${way}, e."endDate", e.id
    `;
  }
  if (sort === "price") {
    return sql`
      CASE WHEN e."priceType" = 'free' THEN 0 ELSE e."priceMin" END ${way},
      ${SOONEST}
    `;
  }
  if (sort === "distance") return sql`e.distance ${way}, ${SOONEST}`;
  const best = q
    ? sql`strict_word_similarity(${simplify(q)}, e.title) >= 0.5 DESC,`
    : sql``;
  if (categories.length === 1) return sql`${best} e.day, ${SOONEST}`;
  return sql`
    ${best} e.day,
    row_number() OVER (PARTITION BY e.day, e.slot ORDER BY e.turn, ${SOONEST}),
    e.slot
  `;
}

export async function findEvents(filters: Filters): Promise<EventRow[]> {
  return sql<EventRow[]>`
    SELECT e.* FROM (
      SELECT e.*, row_number() OVER (
        PARTITION BY e.day, e.categories[1] ORDER BY ${SOONEST}
      ) AS turn
      FROM (
        SELECT ${columns(filters)}, count(*) OVER ()::int AS total,
          coalesce((s.starts_at AT TIME ZONE ${TIMEZONE})::date, ${filters.from}::date) AS day,
          CASE
            WHEN e.categories[1] = 'music' THEN 1
            WHEN e.categories[1] IN ('theatre', 'comedy', 'dance', 'circus') THEN 2
            WHEN e.categories[1] = 'exhibition' THEN 3
            ELSE 4
          END AS slot
        ${matching(filters)}
      ) e
    ) e
    ORDER BY ${order(filters)}
    LIMIT ${PAGE_SIZE} OFFSET ${(filters.page - 1) * PAGE_SIZE}
  `;
}

export type DetailsRow = Pick<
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
>;

export async function findDetails(ids: string[], filters: Filters) {
  return sql<DetailsRow[]>`
    SELECT
      e.url, e.title, e.start_date::text AS "startDate",
      e.end_date::text AS "endDate", s.starts_at AS "nextSession",
      e.is_one_off AS "isOneOff", e.price_type AS "priceType",
      e.price_min::float8 AS "priceMin", e.price_max::float8 AS "priceMax"
    ${matching(filters)} AND e.id = ANY(${ids}::bigint[])
    ORDER BY s.starts_at NULLS LAST, e.id
  `;
}

export async function findPoints(filters: Filters) {
  return sql<{ id: string; lon: number; lat: number }[]>`
    SELECT
      e.id,
      round(ST_X(e.location::geometry)::numeric, 5)::float8 AS lon,
      round(ST_Y(e.location::geometry)::numeric, 5)::float8 AS lat
    ${matching(filters)} AND e.location IS NOT NULL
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

const MAIN_CITIES = [
  "Paris",
  "Marseille",
  "Lyon",
  "Toulouse",
  "Nantes",
  "Bordeaux",
  "Lille",
  "Rennes",
  "Strasbourg",
  "Montpellier",
  "Rouen",
  "Grenoble",
  "Clermont-Ferrand",
  "Brest",
  "Caen",
  "Tours",
  "Dijon",
];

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
    ORDER BY array_position(${MAIN_CITIES}::text[], city), city
  `;
  return rows.flatMap(({ city, postalCodes }) => [
    { value: city, label: city },
    ...postalCodes.flatMap((code) => {
      const number = districtNumber(city, code);
      return number === null
        ? []
        : [
            {
              value: code,
              label: `${city} ${number}${number === 1 ? "er" : "e"}`,
            },
          ];
    }),
  ]);
}
