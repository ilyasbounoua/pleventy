import assert from "node:assert/strict";
import { test } from "node:test";
import { inCity } from "./cities.ts";
import { parseFilters } from "./filters.ts";
import { describeSearch } from "./seo.ts";

const places = [
  { value: "Grenoble", label: "Grenoble" },
  { value: "75011", label: "Paris 11e" },
];
const describe = (params: object) =>
  describeSearch("fr", parseFilters({ ...params }, "2027-01-01"), places);

test("gives each city its own title and address", () => {
  const page = describe({ place: "Grenoble", from: "2027-02-01", page: "2" });
  assert.match(String(page.title), /^Que faire à Grenoble \?/);
  assert.equal(
    page.alternates?.canonical,
    "https://pleventy.vercel.app?place=Grenoble",
  );
  assert.match(
    String(describe({ place: "75011", categories: "music" }).title),
    /^Concerts et musique à Paris 11e/,
  );
});

test("keeps searches, positions and unknown places out of search engines", () => {
  for (const params of [
    { q: "jazz" },
    { lat: "48.8", lon: "2.3" },
    { place: "Buy pills" },
  ]) {
    const page = describe(params);
    assert.deepEqual(page.robots, { index: false });
    assert.ok(!JSON.stringify(page).includes("pills"));
  }
  assert.equal(describe({}).robots, undefined);
});

test("uses the right French preposition", () => {
  assert.equal(inCity("Le Bouscat"), "au Bouscat");
  assert.equal(inCity("Les Ulis"), "aux Ulis");
  assert.equal(inCity("La Courneuve"), "à La Courneuve");
});
