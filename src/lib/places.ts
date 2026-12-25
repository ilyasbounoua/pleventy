import type { Place } from "./events.ts";

export function simplify(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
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
