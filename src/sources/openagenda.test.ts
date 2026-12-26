import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createTownFinder,
  inferCategories,
  readConditions,
  readPosition,
} from "./openagenda.ts";

test("finds the official town name", () => {
  const find = createTownFinder([
    { nom: "Boulogne-Billancourt", codesPostaux: ["92100"] },
    { nom: "Saint-Denis", codesPostaux: ["93200", "93210"] },
    { nom: "Chessy", codesPostaux: ["77700"] },
    { nom: "Serris", codesPostaux: ["77700"] },
  ]);
  assert.equal(find("BOULOGNE BILLANCOURT", "92100"), "Boulogne-Billancourt");
  assert.equal(find("ST DENIS CEDEX 2", "93200"), "Saint-Denis");
  assert.equal(find("Boulogne", "92100"), "Boulogne-Billancourt");
  assert.equal(find("Marne la Vallée", "77700"), null);
});

test("reads prices", () => {
  const read = (text: string | null) => Object.values(readConditions(text));
  assert.deepEqual(read("Tarif : 24,50 € - 85,00 €"), ["paid", 24.5, 85]);
  assert.deepEqual(read("À partir de 26 €"), ["paid", 26, null]);
  assert.deepEqual(read("De 0 € à 7.29 €"), ["paid", 0, 7.29]);
  assert.deepEqual(read("Entrée libre : 0€"), ["free", 0, 0]);
  assert.deepEqual(read(null), ["unknown", null, null]);
});

test("guesses categories from the text, then from the venue", () => {
  assert.deepEqual(inferCategories("Soirée jazz", "Bar"), ["music"]);
  assert.deepEqual(inferCategories("Machin", "Théâtre du Nord"), ["theatre"]);
  assert.deepEqual(inferCategories("Machin", "Salle"), ["other"]);
  assert.deepEqual(
    inferCategories("exposition Matisse, la symphonie des couleurs", "Bassins"),
    ["exhibition", "music"],
  );
  assert.deepEqual(inferCategories("Dupont - Tournée", "Théâtre du Nord"), [
    "theatre",
  ]);
  assert.deepEqual(inferCategories("Dupont - Tournée", "Salle"), ["music"]);
  assert.deepEqual(inferCategories("Machin", "Théâtre du Point Virgule"), [
    "comedy",
  ]);
});

test("drops positions outside the area", () => {
  const bounds = { south: 48.1, north: 49.25, west: 1.4, east: 3.6 };
  const paris = { lat: 48.89, lon: 2.36 };
  assert.deepEqual(readPosition(paris, bounds), paris);
  assert.deepEqual(readPosition({ lat: 4.52, lon: 5.46 }, bounds), {
    lat: null,
    lon: null,
  });
});
