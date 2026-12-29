import { test } from "node:test";
import assert from "node:assert/strict";
import { searchCatalog, callTool, tools } from "../src/catalog.js";

test("search finds the lamp by tag", () => {
  assert.equal(searchCatalog({ query: "dimmable" })[0].id, "lamp-01");
});

test("max price filter excludes the desk", () => {
  const ids = searchCatalog({ maxPriceEur: 100 }).map((p) => p.id);
  assert.ok(!ids.includes("desk-01"));
});

test("tools/list shape and tools/call round-trip", () => {
  assert.deepEqual(tools.map((t) => t.name), ["search_catalog", "get_product"]);
  assert.equal(callTool("get_product", { id: "mug-01" }).priceEur, 18);
  assert.throws(() => callTool("nope"), /Unknown tool/);
});
