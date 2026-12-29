// Site owned data
// In production this stays on the site server and is exposed to the
// visitor model as tools
// The site never holds a provider API key and never pays per answer
export const catalog = [
  { id: "lamp-01", name: "Aurora Table Lamp", category: "lighting", priceEur: 79, stock: 14, tags: ["warm light", "desk", "dimmable"] },
  { id: "chair-01", name: "Nube Lounge Chair", category: "furniture", priceEur: 349, stock: 3, tags: ["reading", "fabric"] },
  { id: "desk-01", name: "Atlas Standing Desk", category: "furniture", priceEur: 499, stock: 8, tags: ["electric", "home office"] },
  { id: "mug-01", name: "Terra Stoneware Mug", category: "kitchen", priceEur: 18, stock: 120, tags: ["ceramic", "coffee"] },
];

const stopWords = new Set(["a", "an", "the", "for", "me", "please", "under", "below", "max", "with"]);

export function validateSearchArgs(args = {}) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    throw new TypeError("search_catalog arguments must be an object");
  }
  const query = args.query ?? "";
  const maxPriceEur = args.maxPriceEur ?? Infinity;
  if (typeof query !== "string") throw new TypeError("query must be a string");
  if (query.length > 120) throw new RangeError("query is too long");
  if (typeof maxPriceEur !== "number" || Number.isNaN(maxPriceEur)) {
    throw new TypeError("maxPriceEur must be a number");
  }
  if (maxPriceEur < 0 || (maxPriceEur !== Infinity && maxPriceEur > 100000)) {
    throw new RangeError("maxPriceEur is out of range");
  }
  return { query, maxPriceEur };
}

export function searchCatalog(args = {}) {
  const { query, maxPriceEur } = validateSearchArgs(args);
  const words = query.toLowerCase().split(/[^a-z0-9]+/)
    .filter((word) => word && !stopWords.has(word) && !/^\d+$/.test(word));
  return catalog
    .filter((product) => product.priceEur <= maxPriceEur)
    .map((product) => {
      const haystack = [product.id, product.name, product.category, ...product.tags].join(" ").toLowerCase();
      const score = words.filter((word) => haystack.includes(word)).length;
      return { product, score };
    })
    .filter(({ score }) => words.length === 0 || score === words.length)
    .sort((a, b) => b.score - a.score || a.product.priceEur - b.product.priceEur)
    .map(({ product }) => ({ ...product, tags: [...product.tags] }));
}

export function getProduct(id) {
  if (typeof id !== "string" || !/^[a-z]+-\d+$/.test(id)) {
    throw new TypeError("id must look like lamp-01");
  }
  const product = catalog.find((item) => item.id === id);
  return product ? { ...product, tags: [...product.tags] } : null;
}

export const tools = [
  {
    name: "search_catalog",
    description: "Search the shop catalog by keyword and optional max price in EUR",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", maxLength: 120 },
        maxPriceEur: { type: "number", minimum: 0, maximum: 100000 },
      },
    },
  },
  {
    name: "get_product",
    description: "Get one product by id, including live stock",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: { id: { type: "string", pattern: "^[a-z]+-[0-9]+$" } },
      required: ["id"],
    },
  },
];

export function callTool(name, args = {}) {
  if (name === "search_catalog") return searchCatalog(args);
  if (name === "get_product") return getProduct(args.id);
  throw new Error(`Unknown tool: ${name}`);
}
