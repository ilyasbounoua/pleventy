import type { Category } from "../lib/categories.ts";

export type PriceType = "free" | "conditional" | "paid" | "unknown";

export type Session = {
  startsAt: string;
  endsAt: string | null;
};

export type SourceEvent = {
  sourceId: string;
  url: string;
  title: string;
  summary: string | null;
  venue: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  lat: number | null;
  lon: number | null;
  startDate: string;
  endDate: string;
  sessions: Session[];
  priceType: PriceType;
  priceMin: number | null;
  priceMax: number | null;
  priceText: string | null;
  ageMin: number | null;
  ageMax: number | null;
  audienceText: string | null;
  categories: Category[];
  soldOut: boolean;
};

export type Source = {
  id: string;
  timezone: string;
  fetchEvents: () => Promise<SourceEvent[]>;
};
