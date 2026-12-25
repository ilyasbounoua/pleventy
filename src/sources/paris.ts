import { type Category, categorize } from "../lib/categories.ts";
import {
  htmlToText,
  parseAudience,
  parsePlace,
  parsePrice,
  parseSessions,
} from "../lib/parse.ts";
import type { PriceType, Source, SourceEvent } from "./types.ts";

const EXPORT_URL =
  "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/exports/json";

const PRICE_TYPES: Record<string, PriceType> = {
  gratuit: "free",
  "gratuit sous condition": "conditional",
  payant: "paid",
};

const CATEGORIES: Record<string, Category> = {
  Concert: "music",
  "Spectacle musical": "music",
  Festival: "festival",
  Théâtre: "theatre",
  Humour: "comedy",
  Danse: "dance",
  Cirque: "circus",
  Expo: "exhibition",
  "Art contemporain": "exhibition",
  Peinture: "exhibition",
  Photo: "exhibition",
  "Street-art": "exhibition",
  Ecrans: "cinema",
  Littérature: "books",
  BD: "books",
  Conférence: "talk",
  Sciences: "science",
  Innovation: "science",
  Numérique: "science",
  Histoire: "history",
  Atelier: "workshop",
  Loisirs: "leisure",
  Sport: "sport",
  Santé: "wellbeing",
  Prévention: "wellbeing",
  "Balade urbaine": "walk",
  Nature: "nature",
  Gourmand: "food",
  Salon: "market",
  Brocante: "market",
  Nuit: "nightlife",
  Enfants: "kids",
  Solidarité: "solidarity",
  Handicap: "solidarity",
  LGBT: "lgbt",
};

type ParisRecord = {
  id: string;
  url: string;
  title: string;
  lead_text: string | null;
  address_name: string | null;
  address_street: string | null;
  address_zipcode: string | null;
  address_city: string | null;
  lat_lon: { lat: number; lon: number } | null;
  date_start: string;
  date_end: string;
  occurrences: string | null;
  price_type: string | null;
  price_detail: string | null;
  audience: string | null;
  qfap_tags: string | null;
};

function toEvent(record: ParisRecord): SourceEvent {
  const priceType = PRICE_TYPES[record.price_type ?? ""] ?? "unknown";
  const priceText = htmlToText(record.price_detail);
  const price =
    priceType === "free" ? { min: 0, max: 0 } : parsePrice(priceText);
  const age = parseAudience(record.audience);
  const city = [record.address_zipcode, record.address_city]
    .filter(Boolean)
    .join(" ");

  return {
    sourceId: record.id,
    url: record.url,
    title: htmlToText(record.title) ?? record.title,
    summary: htmlToText(record.lead_text),
    venue: record.address_name,
    address: [record.address_street, city].filter(Boolean).join(", ") || null,
    ...parsePlace(record.address_zipcode, record.address_city),
    lat: record.lat_lon?.lat ?? null,
    lon: record.lat_lon?.lon ?? null,
    startDate: record.date_start.slice(0, 10),
    endDate: record.date_end.slice(0, 10),
    sessions: parseSessions(record.occurrences),
    priceType,
    priceMin: price.min,
    priceMax: price.max,
    priceText,
    ageMin: age.min,
    ageMax: age.max,
    audienceText: record.audience,
    categories: categorize(
      (record.qfap_tags ?? "").split(";").map((tag) => tag.trim()),
      CATEGORIES,
    ),
    soldOut: false,
  };
}

export const paris: Source = {
  id: "paris-opendata",
  timezone: "Europe/Paris",
  async fetchEvents() {
    const today = new Date().toISOString().slice(0, 10);
    const params = new URLSearchParams({ where: `date_end >= "${today}"` });
    const response = await fetch(`${EXPORT_URL}?${params}`, {
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error(`Paris API: HTTP ${response.status}`);
    const records: ParisRecord[] = await response.json();
    return records
      .filter((record) => /^https?:\/\//.test(record.url))
      .map(toEvent);
  },
};
