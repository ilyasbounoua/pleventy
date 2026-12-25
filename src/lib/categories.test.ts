import assert from "node:assert/strict";
import { test } from "node:test";
import { CATEGORIES, categorize, readSkipped } from "./categories.ts";

test("maps labels to unique categories, or other", () => {
  const mapping = { Expo: "exhibition", Photo: "exhibition" } as const;
  assert.deepEqual(categorize(["Expo", "Photo", "New"], mapping), [
    "exhibition",
  ]);
  assert.deepEqual(categorize([], mapping), ["other"]);
});

test("reads the unticked categories, and needs one ticked", () => {
  assert.deepEqual(readSkipped([...CATEGORIES]), []);
  assert.deepEqual(readSkipped(CATEGORIES.filter((name) => name !== "music")), [
    "music",
  ]);
  assert.equal(readSkipped([]), null);
  assert.equal(readSkipped(["nonsense"]), null);
});
