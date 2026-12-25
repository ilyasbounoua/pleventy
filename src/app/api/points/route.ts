import type { NextRequest } from "next/server";
import { findPoints, TIMEZONE } from "@/lib/events";
import { currentDay, parseFilters } from "@/lib/filters";
import { createFormatter } from "@/lib/format";
import { isLang } from "@/lib/i18n";

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const format = createFormatter(isLang(params.lang) ? params.lang : "fr");
  const points = await findPoints(parseFilters(params, currentDay(TIMEZONE)));
  return Response.json({
    type: "FeatureCollection",
    features: points.map((point) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [point.lon, point.lat] },
      properties: {
        url: point.url,
        title: point.title,
        details: `${format.date(point)} · ${format.price(point)}`,
      },
    })),
  });
}
