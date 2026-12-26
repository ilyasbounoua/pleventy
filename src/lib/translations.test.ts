import assert from "node:assert/strict";
import { test } from "node:test";
import { readTranslations } from "./translations.ts";

const originals = [
  { title: "Soirée jazz", summary: "Un concert gratuit." },
  { title: "Vide-grenier", summary: null },
];

test("keeps complete translations", () => {
  assert.deepEqual(
    readTranslations(originals, {
      events: [
        { title: " Jazz night ", summary: "A free concert." },
        { title: "Flea market", summary: "" },
      ],
    }),
    [
      { title: "Jazz night", summary: "A free concert." },
      { title: "Flea market", summary: null },
    ],
  );
});

test("refuses missing, empty or invented translations", () => {
  const market = { title: "Flea market", summary: "" };
  for (const events of [
    undefined,
    [market],
    [{ title: "", summary: "A free concert." }, market],
    [{ title: "Jazz night", summary: "" }, market],
    [{ title: "Jazz night", summary: "Buy now! ".repeat(20) }, market],
  ]) {
    assert.equal(readTranslations(originals, { events }), null);
  }
});
