import assert from "node:assert/strict";
import { test } from "node:test";
import { categorize } from "./categories.ts";

test("maps labels to unique categories, or other", () => {
  const mapping = { Expo: "exhibition", Photo: "exhibition" } as const;
  assert.deepEqual(categorize(["Expo", "Photo", "New"], mapping), [
    "exhibition",
  ]);
  assert.deepEqual(categorize([], mapping), ["other"]);
});
