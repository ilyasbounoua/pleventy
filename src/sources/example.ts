import { categorize } from "../lib/categories.ts";
import { parsePlace } from "../lib/parse.ts";
import type { Source, SourceEvent } from "./types.ts";

const API_URL = "https://example.org/events.json";

export type ExampleRecord = {
  id: number;
  link: string;
  name: string;
  begin: string;
  end: string;
  street: string;
  postcode: string;
  city: string;
  price: number;
  tag: string;
};

export function toEvent(record: ExampleRecord): SourceEvent {
  return {
    sourceId: String(record.id),
    url: record.link,
    title: record.name,
    summary: null,
    venue: null,
    address: record.street,
    ...parsePlace(record.postcode, record.city),
    lat: null,
    lon: null,
    startDate: record.begin.slice(0, 10),
    endDate: record.end.slice(0, 10),
    sessions: [{ startsAt: record.begin, endsAt: record.end }],
    priceType: record.price > 0 ? "paid" : "free",
    priceMin: record.price,
    priceMax: record.price,
    priceText: null,
    ageMin: null,
    ageMax: null,
    audienceText: null,
    categories: categorize([record.tag], { Gig: "music" }),
    soldOut: false,
  };
}

export const example: Source = {
  id: "example",
  timezone: "Europe/Paris",
  async fetchEvents() {
    const response = await fetch(API_URL, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Example API: HTTP ${response.status}`);
    const records: ExampleRecord[] = await response.json();
    return records.map(toEvent);
  },
};
