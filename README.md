# Catalog assistant, TensorPass AI Connect demo

Live demo: https://xagranda99.github.io/aiconnect-catalog-demo/

![Demo](assets/demo.gif)

Built by Xavier Granda Paz, GitHub xagranda99, after being shortlisted for the TensorPass AI Engineer role

## Idea

**The shop pays €0 per answer, your AI does the talking**

The assistant runs on each visitor's own ChatGPT, Claude or Gemini account through AI Wallet and TensorPass AI Connect. The shop does not pay per answer and does not hold a provider key. It only exposes catalog tools that the visitor's model can call

- No key on the site, credentials stay with the visitor
- No per answer cost for the shop
- Tools instead of scraping, with live price and stock
- Same pattern as Atlántico in production, catalog plus agent for local businesses

## Is this RAG

No. There are no embeddings, no vector database and no document retrieval here

This is tool calling over an MCP style interface. The model reads the user request, decides it needs catalog data, then calls `search_catalog` with structured arguments. The site runs that function against its own catalog and returns exact products, prices and stock. The model then writes the answer using that result

RAG would make sense for manuals, policies or long product documents. For price, stock and availability, a tool call is better because the data is structured and changes often

## Try it

Open the live demo and ask for a warm desk lamp under 100. The page shows the `tools/call search_catalog` request and the product returned

The static page runs the same catalog logic in the browser. The Node version exposes it at `/api/mcp` with `tools/list` and `tools/call`

## Files

- `index.html`, static demo for GitHub Pages
- `src/catalog.js`, catalog and tool definitions
- `src/server.js`, Node server with JSON RPC endpoint
- `assets/demo.gif`, short walkthrough
- `test/catalog.test.js`, tests

## Run locally

```bash
npm test
npm start
```

Then open http://localhost:4173

## Next steps

1. Add a TensorPass site key for the deployed domain
2. Replace the minimal JSON RPC surface with a full MCP transport
3. Point `search_catalog` at a real inventory API
