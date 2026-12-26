import assert from "node:assert/strict";
import { test } from "node:test";
import { hideDetails } from "./visits.ts";

test("keeps the page and the city, never a position or a search", () => {
  const hide = (path: string) => hideDetails(`https://pleventy.test${path}`);
  assert.equal(
    hide("/en?lat=48.85&lon=2.35&q=jazz&age=8"),
    "https://pleventy.test/en",
  );
  assert.equal(
    hide("/?place=Lyon&from=2027-01-01"),
    "https://pleventy.test/?place=Lyon",
  );
  assert.equal(hide("/share/42"), "https://pleventy.test/share/status");
});
