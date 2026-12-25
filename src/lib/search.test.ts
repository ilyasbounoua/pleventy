import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeSearch, parseSearch } from "./search.ts";

const today = "2026-12-23";
const places = [
  { value: "Paris", label: "Paris" },
  { value: "75011", label: "Paris 11e" },
  { value: "Lyon", label: "Lyon" },
  { value: "69003", label: "Lyon 3e" },
  { value: "Montreuil", label: "Montreuil" },
  { value: "Issy-les-Moulineaux", label: "Issy-les-Moulineaux" },
];
const parse = (text: string) => parseSearch(text, today, places);
const weekend = { from: "2026-12-26", to: "2026-12-27" };

test("understands whole sentences in French and English", () => {
  assert.deepEqual(parse("concert jazz ce week-end, gratuit"), {
    q: "jazz",
    ...weekend,
    priceMax: 0,
    categories: ["music"],
  });
  assert.deepEqual(parse("Rock concerts this weekend in Paris"), {
    q: "rock",
    ...weekend,
    place: "Paris",
    categories: ["music"],
  });
});

test("understands dates", () => {
  const range = (text: string) => {
    const { from, to, q } = parse(text);
    return [from, to, q];
  };
  assert.deepEqual(range("demain"), ["2026-12-24", "2026-12-24", ""]);
  assert.deepEqual(range("samedi soir"), ["2026-12-26", "2026-12-26", ""]);
  assert.deepEqual(range("week-end prochain"), [
    "2027-01-02",
    "2027-01-03",
    "",
  ]);
  assert.deepEqual(range("next week"), ["2026-12-28", "2027-01-03", ""]);
  assert.deepEqual(range("31 décembre"), ["2026-12-31", "2026-12-31", ""]);
  assert.deepEqual(range("le 2/1"), ["2027-01-02", "2027-01-02", ""]);
  assert.deepEqual(range("en février"), ["2027-02-01", "2027-02-28", ""]);
  assert.deepEqual(range("Mika"), [undefined, undefined, "mika"]);
  assert.deepEqual(
    parseSearch("ce week-end", "2026-12-27", places).from,
    "2026-12-27",
  );
});

test("understands places, prices and ages", () => {
  assert.equal(
    parse("théâtre à Issy les Moulineaux").place,
    "Issy-les-Moulineaux",
  );
  assert.equal(parse("expo paris 11e").place, "75011");
  assert.equal(parse("11ème arrondissement").place, "75011");
  assert.equal(parse("sortie 75011").place, "75011");
  assert.equal(parse("moins de 20 €").priceMax, 20);
  assert.equal(parse("atelier 8 ans").age, 8);
  assert.equal(parse("les misérables").q, "miserables");
});

test("finds districts of the right city", () => {
  assert.equal(parse("jazz lyon 3e").place, "69003");
  assert.equal(parse("jazz 3e arrondissement de Lyon").place, "69003");
  assert.equal(parse("jazz 11e").place, "75011");
  assert.equal(parse("jazz lyon").place, "Lyon");
});

test("keeps the current filters unless the sentence replaces them", () => {
  const merge = (current: Record<string, string>, text: string) =>
    mergeSearch(current, parse(text), today);
  const chosen = {
    q: "rock",
    from: "2027-01-10",
    to: "2027-01-20",
    priceMax: "30",
    age: "8",
    place: "Montreuil",
    categories: "kids",
  };
  assert.deepEqual(merge(chosen, "jazz"), { ...chosen, q: "jazz" });
  assert.deepEqual(merge(chosen, "concert gratuit"), {
    from: "2027-01-10",
    to: "2027-01-20",
    priceMax: "0",
    age: "8",
    place: "Montreuil",
    categories: "music",
  });
  assert.deepEqual(merge({ lat: "48", lon: "2", radius: "5" }, "paris"), {
    place: "Paris",
  });
  const week = { from: today, to: "2026-12-29" };
  assert.equal(merge(week, "mika").to, "2027-12-23");
  assert.deepEqual(merge(week, ""), week);
});
