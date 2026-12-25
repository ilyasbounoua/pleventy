import type { NextRequest } from "next/server";
import { findPoints } from "@/lib/events";
import { currentDay, parseFilters, TIMEZONE } from "@/lib/filters";

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const points = await findPoints(parseFilters(params, currentDay(TIMEZONE)));
  return Response.json(
    points.map(({ id, lon, lat }) => [Number(id), lon, lat]),
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=600" } },
  );
}
