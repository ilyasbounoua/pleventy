import type { EventRow } from "./events.ts";

type ListedEvent = Pick<
  EventRow,
  | "title"
  | "url"
  | "summary"
  | "startDate"
  | "endDate"
  | "nextSession"
  | "venue"
  | "address"
  | "city"
  | "priceType"
  | "priceMin"
>;

function describeEvent(event: ListedEvent) {
  const price = event.priceType === "free" ? 0 : event.priceMin;
  return {
    "@type": "Event",
    name: event.title,
    url: event.url,
    description: event.summary ?? undefined,
    startDate: event.nextSession?.toISOString() ?? event.startDate,
    endDate: event.nextSession ? undefined : event.endDate,
    location: {
      "@type": "Place",
      name: event.venue ?? event.address ?? event.city ?? "France",
      address: {
        "@type": "PostalAddress",
        streetAddress: event.address ?? undefined,
        addressLocality: event.city ?? undefined,
        addressCountry: "FR",
      },
    },
    offers:
      price === null
        ? undefined
        : { "@type": "Offer", price, priceCurrency: "EUR", url: event.url },
  };
}

export function describeEvents(name: string, events: ListedEvent[]) {
  const data = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: events.map((event, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: describeEvent(event),
    })),
  };
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
