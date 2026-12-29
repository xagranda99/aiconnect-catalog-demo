import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, searchCatalog, callTool, tools } from "../src/catalog.js";
import { planToolCall, answerWithoutWallet } from "../src/agent.js";
import { runEvals } from "../src/evals.js";
import { createRateLimiter, structuredLog } from "../src/guard.js";
import { createAppServer } from "../src/server.js";

test("exact price and stock for every product", () => {
  assert.deepEqual(
    catalog.map(({ id, priceEur, stock }) => [id, priceEur, stock]),
    [
      ["lamp-01", 79, 14],
      ["chair-01", 349, 3],
      ["desk-01", 499, 8],
      ["mug-01", 18, 120],
    ],
  );
});

test("price cap is inclusive at the boundary", () => {
  assert.deepEqual(searchCatalog({ query: "lamp", maxPriceEur: 79 }).map((p) => p.id), ["lamp-01"]);
  assert.deepEqual(searchCatalog({ query: "lamp", maxPriceEur: 78 }), []);
});

test("search ranks the lamp first for warm desk lamp", () => {
  const [first] = searchCatalog({ query: "warm desk lamp", maxPriceEur: 100 });
  assert.equal(first.id, "lamp-01");
  assert.equal(first.priceEur, 79);
  assert.equal(first.stock, 14);
});

test("tools list shape and call round trip", () => {
  assert.deepEqual(tools.map((t) => t.name), ["search_catalog", "get_product"]);
  assert.equal(callTool("get_product", { id: "mug-01" }).stock, 120);
  assert.throws(() => callTool("nope"), /Unknown tool/);
});

test("invalid tool arguments are rejected", () => {
  assert.throws(() => callTool("search_catalog", { query: "lamp", maxPriceEur: -1 }), /out of range/);
  assert.throws(() => callTool("search_catalog", { query: "x".repeat(121) }), /too long/);
  assert.throws(() => callTool("get_product", { id: "../secret" }), /lamp-01/);
});

test("planner picks the right tool and price cap", () => {
  assert.deepEqual(planToolCall("reading chair under 400"), {
    tool: "search_catalog",
    args: { query: "reading chair", maxPriceEur: 400 },
    reason: "keyword plus price cap",
  });
  assert.equal(planToolCall("show desk-01").tool, "get_product");
});

test("fallback without AI Wallet returns exact catalog data", () => {
  const answer = answerWithoutWallet("coffee mug");
  assert.equal(answer.mode, "fallback");
  assert.deepEqual(answer.items.map(({ id, priceEur, stock }) => [id, priceEur, stock]), [["mug-01", 18, 120]]);
});

test("all tool calling evals pass", () => {
  const report = runEvals();
  assert.equal(report.failed, 0, JSON.stringify(report.results.filter((r) => !r.pass)));
  assert.equal(report.passed, report.total);
  assert.ok(report.total >= 16);
});

test("rate limiter blocks after the limit and recovers", () => {
  let now = 1000;
  const limiter = createRateLimiter({ limit: 2, windowMs: 60000, now: () => now });
  assert.equal(limiter.check("ip").allowed, true);
  assert.equal(limiter.check("ip").allowed, true);
  const blocked = limiter.check("ip");
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterMs > 0);
  now += 60001;
  assert.equal(limiter.check("ip").allowed, true);
});

test("structured logs are JSON and drop sensitive fields", () => {
  const lines = [];
  const record = structuredLog("tool_call", { tool: "search_catalog", query: "secret", apiKey: "nope" }, (line) => lines.push(line));
  assert.equal(record.event, "tool_call");
  assert.equal("query" in record, false);
  assert.equal("apiKey" in record, false);
  assert.equal(JSON.parse(lines[0]).tool, "search_catalog");
});

test("server enforces rate limit with 429", async () => {
  const logs = [];
  const server = createAppServer({
    limiter: createRateLimiter({ limit: 1, windowMs: 60000 }),
    log: (event, fields) => logs.push({ event, ...fields }),
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const payload = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  try {
    const first = await fetch(`http://127.0.0.1:${port}/api/mcp`, { method: "POST", body: payload });
    const second = await fetch(`http://127.0.0.1:${port}/api/mcp`, { method: "POST", body: payload });
    assert.equal(first.status, 200);
    assert.equal(second.status, 429);
    assert.ok(logs.some((entry) => entry.event === "rate_limited"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
