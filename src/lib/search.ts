import type { Category } from "./categories.ts";
import type { Place } from "./events.ts";
import { addDays, DEFAULT_DAYS } from "./filters.ts";
import { simplify } from "./places.ts";

const SEARCH_DAYS = 365;

const CATEGORY_WORDS: [Category, string][] = [
  ["music", "concerts?|musique|music|gigs?"],
  ["festival", "festivals?"],
  ["theatre", "theatre|theater|pieces? de theatre|plays?"],
  ["comedy", "humour|humoristes?|comedy|stand ?up"],
  ["dance", "danse|dance|ballets?"],
  ["circus", "cirque|circus"],
  ["exhibition", "expos?|expositions?|exhibitions?"],
  ["cinema", "cinema|films?|movies?"],
  ["talk", "conferences?|debats?|talks?"],
  ["workshop", "ateliers?|workshops?"],
  ["sport", "sports?"],
  ["walk", "balades?|randonnees?|walks?|hikes?"],
  ["market", "brocantes?|vide greniers?|flea markets?"],
  ["nightlife", "clubbing|nightlife"],
  ["kids", "enfants?|kids|children|en famille|family"],
  ["lgbt", "lgbt|queer"],
];

const MONTHS =
  "janvier|january fevrier|february mars|march avril|april mai|may juin|june juillet|july aout|august septembre|september octobre|october novembre|november decembre|december".split(
    " ",
  );
const DAYS =
  "dimanche|sunday lundi|monday mardi|tuesday mercredi|wednesday jeudi|thursday vendredi|friday samedi|saturday".split(
    " ",
  );
const STOP_WORDS = new Set(
  "a au aux avec ce ces cette d dans de des du en et l la le les ou par pour pres sur un une vers at by for from in near of on or the this to with and events event evenements evenement sortie sorties".split(
    " ",
  ),
);

type Range = { from: string; to: string };

export type Search = {
  q: string;
  from?: string;
  to?: string;
  priceMax?: number;
  age?: number;
  place?: string;
  categories: Category[];
};

