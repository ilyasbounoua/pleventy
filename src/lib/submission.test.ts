import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_DRAFT } from "./extract.ts";
import { parseSubmission } from "./submission.ts";

const now = "2026-12-28T12:00";
const draft = {
  ...EMPTY_DRAFT,
  title: "Concert",
  start: "2026-12-30T22:00",
  venue: "Le 211",
  postalCode: "75019",
  city: "paris",
};

test("accepts a complete event", () => {
  const result = parseSubmission(
    { ...draft, end: "2026-12-31T02:00", priceType: "paid", priceMin: "5" },
    now,
  );
  assert.ok("value" in result);
  assert.equal(result.value.city, "Paris");
  assert.equal(result.value.priceMin, 5);
  assert.equal(result.value.priceMax, 5);
  assert.equal(result.value.address, "75019 Paris");
});

test("explains what is wrong", () => {
  const errors = (changes: Partial<typeof draft>) => {
    const result = parseSubmission({ ...draft, ...changes }, now);
    return "errors" in result ? result.errors : [];
  };
  assert.deepEqual(errors({}), []);
  assert.deepEqual(errors({ title: " " }), ["title"]);
  assert.deepEqual(errors({ start: "2026-12-27T22:00" }), ["start"]);
  assert.deepEqual(errors({ end: "2026-12-30T21:00" }), ["end"]);
  assert.deepEqual(errors({ postalCode: "75" }), ["place"]);
  assert.deepEqual(errors({ ageMin: "12", ageMax: "6" }), ["age"]);
  assert.deepEqual(
    errors({ priceType: "paid", priceMin: "abc" } as Partial<typeof draft>),
    ["price"],
  );
});
