import { openAgendaCities, openAgendaParis } from "../sources/openagenda.ts";
import { paris } from "../sources/paris.ts";
import type { Source } from "../sources/types.ts";
import { sql } from "./db.ts";
import { markDuplicates } from "./duplicates.ts";
import { isOuting } from "./outings.ts";
import { isOneOff } from "./parse.ts";
import { searchableText } from "./places.ts";

const sources: Source[] = [paris, openAgendaParis, openAgendaCities];

async function importSource(source: Source) {
  const events = (await source.fetchEvents())
    .filter(({ title }) => isOuting(title))
    .map((event) => ({
      ...event,
      isOneOff: isOneOff(event),
      searchText: searchableText(event),
    }));
  if (events.length === 0) throw new Error("no events returned");

  await sql.begin(async (tx) => {
    await tx`
      CREATE TEMP TABLE incoming ON COMMIT DROP AS
      SELECT value AS event FROM jsonb_array_elements(${tx.json(events)}::jsonb)
    `;
    await tx`
      INSERT INTO events (
        source, source_id, status, url, title, summary, venue, address,
        city, postal_code, location,
        start_date, end_date, has_sessions, is_one_off, price_type, price_min, price_max,
        price_text, age_min, age_max, audience_text, categories, sold_out,
        search_text
      )
      SELECT
        ${source.id}, event->>'sourceId', 'approved', event->>'url',
        event->>'title', event->>'summary', event->>'venue', event->>'address',
        event->>'city', event->>'postalCode',
        ST_MakePoint((event->>'lon')::float8, (event->>'lat')::float8)::geography,
        (event->>'startDate')::date, (event->>'endDate')::date,
        jsonb_array_length(event->'sessions') > 0, (event->>'isOneOff')::boolean,
        event->>'priceType', (event->>'priceMin')::numeric,
        (event->>'priceMax')::numeric, event->>'priceText',
        (event->>'ageMin')::int, (event->>'ageMax')::int, event->>'audienceText',
        ARRAY(SELECT jsonb_array_elements_text(event->'categories')),
        (event->>'soldOut')::boolean, event->>'searchText'
      FROM incoming
      ON CONFLICT (source, source_id) DO UPDATE SET
        url = excluded.url, title = excluded.title, summary = excluded.summary,
        venue = excluded.venue, address = excluded.address,
        city = excluded.city, postal_code = excluded.postal_code,
        location = excluded.location, start_date = excluded.start_date,
        end_date = excluded.end_date, has_sessions = excluded.has_sessions,
        is_one_off = excluded.is_one_off,
        price_type = excluded.price_type, price_min = excluded.price_min,
        price_max = excluded.price_max, price_text = excluded.price_text,
        age_min = excluded.age_min, age_max = excluded.age_max,
        audience_text = excluded.audience_text, categories = excluded.categories,
        sold_out = excluded.sold_out, search_text = excluded.search_text,
        title_en = CASE WHEN events.title = excluded.title
          AND events.summary IS NOT DISTINCT FROM excluded.summary
          THEN events.title_en END,
        summary_en = CASE WHEN events.title = excluded.title
          AND events.summary IS NOT DISTINCT FROM excluded.summary
          THEN events.summary_en END,
        checked_at = now()
    `;
    await tx`DELETE FROM events WHERE source = ${source.id} AND checked_at < now()`;
    await tx`
      DELETE FROM sessions USING events
      WHERE sessions.event_id = events.id AND events.source = ${source.id}
    `;
    await tx`
      INSERT INTO sessions (event_id, starts_at, ends_at)
      SELECT
        events.id,
        (session->>'startsAt')::timestamp AT TIME ZONE ${source.timezone},
        (session->>'endsAt')::timestamp AT TIME ZONE ${source.timezone}
      FROM incoming
      JOIN events ON events.source = ${source.id} AND events.source_id = event->>'sourceId'
      CROSS JOIN jsonb_array_elements(event->'sessions') AS session
    `;
  });

  console.log(`${source.id}: ${events.length} events`);
}

async function findFresh() {
  const rows = await sql<{ source: string }[]>`
    SELECT source FROM imports WHERE succeeded_at > now() - interval '12 hours'
  `;
  return rows.map(({ source }) => source);
}

export async function importEvents(onlyStale = false) {
  const fresh = onlyStale ? await findFresh() : [];
  const stale = sources.filter(({ id }) => !fresh.includes(id));
  const failed: string[] = [];
  for (const source of stale) {
    try {
      await importSource(source);
      await sql`
        INSERT INTO imports (source, succeeded_at) VALUES (${source.id}, now())
        ON CONFLICT (source) DO UPDATE SET succeeded_at = now()
      `;
    } catch (error) {
      console.error(`${source.id} failed:`, error);
      failed.push(source.id);
      await sql`
        INSERT INTO imports (source, failed_at, error)
        VALUES (${source.id}, now(), ${String(error)})
        ON CONFLICT (source) DO UPDATE SET failed_at = now(), error = excluded.error
      `;
    }
  }
  if (failed.length < stale.length) {
    console.log(`${await markDuplicates()} duplicates hidden`);
  }
  return failed;
}
