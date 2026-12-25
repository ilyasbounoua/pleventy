import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_DRAFT, extractDraft } from "./extract.ts";

const page = (data: unknown) =>
  `<html><script type="application/ld+json">{broken</script><script type="application/ld+json">${JSON.stringify(data)}</script></html>`;

test("reads structured event data", () => {
  const draft = extractDraft(
    page({
      "@graph": [
        { "@type": "WebSite", name: "Site" },
        {
          "@type": "MusicEvent",
          name: "Jazz &amp; Soul",
          startDate: "2027-01-12T19:00:00Z",
          endDate: "2027-01-12T23:30",
          location: {
            name: "38Riv",
            address: {
              streetAddress: "38 rue de Rivoli",
              postalCode: "75004",
              addressLocality: "Paris",
            },
          },
          offers: [
            { price: "12.50", priceCurrency: "EUR" },
            { price: 20, priceCurrency: "EUR" },
          ],
          typicalAgeRange: "12-",
        },
      ],
    }),
  );
  assert.deepEqual(draft, {
    title: "Jazz & Soul",
    description: "",
    category: "music",
    start: "2027-01-12T20:00",
    end: "2027-01-12T23:30",
    venue: "38Riv",
    address: "38 rue de Rivoli",
    postalCode: "75004",
    city: "Paris",
    priceType: "paid",
    priceMin: "12.5",
    priceMax: "20",
    ageMin: "12",
    ageMax: "",
  });
});

test("recognizes free events", () => {
  const draft = extractDraft(
    page({ "@type": "Event", name: "Expo", offers: { price: "0" } }),
  );
  assert.equal(draft.priceType, "free");
});

test("falls back to page metadata", () => {
  assert.deepEqual(
    extractDraft(
      `<meta content="L'expo" property="og:title"><meta name="og:description" content='Belle "expo"'>`,
    ),
    { ...EMPTY_DRAFT, title: "L'expo", description: 'Belle "expo"' },
  );
  assert.deepEqual(extractDraft("<p>nothing</p>"), EMPTY_DRAFT);
});
