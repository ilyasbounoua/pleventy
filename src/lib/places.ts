import type { Place } from "./events.ts";

const MIN_POPULATION = 500;

export type City = { id: number; name: string; country: string };

export function simplify(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function searchableText(event: {
  title: string;
  summary: string | null;
  venue: string | null;
  address: string | null;
}) {
  const { title, summary, venue, address } = event;
  return ` ${simplify([title, venue, address, summary].join(" "))} `;
}

export function searchPlaces(places: Place[], search: string) {
  const query = simplify(search);
  const found = places.filter(
    ({ value, label }) =>
      simplify(label).includes(query) || value.startsWith(query),
  );
  const starts = ({ label }: Place) => simplify(label).startsWith(query);
  return [...found.filter(starts), ...found.filter((place) => !starts(place))];
}

export function parsePlaceRequest(value: string) {
  const name = value.trim().replace(/\s+/g, " ");
  return /^\p{L}[\p{L}\p{M}' .’-]{1,59}$/u.test(name) ? name : null;
}

export function pickCity(results: unknown, search: string): City | null {
  if (!Array.isArray(results)) return null;
  const city = results.find(
    (item) =>
      Number.isSafeInteger(item?.id) &&
      typeof item.name === "string" &&
      typeof item.country === "string" &&
      String(item.feature_code).startsWith("PPL") &&
      item.population >= MIN_POPULATION &&
      simplify(item.name) === simplify(search),
  );
  return city ? { id: city.id, name: city.name, country: city.country } : null;
}

const DISTRICTS: Record<string, [prefix: string, count: number]> = {
  Paris: ["750", 20],
  Lyon: ["6900", 9],
  Marseille: ["130", 16],
};

export function districtNumber(city: string, postalCode: string) {
  const [prefix, count] = DISTRICTS[city] ?? [];
  if (!prefix || !count || !postalCode.startsWith(prefix)) return null;
  const number = Number(postalCode.slice(prefix.length));
  return number >= 1 && number <= count ? number : null;
}
