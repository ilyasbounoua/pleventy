import { findCopies, type Pair } from "./copies.ts";
import { sql } from "./db.ts";

const TIMEZONE = "Europe/Paris";
const PREFERRED_SOURCES = ["paris-opendata", "community"];
const VENUE_IN_TITLE =
  "\\s*(\\s[-–]|,)\\s[^-–]*(th[ée][âa]tre|salle|paris|tourn[ée]e|galerie|mus[ée]e|essa[iï]on).*$";
const PART_IN_TITLE =
  "\\m(?:programme|partie|part|volume|vol|[ée]pisode|acte|jour|day)\\M\\.?\\s*(\\w+)";
const FORMAT_IN_TITLE =
  "\\m(visites?(?:\\s+\\w+)?|ateliers?|brunch|d[iî]ner|d[ée]jeuner)\\M";
const SAME_PLACE_METERS = 300;

export async function markDuplicates() {
  return sql.begin(async (tx) => {
    await tx`UPDATE events SET duplicate_of = NULL WHERE duplicate_of IS NOT NULL`;
    await tx`
      CREATE TEMP TABLE days ON COMMIT DROP AS
      SELECT
        event_id AS id,
        (starts_at AT TIME ZONE ${TIMEZONE})::date AS day,
        array_agg(starts_at) AS starts
      FROM sessions WHERE starts_at >= now()
      GROUP BY event_id, day
    `;
    await tx`CREATE INDEX ON days (id, day)`;
    await tx`ANALYZE days`;
    await tx`
      CREATE TEMP TABLE listings ON COMMIT DROP AS
      SELECT
        e.id, e.source, e.location, e.postal_code,
        CASE WHEN e.venue = e.city THEN NULL ELSE e.venue END AS venue,
        lower(substring(e.title FROM ${`(?i)${PART_IN_TITLE}`})) AS part,
        lower(substring(e.title FROM ${`(?i)${FORMAT_IN_TITLE}`})) AS format,
        regexp_replace(e.title, ${VENUE_IN_TITLE}, '', 'i') AS title,
        coalesce(array_position(${PREFERRED_SOURCES}::text[], e.source), 9) * 2
          + (e.price_type = 'unknown')::int AS rank,
        coalesce(similarity(e.title, e.venue) > 0.85, false) AS is_venue,
        size.days, size.first_day, size.last_day
      FROM events e
      JOIN (
        SELECT id, count(*)::int AS days, min(day) AS first_day, max(day) AS last_day
        FROM days GROUP BY id
      ) size ON size.id = e.id
      WHERE e.status = 'approved'
    `;
    await tx`CREATE INDEX ON listings USING gist (location)`;
    await tx`ANALYZE listings`;
    const pairs = await tx<Pair[]>`
      WITH near AS MATERIALIZED (
        SELECT a.id AS a, b.id AS b, true AS same_place
        FROM listings a
        JOIN listings b ON a.id < b.id
          AND ST_DWithin(a.location, b.location, ${SAME_PLACE_METERS})
        UNION ALL
        SELECT a.id, b.id, false
        FROM listings a
        JOIN listings b ON a.id < b.id
          AND a.postal_code = b.postal_code
          AND a.first_day <= b.last_day AND b.first_day <= a.last_day
          AND ST_DWithin(a.location, b.location, ${SAME_PLACE_METERS}) IS NOT TRUE
          AND (
            a.venue IS NULL OR b.venue IS NULL
            OR greatest(
              word_similarity(a.venue, b.venue), word_similarity(b.venue, a.venue)
            ) > 0.6
          )
      ), candidates AS MATERIALIZED (
        SELECT near.*, a.rank AS a_rank, b.rank AS b_rank,
          a.days AS a_days, b.days AS b_days, a.title AS a_title, b.title AS b_title,
          least(length(a.title), length(b.title)) > 3
            AND NOT a.is_venue AND NOT b.is_venue AS is_specific
        FROM near
        JOIN listings a ON a.id = near.a
        JOIN listings b ON b.id = near.b
        WHERE a.first_day <= b.last_day AND b.first_day <= a.last_day
          AND NOT (a.source = b.source AND a.source = ${PREFERRED_SOURCES[0]})
          AND a.format IS NOT DISTINCT FROM b.format
          AND (a.part IS NULL OR b.part IS NULL OR a.part = b.part)
      ), alike AS MATERIALIZED (
        SELECT *, similarity(a_title, b_title) AS likeness
        FROM candidates
        WHERE similarity(a_title, b_title) > 0.5
          OR (
            is_specific
            AND greatest(
              word_similarity(a_title, b_title), word_similarity(b_title, a_title)
            ) > 0.8
          )
      )
      SELECT a::text, b::text, a_rank AS "aRank", b_rank AS "bRank",
        a_days AS "aDays", b_days AS "bDays",
        count(*)::int AS "sharedDays",
        (count(*) FILTER (WHERE x.starts && y.starts))::int AS "sameStarts",
        likeness > 0.8 AS "sameTitle"
      FROM alike
      JOIN days x ON x.id = a
      JOIN days y ON y.id = b AND y.day = x.day
      WHERE (likeness > 0.7 OR (is_specific AND x.starts && y.starts))
        AND (same_place OR x.starts && y.starts)
      GROUP BY a, b, a_rank, b_rank, a_days, b_days, likeness
      ORDER BY alike.a, alike.b
    `;
    const copies = findCopies(pairs);
    await tx`
      UPDATE events SET duplicate_of = found.original::bigint
      FROM unnest(${[...copies.keys()]}::text[], ${[...copies.values()]}::text[])
        AS found(copy, original)
      WHERE events.id = found.copy::bigint
    `;
    await tx`
      UPDATE events SET price_type = known.price_type, price_min = known.price_min,
        price_max = known.price_max, price_text = known.price_text
      FROM (
        SELECT DISTINCT ON (duplicate_of) * FROM events
        WHERE duplicate_of IS NOT NULL AND price_type <> 'unknown'
        ORDER BY duplicate_of, price_min IS NULL, id
      ) known
      WHERE events.id = known.duplicate_of AND events.price_type = 'unknown'
    `;
    return copies.size;
  });
}
