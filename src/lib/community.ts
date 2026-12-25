import { randomUUID } from "node:crypto";
import { sql } from "./db.ts";
import type { Coordinates } from "./geocode.ts";
import { searchableText } from "./places.ts";
import type { Candidate, Verdict } from "./reviewer.ts";
import type { Submission } from "./submission.ts";

const MAX_PER_HOUR = 60;
const REPORTS_TO_HIDE = 3;
const TIMEZONE = "Europe/Paris";

export type SavedSubmission =
  | { result: "saved"; id: string }
  | { result: "busy" }
  | { result: "duplicate"; title: string; url: string };

export async function saveSubmission(
  url: string,
  event: Submission,
  coordinates: Coordinates | null,
): Promise<SavedSubmission> {
  return sql.begin(async (tx): Promise<SavedSubmission> => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('community'))`;
    const [{ count }] = await tx<{ count: number }[]>`
      SELECT count(*)::int FROM events
      WHERE source = 'community' AND created_at > now() - interval '1 hour'
    `;
    if (count >= MAX_PER_HOUR) return { result: "busy" };

    const [duplicate] = await tx<{ title: string; url: string }[]>`
      SELECT e.title, e.url FROM events e
      JOIN sessions s ON s.event_id = e.id
      WHERE e.status IN ('approved', 'pending')
        AND (s.starts_at AT TIME ZONE ${TIMEZONE})::date = ${event.start}::timestamp::date
        AND (
          (e.source = 'community' AND e.url = ${url})
          OR (
            e.city = ${event.city}
            AND e.postal_code IS NOT DISTINCT FROM ${event.postalCode}
            AND (
              similarity(e.title, ${event.title}) > 0.5
              OR (
                s.starts_at = ${event.start}::timestamp AT TIME ZONE ${TIMEZONE}
                AND greatest(
                  word_similarity(e.title, ${event.title}),
                  word_similarity(${event.title}, e.title)
                ) > 0.8
              )
            )
          )
        )
      LIMIT 1
    `;
    if (duplicate) return { result: "duplicate", ...duplicate };

    const id = randomUUID();
    const [row] = await tx<{ id: string }[]>`
      INSERT INTO events (
        source, source_id, url, title, summary, venue, address, city,
        postal_code, location, start_date, end_date, has_sessions, is_one_off,
        price_type, price_min, price_max, age_min, age_max, categories,
        search_text
      ) VALUES (
        'community', ${id}, ${url}, ${event.title}, ${event.summary},
        ${event.venue}, ${event.address}, ${event.city}, ${event.postalCode},
        ${coordinates && tx`ST_MakePoint(${coordinates[0]}, ${coordinates[1]})::geography`},
        ${event.start}::timestamp::date,
        ${event.end ?? event.start}::timestamp::date, true, true,
        ${event.priceType}, ${event.priceMin}, ${event.priceMax},
        ${event.ageMin}, ${event.ageMax}, ${[event.category]},
        ${searchableText(event)}
      )
      RETURNING id
    `;
    await tx`
      INSERT INTO sessions (event_id, starts_at, ends_at) VALUES (
        ${row.id},
        ${event.start}::timestamp AT TIME ZONE ${TIMEZONE},
        ${event.end}::timestamp AT TIME ZONE ${TIMEZONE}
      )
    `;
    return { result: "saved", id };
  });
}

export type SubmissionStatus = {
  title: string;
  status: "pending" | "approved" | "rejected";
  reason: string | null;
};

export async function findSubmission(
  id: string,
): Promise<SubmissionStatus | undefined> {
  const [row] = await sql<SubmissionStatus[]>`
    SELECT title, status, review_reason AS reason FROM events
    WHERE source = 'community' AND source_id = ${id}
  `;
  return row;
}

export async function reportEvent(id: string) {
  await sql`
    UPDATE events SET
      reports = reports + 1,
      status = CASE WHEN reports + 1 >= ${REPORTS_TO_HIDE} THEN 'pending' ELSE status END
    WHERE id = ${id} AND source = 'community' AND status = 'approved'
  `;
}

export async function listToReview() {
  return sql`
    SELECT
      e.source_id AS id, e.status, e.reports, e.url, e.title, e.summary,
      e.categories, e.venue, e.address, e.price_type, e.price_min, e.price_max,
      e.age_min, e.age_max, e.review_reason,
      to_char(s.starts_at AT TIME ZONE ${TIMEZONE}, 'YYYY-MM-DD HH24:MI') AS start
    FROM events e JOIN sessions s ON s.event_id = e.id
    WHERE e.source = 'community'
      AND (e.status = 'pending' OR (e.status = 'approved' AND e.reports > 0))
    ORDER BY e.created_at
  `;
}

export async function listUnjudged() {
  return sql<(Candidate & { id: string; url: string })[]>`
    SELECT
      e.source_id AS id, e.url, e.title, e.summary, e.venue, e.address,
      to_char(s.starts_at AT TIME ZONE ${TIMEZONE}, 'YYYY-MM-DD HH24:MI') AS start
    FROM events e JOIN sessions s ON s.event_id = e.id
    WHERE e.source = 'community' AND e.status = 'pending' AND e.review_reason IS NULL
    ORDER BY e.created_at
  `;
}

export async function saveVerdict(id: string, verdict: Verdict) {
  const status = verdict.status === "unsure" ? "pending" : verdict.status;
  const reason = {
    approved: "auto",
    rejected: verdict.status === "rejected" ? verdict.reason : null,
    unsure: verdict.status === "unsure" ? verdict.why : null,
  }[verdict.status];
  await sql`
    UPDATE events
    SET status = ${status}, review_reason = ${reason}, checked_at = now()
    WHERE source = 'community' AND source_id = ${id}
      AND status = 'pending' AND review_reason IS NULL
  `;
}

export async function reviewEvent(
  id: string,
  status: "approved" | "rejected",
  reason: string,
) {
  const rows = await sql`
    UPDATE events
    SET status = ${status}, review_reason = ${reason}, reports = 0, checked_at = now()
    WHERE source = 'community' AND source_id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}
