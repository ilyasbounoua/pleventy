import assert from "node:assert/strict";
import { test } from "node:test";
import { describeEvents } from "./structured-data.ts";

const event = {
  title: "Jazz </script><script>alert(1)</script>",
  url: "https://example.org",
  summary: null,
  startDate: "2027-01-02",
  endDate: "2027-01-03",
  nextSession: null,
  venue: "Salle",
  address: null,
  city: "Lyon",
  priceType: "free" as const,
  priceMin: null,
};

test("describes events without letting text close the script", () => {
  const text = describeEvents("Lyon", [event]);
  assert.ok(!text.includes("<"));
  const [{ item }] = JSON.parse(text).itemListElement;
  assert.equal(item.name, event.title);
  assert.equal(item.startDate, "2027-01-02");
  assert.equal(item.offers.price, 0);
});
