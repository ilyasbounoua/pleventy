import assert from "node:assert/strict";
import { test } from "node:test";
import { countActive, parseFilters, withSavedPlace } from "./filters.ts";

const today = "2026-12-28";

test("defaults to the next seven days", () => {
  const filters = parseFilters({}, today);
  assert.equal(filters.from, "2026-12-28");
  assert.equal(filters.to, "2027-01-03");
  assert.equal(filters.priceMax, null);
  assert.equal(filters.page, 1);
});

test("keeps valid filters, including zero", () => {
  const filters = parseFilters(
    {
      from: "2027-01-02",
      to: "2027-01-05",
      priceMin: "0",
      priceMax: "15",
      age: "30",
    },
    today,
  );
  assert.equal(filters.from, "2027-01-02");
  assert.equal(filters.to, "2027-01-05");
  assert.equal(filters.priceMin, 0);
  assert.equal(filters.priceMax, 15);
  assert.equal(filters.age, 30);
});

test("ignores invalid filters", () => {
  const filters = parseFilters(
    {
      from: "2027-02-31",
      to: "2020-01-01",
      priceMax: "abc",
      age: "-1",
      lat: "48.8",
      page: "0",
    },
    today,
  );
  assert.deepEqual(filters, parseFilters({}, today));
});

test("uses either a chosen place or the current position", () => {
  assert.equal(parseFilters({ place: "75011" }, today).place, "75011");
  const located = parseFilters(
    { place: "75011", lat: "48.86", lon: "2.35" },
    today,
  );
  assert.equal(located.place, null);
  assert.equal(located.lat, 48.86);
});

test("reads the event kind", () => {
  assert.equal(parseFilters({ kind: "one-off" }, today).kind, "one-off");
  assert.equal(parseFilters({ kind: "other" }, today).kind, null);
});

test("never starts in the past", () => {
  const filters = parseFilters({ from: "2026-12-01", to: "2026-12-05" }, today);
  assert.equal(filters.from, today);
  assert.equal(filters.to, "2027-01-03");
});

test("keeps only known categories", () => {
  const { categories } = parseFilters(
    { categories: "music,nope,music,kids" },
    today,
  );
  assert.deepEqual(categories, ["music", "kids"]);
  assert.deepEqual(parseFilters({}, today).categories, []);
});

test("counts the filters in use", () => {
  const today = "2026-12-25";
  const count = (params: Record<string, string>) =>
    countActive(parseFilters(params, today), today);
  assert.equal(count({}), 0);
  assert.equal(count({ q: "jazz", page: "2" }), 0);
  assert.equal(count({ priceMin: "5", priceMax: "20", place: "Paris" }), 2);
  assert.equal(count({ to: "2027-01-31", categories: "music,kids" }), 2);
});

test("uses the saved place only when no filter is given", () => {
  const read = (params: object) =>
    withSavedPlace({ ...params }, "Rennes", "2026-12-26").place;
  assert.equal(read({}), "Rennes");
  assert.equal(read({ utm_source: "friend" }), "Rennes");
  assert.equal(read({ place: "" }), "");
  assert.equal(read({ place: "Lyon" }), "Lyon");
  assert.equal(read({ q: "jazz" }), undefined);
});

test("sorts by distance only near a position", () => {
  const read = (params: object) => parseFilters({ ...params }, today).sort;
  assert.equal(read({}), "mix");
  assert.equal(read({ sort: "price" }), "price");
  assert.equal(read({ sort: "drop table" }), "mix");
  assert.equal(read({ sort: "distance" }), "mix");
  assert.equal(read({ sort: "distance", lat: "48.8", lon: "2.3" }), "distance");
});

test("reads the direction, except for the mix", () => {
  const read = (sort: string, direction: string) =>
    parseFilters({ sort, direction }, today).direction;
  assert.equal(read("price", "desc"), "desc");
  assert.equal(read("price", "sideways"), "asc");
  assert.equal(read("mix", "desc"), "asc");
});
