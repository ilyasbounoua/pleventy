import assert from "node:assert/strict";
import { test } from "node:test";
import {
  districtNumber,
  parsePlaceRequest,
  pickCity,
  searchPlaces,
} from "./places.ts";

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

const city = (name: string, changes = {}) => ({
  id: 1,
  name,
  country: "France",
  feature_code: "PPL",
  population: 44_000,
  ...changes,
});

test("accepts only real cities with the requested name", () => {
  assert.deepEqual(pickCity([city("York"), city("Évry", { id: 2 })], "evry"), {
    id: 2,
    name: "Évry",
    country: "France",
  });
  assert.equal(pickCity([city("Merdey")], "merde"), null);
  assert.equal(
    pickCity([city("Banane", { population: null })], "banane"),
    null,
  );
  assert.equal(
    pickCity([city("Alpes", { feature_code: "MT" })], "alpes"),
    null,
  );
  assert.equal(pickCity(undefined, "asdfgh"), null);
});

test("numbers the districts of Paris, Lyon and Marseille", () => {
  assert.equal(districtNumber("Paris", "75011"), 11);
  assert.equal(districtNumber("Lyon", "69003"), 3);
  assert.equal(districtNumber("Marseille", "13016"), 16);
  assert.equal(districtNumber("Marseille", "13090"), null);
  assert.equal(districtNumber("Nantes", "44000"), null);
});
