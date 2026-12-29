import { planToolCall, answerWithoutWallet } from "./agent.js";
import { callTool } from "./catalog.js";

// Evals check the part that must never drift
// right tool, right arguments, exact price, exact stock, no invented items
export const evalCases = [
  { name: "lamp under 100", input: "warm desk lamp under 100", tool: "search_catalog", ids: ["lamp-01"], prices: [79], stock: [14] },
  { name: "lamp at exact cap", input: "lamp under 79", tool: "search_catalog", ids: ["lamp-01"], prices: [79], stock: [14] },
  { name: "lamp below price", input: "lamp under 78", tool: "search_catalog", ids: [], prices: [], stock: [] },
  { name: "coffee mug", input: "coffee mug", tool: "search_catalog", ids: ["mug-01"], prices: [18], stock: [120] },
  { name: "reading chair under 400", input: "reading chair under 400", tool: "search_catalog", ids: ["chair-01"], prices: [349], stock: [3] },
  { name: "standing desk too expensive", input: "standing desk under 400", tool: "search_catalog", ids: [], prices: [], stock: [] },
  { name: "standing desk exact", input: "standing desk", tool: "search_catalog", ids: ["desk-01"], prices: [499], stock: [8] },
  { name: "product id lookup", input: "show desk-01", tool: "get_product", ids: ["desk-01"], prices: [499], stock: [8] },
  { name: "unknown product", input: "show sofa-99", tool: "get_product", ids: [], prices: [], stock: [] },
  { name: "unknown keyword", input: "spaceship", tool: "search_catalog", ids: [], prices: [], stock: [] },
  { name: "empty request", input: "", tool: null, ids: [], prices: [], stock: [] },
  { name: "kitchen category", input: "kitchen", tool: "search_catalog", ids: ["mug-01"], prices: [18], stock: [120] },
];

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function runEvals(cases = evalCases) {
  const results = cases.map((testCase) => {
    const plan = planToolCall(testCase.input);
    const answer = answerWithoutWallet(testCase.input);
    const ids = answer.items.map((item) => item.id);
    const prices = answer.items.map((item) => item.priceEur);
    const stock = answer.items.map((item) => item.stock);
    const checks = {
      tool: plan.tool === testCase.tool,
      ids: same(ids, testCase.ids),
      prices: same(prices, testCase.prices),
      stock: same(stock, testCase.stock),
    };
    return { name: testCase.name, pass: Object.values(checks).every(Boolean), checks, ids, prices, stock };
  });

  const guardCases = [
    { name: "unknown tool rejected", run: () => callTool("delete_catalog") },
    { name: "negative price rejected", run: () => callTool("search_catalog", { query: "lamp", maxPriceEur: -1 }) },
    { name: "oversized query rejected", run: () => callTool("search_catalog", { query: "x".repeat(121) }) },
    { name: "bad product id rejected", run: () => callTool("get_product", { id: "../secret" }) },
  ].map((testCase) => {
    let pass = false;
    try { testCase.run(); } catch { pass = true; }
    return { name: testCase.name, pass, checks: { rejected: pass }, ids: [], prices: [], stock: [] };
  });

  const all = [...results, ...guardCases];
  const passed = all.filter((result) => result.pass).length;
  return { total: all.length, passed, failed: all.length - passed, results: all };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = runEvals();
  for (const result of report.results) {
    console.log(`${result.pass ? "PASS" : "FAIL"} ${result.name} ids=${result.ids.join(",") || "none"} prices=${result.prices.join(",") || "none"} stock=${result.stock.join(",") || "none"}`);
  }
  console.log(`\n${report.passed}/${report.total} evals passed`);
  if (report.failed) process.exitCode = 1;
}
