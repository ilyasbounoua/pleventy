import { type Category, isCategory } from "./categories.ts";
import type { Draft } from "./extract.ts";
import { parsePlace } from "./parse.ts";

export type Submission = {
  title: string;
  summary: string | null;
  category: Category;
  start: string;
  end: string | null;
  venue: string;
  address: string;
  city: string;
  postalCode: string | null;
  priceType: "free" | "paid" | "unknown";
  priceMin: number | null;
  priceMax: number | null;
  ageMin: number | null;
  ageMax: number | null;
};

export type DraftError = "title" | "start" | "end" | "place" | "price" | "age";

const DAY_MS = 86_400_000;

function readDateTime(value: string): number | null {
  if (!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 16) === value
    ? date.getTime()
    : null;
}

function readRange(min: string, max: string, limit: number) {
  const [low, high] = [min, max].map((value) =>
    value === "" ? null : Number(value.replace(",", ".")),
  );
  const valid =
    [low, high].every(
      (value) => value === null || (value >= 0 && value <= limit),
    ) && !(low !== null && high !== null && low > high);
  return valid ? { low, high } : null;
}

export function parseSubmission(
  draft: Draft,
  now: string,
): { value: Submission } | { errors: DraftError[] } {
  const errors: DraftError[] = [];
  const title = draft.title.trim();
  if (title.length < 3 || title.length > 200) errors.push("title");

  const start = readDateTime(draft.start);
  if (start === null || draft.start < now) errors.push("start");
  const end = draft.end ? readDateTime(draft.end) : null;
  if (
    draft.end &&
    (end === null || start === null || end <= start || end - start > DAY_MS)
  ) {
    errors.push("end");
  }

  const venue = draft.venue.trim().slice(0, 200);
  const postalCode = draft.postalCode.trim();
  const place = parsePlace(postalCode, draft.city.slice(0, 100));
  if (!venue || !/^\d{5}$/.test(postalCode) || !place.city) {
    errors.push("place");
  }

  const price = readRange(draft.priceMin, draft.priceMax, 100_000);
  if (draft.priceType === "paid" && !price) errors.push("price");
  const age = readRange(draft.ageMin, draft.ageMax, 120);
  if (!age || ![age.low, age.high].every((n) => n === null || n % 1 === 0)) {
    errors.push("age");
  }

  if (errors.length > 0 || !place.city || !age) return { errors };
  const paid = draft.priceType === "paid" ? price : null;
  const free = draft.priceType === "free";
  return {
    value: {
      title,
      summary: draft.description.trim().slice(0, 600) || null,
      category: isCategory(draft.category) ? draft.category : "other",
      start: draft.start,
      end: draft.end || null,
      venue,
      address: [
        draft.address.trim().slice(0, 200),
        `${postalCode} ${place.city}`,
      ]
        .filter(Boolean)
        .join(", "),
      city: place.city,
      postalCode: place.postalCode,
      priceType: free ? "free" : paid ? "paid" : "unknown",
      priceMin: free ? 0 : (paid?.low ?? paid?.high ?? null),
      priceMax: free ? 0 : (paid?.high ?? paid?.low ?? null),
      ageMin: age.low,
      ageMax: age.high,
    },
  };
}
