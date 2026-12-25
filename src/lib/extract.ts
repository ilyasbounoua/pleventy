import type { Category } from "./categories.ts";
import { htmlToText, parsePrice } from "./parse.ts";

export type Draft = {
  title: string;
  description: string;
  category: "" | Category;
  start: string;
  end: string;
  venue: string;
  address: string;
  postalCode: string;
  city: string;
  priceType: "" | "free" | "paid";
  priceMin: string;
  priceMax: string;
  ageMin: string;
  ageMax: string;
};

export const EMPTY_DRAFT: Draft = {
  title: "",
  description: "",
  category: "",
  start: "",
  end: "",
  venue: "",
  address: "",
  postalCode: "",
  city: "",
  priceType: "",
  priceMin: "",
  priceMax: "",
  ageMin: "",
  ageMax: "",
};

const TYPES: Record<string, Category> = {
  MusicEvent: "music",
  Festival: "festival",
  TheaterEvent: "theatre",
  ComedyEvent: "comedy",
  DanceEvent: "dance",
  ExhibitionEvent: "exhibition",
  VisualArtsEvent: "exhibition",
  ScreeningEvent: "cinema",
  LiteraryEvent: "books",
  EducationEvent: "workshop",
  SportsEvent: "sport",
  FoodEvent: "food",
  SaleEvent: "market",
  ChildrensEvent: "kids",
};

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function first(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function text(value: unknown, max = 200): string {
  const item = first(value);
  if (typeof item === "number") return String(item);
  if (typeof item !== "string") return "";
  return (htmlToText(item) ?? "").slice(0, max);
}

function isEvent(node: Json) {
  return [node["@type"]]
    .flat()
    .some((type) => typeof type === "string" && /(Event|Festival)$/.test(type));
}

function findEvent(value: unknown, depth = 0): Json | null {
  if (depth > 6) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findEvent(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (!isObject(value)) return null;
  if (isEvent(value)) return value;
  return findEvent(
    [value["@graph"], value.mainEntity, value.itemListElement, value.item],
    depth + 1,
  );
}

function localDateTime(value: unknown): string {
  const date = text(value);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(date)) {
    if (!/(Z|[+-]\d{2}:?\d{2})$/.test(date)) return date.slice(0, 16);
    const instant = new Date(date);
    if (Number.isNaN(instant.getTime())) return "";
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Paris",
      dateStyle: "short",
      timeStyle: "short",
    })
      .format(instant)
      .replace(" ", "T");
  }
  return "";
}

function sameEvening(start: string, end: string) {
  const duration = Date.parse(`${end}Z`) - Date.parse(`${start}Z`);
  return duration > 0 && duration <= 86_400_000;
}

function readPrice(event: Json) {
  const amounts = [event.offers].flat().flatMap((offer) => {
    if (!isObject(offer)) return [];
    const currency = offer.priceCurrency;
    if (typeof currency === "string" && currency !== "EUR") return [];
    return [offer.price, offer.lowPrice, offer.highPrice].flatMap((price) => {
      if (price === undefined || price === null || price === "") return [];
      const number = Number(String(price).replace(",", "."));
      if (Number.isFinite(number)) return [number];
      const { min, max } = parsePrice(String(price));
      return min === null || max === null ? [] : [min, max];
    });
  });
  const free = [true, "true", "True"].includes(
    event.isAccessibleForFree as never,
  );
  if (free || (amounts.length > 0 && Math.max(...amounts) === 0)) {
    return { priceType: "free" as const };
  }
  if (amounts.length === 0) return {};
  return {
    priceType: "paid" as const,
    priceMin: String(Math.min(...amounts)),
    priceMax: String(Math.max(...amounts)),
  };
}

function readStructured(event: Json): Partial<Draft> {
  const location = first(event.location);
  const place = isObject(location) ? location : {};
  const address = first(place.address);
  const postal = isObject(address) ? address : {};
  const age = text(event.typicalAgeRange).match(/^(\d{1,2})?\s*-\s*(\d{1,2})?/);
  const street = isObject(address) ? postal.streetAddress : address;
  const start = localDateTime(event.startDate);
  const end = localDateTime(event.endDate);
  return {
    title: text(event.name),
    description: text(event.description, 600),
    category:
      [event["@type"]]
        .flat()
        .map((type) => TYPES[String(type)])
        .find(Boolean) ?? "",
    start,
    end: sameEvening(start, end) ? end : "",
    venue: text(place.name),
    address: text(street),
    postalCode:
      text(postal.postalCode) || (text(street).match(/\b\d{5}\b/)?.[0] ?? ""),
    city: text(postal.addressLocality),
    ageMin: age?.[1] ?? "",
    ageMax: age?.[2] ?? "",
    ...readPrice(event),
  };
}

function readMeta(html: string, name: string) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attribute = (key: string) =>
      tag.match(new RegExp(`\\b${key}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
    const key = attribute("property") ?? attribute("name");
    if ((key?.[2] ?? key?.[3]) !== name) continue;
    const content = attribute("content");
    return content?.[2] ?? content?.[3] ?? "";
  }
  return "";
}

export function extractDraft(html: string): Draft {
  const scripts = html.matchAll(
    /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const [, json] of scripts) {
    try {
      const event = findEvent(JSON.parse(json));
      if (event) return { ...EMPTY_DRAFT, ...readStructured(event) };
    } catch {}
  }
  return {
    ...EMPTY_DRAFT,
    title: text(readMeta(html, "og:title")),
    description: text(readMeta(html, "og:description"), 600),
  };
}
