export const CATEGORIES = [
  "music",
  "festival",
  "theatre",
  "comedy",
  "dance",
  "circus",
  "exhibition",
  "cinema",
  "books",
  "talk",
  "science",
  "history",
  "workshop",
  "leisure",
  "sport",
  "wellbeing",
  "walk",
  "nature",
  "food",
  "market",
  "nightlife",
  "kids",
  "solidarity",
  "lgbt",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: string): value is Category {
  return CATEGORIES.includes(value as Category);
}

export function readSkipped(chosen: unknown[]): Category[] | null {
  const skipped = CATEGORIES.filter((category) => !chosen.includes(category));
  return skipped.length === CATEGORIES.length ? null : skipped;
}

export function categorize(
  labels: string[],
  mapping: Record<string, Category>,
): Category[] {
  const found = labels.flatMap((label) => mapping[label] ?? []);
  return found.length > 0 ? [...new Set(found)] : ["other"];
}
