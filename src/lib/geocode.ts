const MIN_SCORE = 0.6;

export type Coordinates = [lon: number, lat: number];

export async function geocode(
  address: string | null,
  postalCode: string | null,
  city: string,
): Promise<Coordinates | null> {
  if (!address) return null;
  const q = [address, postalCode, city].filter(Boolean).join(" ");
  try {
    const response = await fetch(
      `https://data.geopf.fr/geocodage/search?${new URLSearchParams({ q, limit: "1" })}`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (!response.ok) return null;
    const { features } = await response.json();
    const [match] = features;
    return match?.properties.score >= MIN_SCORE
      ? match.geometry.coordinates
      : null;
  } catch {
    return null;
  }
}
