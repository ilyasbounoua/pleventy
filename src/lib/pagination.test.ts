import assert from "node:assert/strict";
import { test } from "node:test";
import { pageItems } from "./pagination.ts";

const render = (current: number, count: number) =>
  pageItems(current, count)
    .map((item) => (item.type === "page" ? item.page : "…"))
    .join(" ");

test("lists the first, last and nearby pages", () => {
  assert.equal(render(1, 1), "1");
  assert.equal(render(1, 3), "1 2 3");
  assert.equal(render(1, 48), "1 2 … 48");
  assert.equal(render(20, 48), "1 … 19 20 21 … 48");
  assert.equal(render(48, 48), "1 … 47 48");
});
