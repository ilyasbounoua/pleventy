import assert from "node:assert/strict";
import { test } from "node:test";
import type { EventRow } from "./events.ts";
import { linkEmail, readEmail, weekendEmail } from "./newsletter.ts";

const event: EventRow = {
  id: "1",
  source: "paris-opendata",
  url: 'https://example.com/?a=1&b="2"',
  title: "<script>alert(1)</script> Concert",
  summary: null,
  venue: "Salle & Jardin",
  address: null,
  startDate: "2026-12-26",
  endDate: "2026-12-26",
  priceType: "free",
  priceMin: null,
  priceMax: null,
  ageMin: 0,
  ageMax: null,
  audienceText: null,
  categories: ["music"],
  soldOut: false,
  alsoFrom: [],
  checkedAt: new Date("2026-12-25T10:00:00Z"),
  nextSession: new Date("2026-12-26T19:00:00Z"),
  isOneOff: true,
  distance: null,
  total: 1,
};

test("accepts one plain address and nothing else", () => {
  assert.equal(
    readEmail(" Ada.Love+x@Example.co.uk "),
    "ada.love+x@example.co.uk",
  );
  for (const value of [
    "",
    "ada",
    "ada@localhost",
    "a@b.com,c@d.com",
    "a@b.com\nBcc: c@d.com",
    "Ada <a@b.com>",
    `${"a".repeat(65)}@b.com`,
  ]) {
    assert.equal(readEmail(value), null, value);
  }
});

test("escapes event details in the weekend email", () => {
  const { subject, html, text } = weekendEmail({
    lang: "en",
    events: [event],
    place: null,
    allUrl: "https://site.test/en?priceMax=0",
    sourcesUrl: "https://site.test/en/sources",
    manage: "https://site.test/en/email/abc",
  });
  assert.equal(subject, "This weekend: 1 free event");
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("Salle &#38; Jardin"));
  assert.ok(html.includes("a=1&#38;b=&#34;2&#34;"));
  assert.ok(text.includes("https://site.test/en/email/abc"));
  assert.match(text, /26 Dec, 20:00/);
});

test("asks new addresses to confirm and others to manage", () => {
  const url = "https://site.test/email/abc";
  assert.match(linkEmail("fr", url, false).subject, /Confirmez/);
  assert.match(linkEmail("fr", url, true).subject, /déjà active/);
  assert.ok(linkEmail("fr", url, false).text.includes(url));
});
