import type { Session } from "../sources/types.ts";

const AMOUNT = String.raw`\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?`;
const CURRENCY = String.raw`(?:€|euros?\b|eur\b)`;
const PRICE_LIST = new RegExp(
  String.raw`(${AMOUNT}(?:\s*${CURRENCY}?\s*(?:,|/|à|a|ou|et|-)\s*${AMOUNT})*)\s*${CURRENCY}`,
  "gi",
);

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#039;": "'",
  "&euro;": "€",
};

export function htmlToText(html: string | null): string | null {
  if (!html) return null;
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:#?\w+);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, " ")
    .trim();
  return text || null;
}

export function parsePrice(text: string | null) {
  const amounts = [...(text ?? "").matchAll(PRICE_LIST)].flatMap((match) =>
    [...match[1].matchAll(new RegExp(AMOUNT, "g"))].map(([amount]) =>
      Number(amount.replace(/\s/g, "").replace(",", ".")),
    ),
  );
  if (amounts.length === 0) return { min: null, max: null };
  return { min: Math.min(...amounts), max: Math.max(...amounts) };
}

export function parseAudience(text: string | null) {
  if (!text) return { min: null, max: null };
  const min = text.match(/partir de (\d+) ans/i);
  const max = text.match(/jusqu'à (\d+) ans/i);
  const everyone = /tout public/i.test(text);
  const adults = /adultes/i.test(text);
  const minors = /enfants|jeunes|tout-petits/i.test(text);
  return {
    min: min ? Number(min[1]) : everyone ? 0 : adults && !minors ? 18 : null,
    max: max ? Number(max[1]) : minors && !adults && !everyone ? 17 : null,
  };
}

function nextDay(localDateTime: string) {
  const date = new Date(`${localDateTime}Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 19);
}

export function parseSessions(occurrences: string | null): Session[] {
  if (!occurrences) return [];
  const sessions = new Map<string, Session>();
  for (const occurrence of occurrences.split(";").filter(Boolean)) {
    const [startsAt, end] = occurrence
      .split("_")
      .map((value) => value.slice(0, 19));
    const endsAt =
      end === startsAt ? null : end < startsAt ? nextDay(end) : end;
    sessions.set(startsAt, { startsAt, endsAt });
  }
  return [...sessions.values()];
}
