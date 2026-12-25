import assert from "node:assert/strict";
import { test } from "node:test";
import { findCopies, type Pair } from "./copies.ts";

const pair = (a: string, b: string, changes: Partial<Pair> = {}): Pair => ({
  a,
  b,
  aRank: 2,
  bRank: 18,
  aDays: 1,
  bDays: 1,
  sharedDays: 1,
  sameStarts: 1,
  sameTitle: false,
  ...changes,
});
const copies = (...pairs: Pair[]) => Object.fromEntries(findCopies(pairs));

test("keeps the preferred listing when the dates match", () => {
  assert.deepEqual(copies(pair("city", "agenda")), { agenda: "city" });
  assert.deepEqual(copies(pair("agenda", "city", { aRank: 18, bRank: 2 })), {
    agenda: "city",
  });
});

test("replaces listings of single dates with the one that has them all", () => {
  assert.deepEqual(
    copies(
      pair("friday 1", "all fridays", { bDays: 9 }),
      pair("friday 2", "all fridays", { bDays: 9 }),
    ),
    { "friday 1": "all fridays", "friday 2": "all fridays" },
  );
});

test("keeps a single date held at another time than the series", () => {
  assert.deepEqual(
    copies(pair("tour", "show", { bDays: 9, sameStarts: 0 })),
    {},
  );
});

test("ignores the time when the title is the same", () => {
  assert.deepEqual(
    copies(pair("show", "run", { bDays: 9, sameStarts: 0, sameTitle: true })),
    { show: "run" },
  );
});

test("keeps listings that share few dates", () => {
  assert.deepEqual(copies(pair("a", "b", { aDays: 5, bDays: 9 })), {});
});

test("always leaves one listing visible", () => {
  const loop = copies(
    pair("a", "b", { bDays: 3 }),
    pair("b", "c", { aDays: 3, bDays: 9, sharedDays: 3, sameStarts: 3 }),
    pair("c", "a", { aRank: 1, bRank: 2 }),
    pair("c", "a", { aDays: 1, bDays: 3 }),
  );
  assert.deepEqual(loop, { a: "c", b: "c" });
});