function weekday(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function nextWeekday(date: string, day: number) {
  return addDays(date, (day - weekday(date) + 7) % 7);
}

function monthRange(today: string, month: number): Range {
  const current = Number(today.slice(5, 7)) - 1;
  const year = Number(today.slice(0, 4)) + (month < current ? 1 : 0);
  const first = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const last = new Date(Date.UTC(year, month + 1, 0))
    .toISOString()
    .slice(0, 10);
  return { from: first < today ? today : first, to: last };
}

function dayRange(today: string, day: number, month: number): Range | null {
  const year = Number(today.slice(0, 4));
  for (const candidate of [year, year + 1]) {
    const date = new Date(Date.UTC(candidate, month, day));
    const text = date.toISOString().slice(0, 10);
    if (date.getUTCMonth() !== month) return null;
    if (text >= today) return { from: text, to: text };
  }
  return null;
}

export function weekend(today: string): Range {
  const sunday = nextWeekday(today, 0);
  const saturday = addDays(sunday, -1);
  return { from: saturday < today ? today : saturday, to: sunday };
}

function dateRules(
  today: string,
): [string, (match: string[]) => Range | null][] {
  const single = (date: string) => ({ from: date, to: date });
  const nextMonday = addDays(nextWeekday(addDays(today, 1), 1), 0);
  const month = `(${MONTHS.join("|")})`;
  const findMonth = (name: string) =>
    MONTHS.findIndex((names) => names.split("|").includes(name));
  return [
    [
      "(?:week ?end prochain|next week ?end)",
      () => weekend(addDays(nextWeekday(today, 0), 1)),
    ],
    ["(?:(?:ce|this|le) )?week ?end", () => weekend(today)],
    [
      "(?:la )?(?:semaine prochaine|next week)",
      () => ({ from: nextMonday, to: addDays(nextMonday, 6) }),
    ],
    [
      "(?:cette semaine|this week)",
      () => ({ from: today, to: nextWeekday(today, 0) }),
    ],
    [
      "(?:ce mois(?: ci)?|this month)",
      () => monthRange(today, Number(today.slice(5, 7)) - 1),
    ],
    ["(?:aujourd hui|ce soir|today|tonight)", () => single(today)],
    ["(?:demain(?: soir)?|tomorrow)", () => single(addDays(today, 1))],
    [
      `(\\d{1,2})(?:er|st|nd|rd|th)? (?:of )?${month}`,
      ([, day, name]) => dayRange(today, Number(day), findMonth(name)),
    ],
    [
      `${month} (\\d{1,2})(?:st|nd|rd|th)?`,
      ([, name, day]) => dayRange(today, Number(day), findMonth(name)),
    ],
    [
      `(?:en|in|au mois de) ${month}`,
      ([, name]) => monthRange(today, findMonth(name)),
    ],
    ...DAYS.map((names, day): [string, () => Range] => [
      `(?:${names})(?: soir| night| prochain)?`,
      () => single(nextWeekday(today, day)),
    ]),
  ];
}

export function parseSearch(
  text: string,
  today: string,
  places: Place[],
): Search {
  const search: Search = { q: "", categories: [] };
  const numericDate = text.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  let rest = ` ${simplify(text.replace(/\b\d{1,2}\/\d{1,2}\b/, " "))} `;

  const take = (pattern: string) => {
    const match = rest.match(new RegExp(`(?<= )${pattern}(?= )`));
    if (match?.index !== undefined) {
      rest = `${rest.slice(0, match.index)}${rest.slice(match.index + match[0].length)}`;
    }
    return match;
  };

  let range = numericDate
    ? dayRange(today, Number(numericDate[1]), Number(numericDate[2]) - 1)
    : null;
  for (const [pattern, resolve] of dateRules(today)) {
    if (range) break;
    const match = take(pattern);
    if (match) range = resolve([...match]);
  }

  const under = take(
    "(?:moins de|max(?:imum)?|jusqu a|under|less than|below|up to) (\\d+)(?: euros?| eur)?",
  );
  if (under) search.priceMax = Number(under[1]);
  if (take("(?:gratuite?s?|gratuitement|entree libre|free)")) {
    search.priceMax = 0;
  }

  const age = take(
    "(?:(?:des|from|age|aged) )?(\\d{1,2}) (?:ans|years? olds?|yo)",
  );
  if (age) search.age = Number(age[1]);

  const district = take(
    "(?:(paris|lyon|marseille) )?(\\d{1,2})(?:er|e|eme)(?: arrondissement| arr)?",
  );
  const city =
    district?.[1] ?? rest.match(/ (paris|lyon|marseille) /)?.[1] ?? "paris";
  const found =
    district &&
    places.find(({ label }) =>
      [`${city} ${district[2]}e`, `${city} ${district[2]}er`].includes(
        simplify(label),
      ),
    );
  if (found) {
    take(city);
    search.place = found.value;
  } else {
    const byLength = places.toSorted((a, b) => b.label.length - a.label.length);
    for (const { value, label } of byLength) {
      if (take(value) || take(simplify(label))) {
        search.place = value;
        break;
      }
    }
  }

  for (const [category, pattern] of CATEGORY_WORDS) {
    if (take(`(?:${pattern})`)) search.categories.push(category);
  }

  search.q = rest
    .split(" ")
    .filter((word) => word && !STOP_WORDS.has(word))
    .join(" ");
  return range ? { ...search, ...range } : search;
}

export function mergeSearch(
  current: Record<string, string>,
  { categories, from, to, ...found }: Search,
  today: string,
): Record<string, string> {
  const merged: Record<string, string> = { ...current };
  if (from && to) {
    Object.assign(merged, { from, to });
  } else if (
    found.q &&
    current.from === today &&
    current.to === addDays(today, DEFAULT_DAYS)
  ) {
    merged.to = addDays(today, SEARCH_DAYS);
  }
  if (found.place) {
    for (const key of ["lat", "lon", "radius"]) delete merged[key];
  }
  if (categories.length > 0) merged.categories = categories.join(",");
  for (const [key, value] of Object.entries(found)) {
    if (value !== undefined) merged[key] = String(value);
  }
  if (!merged.q) delete merged.q;
  return merged;
}

export function searchWords(q: string) {
  return simplify(q)
    .split(" ")
    .filter(Boolean)
    .slice(0, 8)
    .map((word) => (word.length > 4 ? word.replace(/[sx]$/, "") : word));
}
