import { CATEGORIES } from "@/lib/categories";
import { MAIN_CITIES } from "@/lib/cities";
import { messages } from "@/lib/i18n";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

const TEXT = `# Pleventy

> ${messages.en.metaDescription} Free and open source, updated every night. Covers Paris and its region, and 16 other big French cities. Event texts are in French.

Every page lists events with their date, place, price and a link to the organiser's page.

## Addresses

- Events in a city: ${SITE_URL}/?place=Grenoble (English menus: ${SITE_URL}/en?place=Grenoble)
- One category: add &categories=music
- Dates: add &from=2027-01-01&to=2027-01-07
- Highest price: add &priceMax=0 for free events
- Order: add &sort=date, &sort=price or &sort=mix

Categories: ${CATEGORIES.join(", ")}

## Cities

${MAIN_CITIES.map((city) => `- [${city}](${SITE_URL}/?${new URLSearchParams({ place: city })})`).join("\n")}

## About

- [Sources and data licences](${SITE_URL}/en/sources)
- [Legal notice and reuse](${SITE_URL}/en/legal)
- [Source code](https://github.com/ilyasbounoua/pleventy)
`;

export function GET() {
  return new Response(TEXT, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
