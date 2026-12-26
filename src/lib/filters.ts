import { type Category, isCategory } from "./categories.ts";

export const TIMEZONE = "Europe/Paris";
export const PAGE_SIZE = 20;
export const DEFAULT_DAYS = 6;

export function currentDay(timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date());
}

export type SearchParams = Record<string, string | string[] | undefined>;

export type Kind = "one-off" | "ongoing";

export const SORTS = ["mix", "date", "price", "distance"] as const;

export type Sort = (typeof SORTS)[number];

export type Direction = "asc" | "desc";

export type Filters = {
  q: string;
  from: string;
  to: string;
  priceMin: number | null;
  priceMax: number | null;
  age: number | null;
  kind: Kind | null;
  categories: Category[];
  place: string | null;
  lat: number | null;
  lon: number | null;
  radius: number;
  sort: Sort;
  direction: Direction;
  page: number;
};

function readDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? value
    : null;
}

function readNumber(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

function readSort(value: unknown, located: boolean): Sort {
  const sort = SORTS.find((name) => name === value) ?? "mix";
  return sort === "distance" && !located ? "mix" : sort;
}

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function countActive(filters: Filters, today: string) {
  const defaults = parseFilters({}, today);
  const changed = (...names: (keyof Filters)[]) =>
    names.some((name) => String(filters[name]) !== String(defaults[name]));
  return [
    changed("place", "lat"),
    changed("from", "to"),
    changed("categories"),
    changed("priceMin", "priceMax"),
    changed("age"),
    changed("kind"),
  ].filter(Boolean).length;
}

export function withSavedPlace(
  params: SearchParams,
  place: string | undefined,
  today: string,
): SearchParams {
  const names = Object.keys(parseFilters({}, today));
  return names.some((name) => name in params) ? params : { ...params, place };
}

export function parseFilters(params: SearchParams, today: string): Filters {
  const requested = readDate(params.from);
  const from = requested && requested > today ? requested : today;
  const to = readDate(params.to);
  const age = readNumber(params.age, 0, 120);
  const lat = readNumber(params.lat, -90, 90);
  const lon = readNumber(params.lon, -180, 180);
  const located = lat !== null && lon !== null;
  const sort = readSort(params.sort, located);
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    from,
    to: to && to >= from ? to : addDays(from, DEFAULT_DAYS),
    priceMin: readNumber(params.priceMin, 0, 100_000),
    priceMax: readNumber(params.priceMax, 0, 100_000),
    age: age === null ? null : Math.floor(age),
    kind:
      params.kind === "one-off" || params.kind === "ongoing"
        ? params.kind
        : null,
    categories:
      typeof params.categories === "string"
        ? [...new Set(params.categories.split(",").filter(isCategory))]
        : [],
    place:
      !located && typeof params.place === "string" && params.place
        ? params.place
        : null,
    lat: located ? lat : null,
    lon: located ? lon : null,
    radius: readNumber(params.radius, 1, 50) ?? 5,
    sort,
    direction: sort !== "mix" && params.direction === "desc" ? "desc" : "asc",
    page: Math.floor(readNumber(params.page, 1, 10_000) ?? 1),
  };
}
