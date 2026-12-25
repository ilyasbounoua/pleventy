import type { PriceType } from "../sources/types.ts";
import { sql } from "./db.ts";
import { type Filters, PAGE_SIZE } from "./filters.ts";

export const TIMEZONE = "Europe/Paris";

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
  checkedAt: Date;
  nextSession: Date | null;
  isOneOff: boolean;
  distance: number | null;
  total: number;
};

export async function findEvents(filters: Filters): Promise<EventRow[]> {
  const {
    from,
    to,
    priceMin,
    priceMax,
    age,
    kind,
    place,
    lat,
    lon,
    radius,
    page,
  } = filters;
  const here =
    lat === null || lon === null
      ? null
      : sql`ST_MakePoint(${lon}, ${lat})::geography`;

  return sql<EventRow[]>`
    SELECT
      e.id, e.source, e.url, e.title, e.summary, e.venue, e.address,
      e.start_date::text AS "startDate", e.end_date::text AS "endDate",
      e.price_type AS "priceType", e.price_min::float8 AS "priceMin",
      e.price_max::float8 AS "priceMax", e.audience_text AS "audienceText",
      e.age_min AS "ageMin", e.age_max AS "ageMax",
      e.checked_at AS "checkedAt", s.starts_at AS "nextSession",
      e.is_one_off AS "isOneOff",
      ${here ? sql`ST_Distance(e.location, ${here})` : sql`NULL::float8`} AS distance,
      count(*) OVER ()::int AS total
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
    WHERE e.status = 'approved'
      AND (
        s.starts_at IS NOT NULL
        OR (NOT e.has_sessions AND e.start_date <= ${to}::date AND e.end_date >= ${from}::date)
      )
      ${priceMin === null ? sql`` : sql`AND (e.price_max IS NULL OR e.price_max >= ${priceMin})`}
      ${priceMax === null ? sql`` : sql`AND (e.price_min <= ${priceMax} OR (e.price_min IS NULL AND (e.price_type <> 'paid' OR ${priceMax > 0})))`}
      ${place === null ? sql`` : sql`AND ${place} IN (e.city, e.postal_code)`}
      ${age === null ? sql`` : sql`AND coalesce(e.age_min, 0) <= ${age} AND coalesce(e.age_max, 999) >= ${age}`}
      ${kind === null ? sql`` : sql`AND e.is_one_off = ${kind === "one-off"}`}
      ${here ? sql`AND ST_DWithin(e.location, ${here}, ${radius * 1000})` : sql``}
    ORDER BY e.is_one_off DESC, s.starts_at NULLS LAST, e.end_date, e.id
    LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}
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
