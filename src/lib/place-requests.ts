import { sql } from "./db.ts";
import type { Lang } from "./i18n.ts";
import { createLimiter } from "./limit.ts";
import { parsePlaceRequest, pickCity } from "./places.ts";

const HOUR_MS = 3_600_000;

const allowLookup = createLimiter(300, HOUR_MS);
const allowVisitor = createLimiter(10, HOUR_MS);
const allowRepeat = createLimiter(1, 24 * HOUR_MS);

export type PlaceRequest =
  | { result: "saved"; name: string }
  | { result: "unknown" | "busy" };

async function findCity(name: string, language: Lang) {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name, language, count: "10" })}`,
    { signal: AbortSignal.timeout(5000) },
  );
  if (!response.ok) throw new Error(`Open-Meteo: HTTP ${response.status}`);
  return pickCity((await response.json()).results, name);
}

export async function savePlaceRequest(
  value: string,
  lang: Lang,
  visitor: string,
): Promise<PlaceRequest> {
  const search = parsePlaceRequest(value);
  if (!search) return { result: "unknown" };
  if (!allowVisitor(visitor) || !allowLookup("all")) return { result: "busy" };

  const city = await findCity(search, lang).catch(() => undefined);
  if (city === undefined) return { result: "busy" };
  if (city === null) return { result: "unknown" };

  if (allowRepeat(`${visitor} ${city.id}`)) {
    await sql`
      INSERT INTO place_requests (id, name, country)
      VALUES (${city.id}, ${city.name}, ${city.country})
      ON CONFLICT (id) DO UPDATE SET requests = place_requests.requests + 1
    `;
  }
  return { result: "saved", name: `${city.name}, ${city.country}` };
}

export async function listPlaceRequests() {
  return sql`
    SELECT name, country, requests FROM place_requests
    ORDER BY requests DESC, name
  `;
}
