import { mkdir, writeFile } from "node:fs/promises";
import { createTransport } from "nodemailer";
import type { Email } from "./newsletter.ts";

const { SMTP_URL, MAIL_FROM = "Pleventy <hello@example.com>" } = process.env;
const LOCAL_INBOX = ".mail";

const { SITE_URL: site, VERCEL_PROJECT_PRODUCTION_URL: host } = process.env;

export const SITE_URL = (
  site ?? (host ? `https://${host}` : "http://localhost:3000")
).replace(/\/$/, "");

export const EMAIL_ENABLED =
  Boolean(SMTP_URL) || SITE_URL.startsWith("http://localhost");

const transport = SMTP_URL
  ? createTransport(SMTP_URL)
  : createTransport({ streamTransport: true, buffer: true });

export async function sendEmail(
  to: string,
  email: Email,
  unsubscribeUrl?: string,
) {
  if (!EMAIL_ENABLED) throw new Error("SMTP_URL is not set");
  const sent = await transport.sendMail({
    from: MAIL_FROM,
    to,
    ...email,
    headers: unsubscribeUrl
      ? {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        }
      : {},
  });
  if ("message" in sent && Buffer.isBuffer(sent.message)) {
    const name = `${LOCAL_INBOX}/${Date.now()}-${to.replace(/[^a-z0-9.@-]/g, "_")}`;
    await mkdir(LOCAL_INBOX, { recursive: true });
    await writeFile(`${name}.eml`, sent.message);
    await writeFile(`${name}.html`, email.html);
  }
}
