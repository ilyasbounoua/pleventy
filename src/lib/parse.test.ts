import assert from "node:assert/strict";
import { test } from "node:test";
import {
  htmlToText,
  parseAudience,
  parsePrice,
  parseSessions,
} from "./parse.ts";

test("parses prices", () => {
  const cases: [string | null, number | null, number | null][] = [
    ["140 euros par groupe.", 140, 140],
    ["De 15,50 à 26,65 euros.", 15.5, 26.65],
    ["de 5€ à 28€", 5, 28],
    ["Tarif standard : 19 EUR Tarif réduit : 15 EUR", 15, 19],
    ["5, 10, 15, 20, 25 ou 30 € au choix", 5, 30],
    ["Adulte : 14,50 € - 18 ans : 10,00 €", 10, 14.5],
    ["1 200 €", 1200, 1200],
    ["Réservation au 01 42 09 31 24", null, null],
    ["Remise de 10%", null, null],
    [null, null, null],
  ];
  for (const [text, min, max] of cases) {
    assert.deepEqual(parsePrice(text), { min, max }, String(text));
  }
});

test("parses audiences", () => {
  const cases: [string, number | null, number | null][] = [
    ["Tout public.", 0, null],
    ["Tout public. A partir de 6 ans.", 6, null],
    ["Public adultes.", 18, null],
    ["Public adultes. A partir de 16 ans.", 16, null],
    ["Public jeunes et adultes.", null, null],
    ["Public enfants. A partir de 3 ans. Jusqu'à 7 ans.", 3, 7],
    ["Public enfants. A partir de 5 ans.", 5, 17],
  ];
  for (const [text, min, max] of cases) {
    assert.deepEqual(parseAudience(text), { min, max }, text);
  }
});

test("keeps local session times and ignores the source offset", () => {
  assert.deepEqual(
    parseSessions("2027-01-12T18:00:00+02:00_2027-01-12T20:00:00+02:00"),
    [{ startsAt: "2027-01-12T18:00:00", endsAt: "2027-01-12T20:00:00" }],
  );
});

test("handles unknown and past-midnight session ends", () => {
  assert.deepEqual(
    parseSessions(
      "2026-12-30T20:00:00+02:00_2026-12-30T20:00:00+02:00;2026-12-31T22:00:00+02:00_2026-12-31T02:00:00+02:00",
    ),
    [
      { startsAt: "2026-12-30T20:00:00", endsAt: null },
      { startsAt: "2026-12-31T22:00:00", endsAt: "2027-01-01T02:00:00" },
    ],
  );
});

test("converts html to text", () => {
  assert.equal(htmlToText("<p>Tarif&nbsp;: <b>5 €</b></p>"), "Tarif : 5 €");
  assert.equal(htmlToText("<p></p>"), null);
});
