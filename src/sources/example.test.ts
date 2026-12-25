import assert from "node:assert/strict";
import { test } from "node:test";
import { toEvent } from "./example.ts";

test("maps a record to an event", () => {
  const event = toEvent({
    id: 7,
    link: "https://example.org/7",
    name: "Jazz in the park",
    begin: "2027-06-01T20:00:00",
    end: "2027-06-01T23:00:00",
    street: "1 rue de Paris",
    postcode: "93100",
    city: "Montreuil",
    price: 0,
    tag: "Gig",
  });
  assert.equal(event.sourceId, "7");
  assert.equal(event.city, "Montreuil");
  assert.equal(event.startDate, "2027-06-01");
  assert.equal(event.priceType, "free");
  assert.deepEqual(event.categories, ["music"]);
});
