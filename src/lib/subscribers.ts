import { randomBytes } from "node:crypto";
import type { Category } from "./categories.ts";
import { sql } from "./db.ts";
import type { Lang } from "./i18n.ts";
import { createLimiter } from "./limit.ts";
import { SITE_URL, sendEmail } from "./mailer.ts";
import { linkEmail, manageUrl } from "./newsletter.ts";

const HOUR_MS = 3_600_000;

const allowAll = createLimiter("subscribe", 200, HOUR_MS);
const allowVisitor = createLimiter("subscribe-visitor", 10, HOUR_MS);
const allowAddress = createLimiter("subscribe-address", 3, 24 * HOUR_MS);

export type Choices = {
  lang: Lang;
  place: string | null;
  skipped: Category[];
};

export type Subscriber = Choices & {
  id: string;
  email: string;
  token: string;
  confirmed: boolean;
};

export async function subscribe(
  email: string,
  { lang, place, skipped }: Choices,
  visitor: string,
): Promise<"sent" | "busy" | "failed"> {
  const allowed =
    (await allowVisitor(visitor)) &&
    (await allowAddress(email)) &&
    (await allowAll("all"));
  if (!allowed) return "busy";
  await deleteUnconfirmed();
  const [{ token, confirmed }] = await sql<Subscriber[]>`
    INSERT INTO subscribers (email, token, lang, place, skipped_categories)
    VALUES (${email}, ${randomBytes(24).toString("base64url")}, ${lang}, ${place}, ${skipped})
    ON CONFLICT (email) DO UPDATE SET
      lang = CASE WHEN subscribers.confirmed THEN subscribers.lang ELSE excluded.lang END,
      place = CASE WHEN subscribers.confirmed THEN subscribers.place ELSE excluded.place END,
      skipped_categories = CASE WHEN subscribers.confirmed
        THEN subscribers.skipped_categories ELSE excluded.skipped_categories END
    RETURNING token, confirmed
  `;
  try {
    await sendEmail(
      email,
      linkEmail(lang, manageUrl(SITE_URL, lang, token), confirmed),
    );
    return "sent";
  } catch (error) {
    console.error("Subscription email failed:", error);
    return "failed";
  }
}

export async function findSubscriber(token: string) {
  const [subscriber] = await sql<Subscriber[]>`
    SELECT id, email, token, lang, place, confirmed,
      skipped_categories AS skipped
    FROM subscribers WHERE token = ${token}
  `;
  return subscriber ?? null;
}

export async function confirmSubscriber(token: string) {
  await sql`UPDATE subscribers SET confirmed = true WHERE token = ${token}`;
}

export async function updateSubscriber(
  token: string,
  { lang, place, skipped }: Choices,
) {
  await sql`
    UPDATE subscribers SET lang = ${lang}, place = ${place},
      skipped_categories = ${skipped}
    WHERE token = ${token}
  `;
}

export async function unsubscribe(token: string) {
  await sql`DELETE FROM subscribers WHERE token = ${token}`;
}

export async function deleteUnconfirmed() {
  await sql`
    DELETE FROM subscribers
    WHERE NOT confirmed AND created_at < now() - interval '7 days'
  `;
}

export async function findUnsent(weekend: string) {
  return sql<Subscriber[]>`
    SELECT id, email, token, lang, place, confirmed,
      skipped_categories AS skipped FROM subscribers
    WHERE confirmed AND sent_for IS DISTINCT FROM ${weekend}::date
    ORDER BY id
  `;
}

export async function markSent(id: string, weekend: string) {
  await sql`UPDATE subscribers SET sent_for = ${weekend} WHERE id = ${id}`;
}
