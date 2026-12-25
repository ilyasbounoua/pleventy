import { sql } from "./db.ts";
import type { Lang } from "./i18n.ts";
import { createLimiter } from "./limit.ts";
import { type City, parsePlaceRequest, pickCity } from "./places.ts";

const HOUR_MS = 3_600_000;

const allowLookup = createLimiter(2000, HOUR_MS);
const allowCheck = createLimiter(100, HOUR_MS);
const allowRequest = createLimiter(10, HOUR_MS);
const allowRepeat = createLimiter(1, 24 * HOUR_MS);

export type PlaceAnswer =
  | { result: "found" | "requested"; name: string }
  | { result: "unknown" | "busy" };

async function findCity(name: string, language: Lang) {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name, language, count: "10" })}`,
    { signal: AbortSignal.timeout(5000) },
  );
  if (!response.ok) throw new Error(`Open-Meteo: HTTP ${response.status}`);
  return pickCity((await response.json()).results, name);
}

async function lookUp(value: string, lang: Lang) {
  const search = parsePlaceRequest(value);
  if (!search) return null;
  if (!allowLookup("all")) return undefined;
  return findCity(search, lang).catch(() => undefined);
}

function describe(
  city: City | null | undefined,
  isNew: (city: City) => boolean,
): PlaceAnswer {
  if (!city) return { result: city === null ? "unknown" : "busy" };
  return {
    result: isNew(city) ? "found" : "requested",
    name: `${city.name}, ${city.country}`,
  };
}

export async function checkCity(value: string, lang: Lang, visitor: string) {
  const city = allowCheck(visitor) ? await lookUp(value, lang) : undefined;
  return describe(city, ({ id }) =>
    allowRepeat(`${visitor} ${id}`, Date.now(), false),
  );
}

export async function saveCityRequest(
  value: string,
  lang: Lang,
  visitor: string,
) {
  const city = allowRequest(visitor) ? await lookUp(value, lang) : undefined;
  const answer = describe(city, ({ id }) => allowRepeat(`${visitor} ${id}`));
  if (city && answer.result === "found") {
    await sql`
      INSERT INTO place_requests (id, name, country)
      VALUES (${city.id}, ${city.name}, ${city.country})
      ON CONFLICT (id) DO UPDATE SET requests = place_requests.requests + 1
    `;
  }
  return answer;
}

export async function listPlaceRequests() {
  return sql`
    SELECT name, country, requests FROM place_requests
    ORDER BY requests DESC, name
  `;
}
