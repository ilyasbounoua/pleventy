import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePlaceRequest, searchPlaces } from "./places.ts";

const places = ["Paris", "Paris 11e", "Cormeilles-en-Parisis", "Évry"].map(
  (label) => ({ value: label === "Paris 11e" ? "75011" : label, label }),
);
const search = (text: string) =>
  searchPlaces(places, text).map(({ label }) => label);

test("finds places without accents, by postcode, best matches first", () => {
  assert.deepEqual(search("evry"), ["Évry"]);
  assert.deepEqual(search("75011"), ["Paris 11e"]);
  assert.deepEqual(search("paris"), [
    "Paris",
    "Paris 11e",
    "Cormeilles-en-Parisis",
  ]);
  assert.deepEqual(search("New York"), []);
});

test("accepts only plausible place names as requests", () => {
  assert.equal(parsePlaceRequest("  New   York "), "New York");
  assert.equal(parsePlaceRequest("L'Haÿ-les-Roses"), "L'Haÿ-les-Roses");
  assert.equal(parsePlaceRequest("https://spam.example"), null);
  assert.equal(parsePlaceRequest("x"), null);
});
