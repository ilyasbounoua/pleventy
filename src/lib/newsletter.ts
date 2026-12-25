import { COMMUNITY, sourceName } from "../sources/catalog.ts";
import type { EventRow } from "./events.ts";
import { createFormatter } from "./format.ts";
import { type Lang, localPath, messages } from "./i18n.ts";

export type Email = { subject: string; html: string; text: string };

const LINK_STYLE = "color:#c4161c;font-weight:bold";

export function readEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.length <= 254 &&
    /^[a-z0-9._%+-]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(
      email,
    )
    ? email
    : null;
}

export function escapeHtml(text: string) {
  return text.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

export function manageUrl(site: string, lang: Lang, token: string) {
  return site + localPath(lang, `/email/${token}`);
}

function layout(lang: Lang, title: string, body: string) {
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#eef6e6;color:#12291f;font-family:Arial,sans-serif;line-height:1.5">
<div style="max-width:600px;margin:0 auto;padding:16px">
<p style="margin:0;padding:20px;border-radius:16px;background:#0f5a3e;color:#fff;font-size:24px;font-weight:bold">Pleventy</p>
${body}
</div>
</body>
</html>`;
}

function link(url: string, label: string) {
  return `<a href="${escapeHtml(url)}" style="${LINK_STYLE}">${escapeHtml(label)}</a>`;
}

export function linkEmail(lang: Lang, url: string, confirmed: boolean): Email {
  const t = messages[lang].mail;
  const [subject, text, label] = confirmed
    ? [t.manageSubject, t.manageText, t.manage]
    : [t.confirmSubject, t.confirmText, t.confirm];
  return {
    subject,
    text: `${text}\n\n${label}: ${url}\n`,
    html: layout(
      lang,
      subject,
      `<p>${escapeHtml(text)}</p>\n<p>${link(url, label)}</p>`,
    ),
  };
}

export function weekendEmail({
  lang,
  events,
  place,
  allUrl,
  sourcesUrl,
  manage,
}: {
  lang: Lang;
  events: EventRow[];
  place: string | null;
  allUrl: string;
  sourcesUrl: string;
  manage: string;
}): Email {
  const t = messages[lang];
  const format = createFormatter(lang);
  const subject = t.mail.weekendSubject(events.length);
  const intro = `${t.mail.weekendIntro(place ?? t.mail.region)} ${t.mail.check}`;
  const items = events.map((event) => ({
    title: event.title,
    url: event.url,
    details: [
      format.date(event),
      event.venue ?? event.address,
      format.age(event),
    ]
      .filter(Boolean)
      .join(" · "),
    source: event.source === COMMUNITY ? t.community : sourceName(event.source),
  }));
  return {
    subject,
    text: [
      intro,
      ...items.map(
        ({ title, url, details, source }) =>
          `${title}\n${details}\n${source}\n${url}`,
      ),
      `${t.mail.all}: ${allUrl}`,
      `${t.sources}: ${sourcesUrl}`,
      `${t.mail.manage}: ${manage}\n`,
    ].join("\n\n"),
    html: layout(
      lang,
      subject,
      [
        `<p>${escapeHtml(intro)}</p>`,
        ...items.map(
          ({ title, url, details, source }) =>
            `<div style="margin:12px 0;padding:16px;border-radius:16px;background:#fff">${link(url, title)}<br>${escapeHtml(details)}<br><small style="color:#48604f">${escapeHtml(source)}</small></div>`,
        ),
        `<p>${link(allUrl, t.mail.all)}</p>`,
        `<p style="font-size:13px"><a href="${escapeHtml(sourcesUrl)}" style="color:#48604f">${escapeHtml(t.sources)}</a> · <a href="${escapeHtml(manage)}" style="color:#48604f">${escapeHtml(t.mail.manage)}</a></p>`,
      ].join("\n"),
    ),
  };
}
