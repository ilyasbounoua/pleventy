import { CATEGORIES } from "./lib/categories.ts";
import { sql } from "./lib/db.ts";
import { type EventRow, findFreePicks, findPlaces } from "./lib/events.ts";
import { currentDay, TIMEZONE } from "./lib/filters.ts";
import { localPath } from "./lib/i18n.ts";
import { SITE_URL, sendEmail } from "./lib/mailer.ts";
import { manageUrl, weekendEmail } from "./lib/newsletter.ts";
import { weekend } from "./lib/search.ts";
import { deleteUnconfirmed, findUnsent, markSent } from "./lib/subscribers.ts";

const EVENTS_PER_EMAIL = 12;

const { from, to } = weekend(currentDay(TIMEZONE));
const places = await findPlaces();
const picks = new Map<string, EventRow[]>();
const counts = { sent: 0, empty: 0, failed: 0 };

await deleteUnconfirmed();

for (const subscriber of await findUnsent(to)) {
  const { id, email, token, lang, place, skipped } = subscriber;
  const choices = JSON.stringify([place, skipped]);
  const events =
    picks.get(choices) ??
    (await findFreePicks(from, to, subscriber, EVENTS_PER_EMAIL));
  picks.set(choices, events);
  if (events.length === 0) {
    counts.empty++;
    continue;
  }
  const query = new URLSearchParams({
    from,
    to,
    priceMax: "0",
    ...(place && { place }),
    ...(skipped.length > 0 && {
      categories: CATEGORIES.filter((name) => !skipped.includes(name)).join(),
    }),
  });
  const content = weekendEmail({
    lang,
    events,
    place: places.find(({ value }) => value === place)?.label ?? place,
    allUrl: `${SITE_URL}${localPath(lang)}?${query}`,
    sourcesUrl: SITE_URL + localPath(lang, "/sources"),
    manage: manageUrl(SITE_URL, lang, token),
  });
  try {
    await sendEmail(email, content, `${SITE_URL}/api/unsubscribe/${token}`);
    await markSent(id, to);
    counts.sent++;
  } catch (error) {
    console.error(`Subscriber ${id} failed:`, error);
    counts.failed++;
    process.exitCode = 1;
  }
}

console.log(
  `${counts.sent} sent, ${counts.empty} without events, ${counts.failed} failed`,
);

await sql.end();
