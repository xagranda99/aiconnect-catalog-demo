// Site-owned data. In production this stays on the site's server and is
// exposed to the visitor's model as tools; the site never holds a
// provider API key and never pays per answer.
export const catalog = [
  { id: "lamp-01", name: "Aurora Table Lamp", category: "lighting", priceEur: 79, stock: 14, tags: ["warm light", "desk", "dimmable"] },
  { id: "chair-01", name: "Nube Lounge Chair", category: "furniture", priceEur: 349, stock: 3, tags: ["reading", "fabric"] },
  { id: "desk-01", name: "Atlas Standing Desk", category: "furniture", priceEur: 499, stock: 8, tags: ["electric", "home office"] },
  { id: "mug-01", name: "Terra Stoneware Mug", category: "kitchen", priceEur: 18, stock: 120, tags: ["ceramic", "coffee"] },
];

export function searchCatalog({ query = "", maxPriceEur = Infinity } = {}) {
  const q = query.toLowerCase().trim();
  return catalog.filter(
    (p) =>
      p.priceEur <= maxPriceEur &&
      (!q ||
        [p.name, p.category, ...p.tags].join(" ").toLowerCase().includes(q)),
  );
}

export function getProduct(id) {
  return catalog.find((p) => p.id === id) ?? null;
}

// MCP-style tool definitions the page can announce to AI Connect.
export const tools = [
  {
    name: "search_catalog",
    description: "Search the shop catalog by keyword and optional max price in EUR.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        maxPriceEur: { type: "number" },
      },
    },
  },
  {
    name: "get_product",
    description: "Get one product by id, including live stock.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
];

export function callTool(name, args = {}) {
  if (name === "search_catalog") return searchCatalog(args);
  if (name === "get_product") return getProduct(args.id);
  throw new Error(`Unknown tool: ${name}`);
}
