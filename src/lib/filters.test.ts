import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFilters } from "./filters.ts";

const today = "2026-12-28";

test("defaults to the next seven days", () => {
  const filters = parseFilters({}, today);
  assert.equal(filters.from, "2026-12-28");
  assert.equal(filters.to, "2027-01-03");
  assert.equal(filters.price, null);
  assert.equal(filters.page, 1);
});

test("keeps valid filters, including zero", () => {
  const filters = parseFilters(
    { from: "2027-01-02", to: "2027-01-05", price: "0", age: "30" },
    today,
  );
  assert.equal(filters.from, "2027-01-02");
  assert.equal(filters.to, "2027-01-05");
  assert.equal(filters.price, 0);
  assert.equal(filters.age, 30);
});

test("ignores invalid filters", () => {
  const filters = parseFilters(
    {
      from: "2027-02-31",
      to: "2020-01-01",
      price: "abc",
      age: "-1",
      lat: "48.8",
      page: "0",
    },
    today,
  );
  assert.deepEqual(filters, parseFilters({}, today));
});
