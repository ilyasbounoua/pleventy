import assert from "node:assert/strict";
import { test } from "node:test";
import { createLimiter } from "./limit.ts";

test("limits each key separately, then forgets", () => {
  const allow = createLimiter(2, 1000);
  assert.equal(allow("a", 0), true);
  assert.equal(allow("a", 10), true);
  assert.equal(allow("a", 20), false);
  assert.equal(allow("b", 20), true);
  assert.equal(allow("c", 20, false), true);
  assert.equal(allow("c", 20), true);
  assert.equal(allow("c", 20), true);
  assert.equal(allow("a", 1005), true);
  assert.equal(allow("a", 1006), false);
});
