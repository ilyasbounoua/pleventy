import type { NextRequest } from "next/server";
import { findDetails } from "@/lib/events";
import { currentDay, parseFilters, TIMEZONE } from "@/lib/filters";
import { createFormatter } from "@/lib/format";
import { isLang } from "@/lib/i18n";

const MAX_EVENTS = 6;

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const ids = (params.ids ?? "")
    .split(",")
    .filter((id) => /^\d{1,18}$/.test(id))
    .slice(0, MAX_EVENTS);
  const lang = isLang(params.lang) ? params.lang : "fr";
  const format = createFormatter(lang);
  const filters = parseFilters(params, currentDay(TIMEZONE));
  const events = await findDetails(ids, filters);
  return Response.json(
    events.map((event) => ({
      url: event.url,
      title: (lang === "en" && event.titleEn) || event.title,
      details: `${format.date(event)} · ${format.price(event)}`,
    })),
  );
}
