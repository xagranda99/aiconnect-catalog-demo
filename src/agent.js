import { callTool } from "./catalog.js";

// Deterministic planner used for evals and for the no wallet fallback
// With AI Wallet, the visitor model makes this decision instead
// The tool contract stays the same either way
export function planToolCall(text = "") {
  const input = String(text).trim();
  if (!input) return { tool: null, args: {}, reason: "empty request" };
  if (input.length > 240) return { tool: null, args: {}, reason: "request too long" };

  const id = input.toLowerCase().match(/\b[a-z]+-\d+\b/);
  if (id) return { tool: "get_product", args: { id: id[0] }, reason: "product id in request" };

  const price = input.match(/(?:under|below|max|up to)\s*€?\s*(\d+(?:\.\d+)?)/i);
  const query = input
    .replace(/(?:under|below|max|up to)\s*€?\s*\d+(?:\.\d+)?/gi, "")
    .replace(/\b(show|find|search|looking for|i want|i need|please)\b/gi, "")
    .trim();
  const args = { query };
  if (price) args.maxPriceEur = Number(price[1]);
  return { tool: "search_catalog", args, reason: price ? "keyword plus price cap" : "keyword search" };
}

export function answerWithoutWallet(text) {
  const plan = planToolCall(text);
  if (!plan.tool) {
    return {
      mode: "fallback",
      plan,
      items: [],
      message: "Ask for a product name or a price cap and I will search the catalog directly",
    };
  }
  const result = callTool(plan.tool, plan.args);
  const items = Array.isArray(result) ? result : result ? [result] : [];
  return {
    mode: "fallback",
    plan,
    items,
    message: items.length
      ? "No AI Wallet here, so this answer came from direct catalog search with exact price and stock"
      : "No AI Wallet here and no catalog match for that request",
  };
}
