import { sql } from "./db.ts";

const TIMEZONE = "Europe/Paris";
const PREFERRED_SOURCES = ["paris-opendata", "community"];
const VENUE_IN_TITLE =
  "\\s*(\\s[-–]|,)\\s[^-–]*(th[ée][âa]tre|salle|paris|tourn[ée]e|galerie|mus[ée]e|essa[iï]on).*$";
const MAX_DISTANCE_METERS = 300;

export async function markDuplicates() {
  return sql.begin(async (tx) => {
    await tx`UPDATE events SET duplicate_of = NULL WHERE duplicate_of IS NOT NULL`;
    await tx`
      CREATE TEMP TABLE days ON COMMIT DROP AS
      SELECT
        e.id, e.source, e.location,
        regexp_replace(e.title, ${VENUE_IN_TITLE}, '', 'i') AS title,
        coalesce(array_position(${PREFERRED_SOURCES}::text[], e.source), 9) * 2
          + (e.price_type = 'unknown')::int AS rank,
        (s.starts_at AT TIME ZONE ${TIMEZONE})::date AS day,
        array_agg(s.starts_at) AS starts
      FROM events e JOIN sessions s ON s.event_id = e.id
      WHERE e.status = 'approved' AND e.location IS NOT NULL
        AND s.starts_at >= now()
      GROUP BY e.id, day
    `;
    await tx`CREATE INDEX ON days USING gist (location)`;
    await tx`CREATE INDEX ON days (day)`;
    await tx`ANALYZE days`;
    const rows = await tx`
      WITH pairs AS (
        SELECT copy.id AS copy_id, original.id AS original_id, original.rank,
          count(*) AS shared_days
        FROM days copy
        JOIN days original ON original.day = copy.day
          AND (original.rank, original.id) < (copy.rank, copy.id)
          AND NOT (original.source = copy.source AND copy.source = ${PREFERRED_SOURCES[0]})
          AND ST_DWithin(original.location, copy.location, ${MAX_DISTANCE_METERS})
          AND (
            similarity(original.title, copy.title) > 0.7
            OR (
              original.starts && copy.starts
              AND length(original.title) > 3 AND length(copy.title) > 3
              AND (
                similarity(original.title, copy.title) > 0.5
                OR greatest(
                  word_similarity(original.title, copy.title),
                  word_similarity(copy.title, original.title)
                ) > 0.8
              )
            )
          )
        GROUP BY copy.id, original.id, original.rank
      ), best AS (
        SELECT DISTINCT ON (copy_id) copy_id, original_id
        FROM pairs
        WHERE shared_days * 2 >= (SELECT count(*) FROM days WHERE id = copy_id)
        ORDER BY copy_id, rank, original_id
      )
      UPDATE events SET duplicate_of = best.original_id
      FROM best WHERE events.id = best.copy_id
      RETURNING events.id
    `;
    return rows.length;
  });
}
