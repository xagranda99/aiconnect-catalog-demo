# Catalog assistant, TensorPass AI Connect demo

Live demo: https://xagranda99.github.io/aiconnect-catalog-demo/

![Demo](assets/demo.gif)

Built by Xavier Granda Paz, GitHub xagranda99, after being shortlisted for the TensorPass AI Engineer role

## Idea

**The shop pays €0 per answer, your AI does the talking**

The assistant runs on each visitor account through AI Wallet and TensorPass AI Connect, the shop only exposes catalog tools with exact price and stock

## Why this is not just a prompt demo

Anyone can wire a chat box to a catalog in an afternoon, the hard part is trust when a model it does not control starts calling shop tools

This repo adds that layer in small steps

1. Evals first, 16 cases pin tool choice, arguments, exact price and exact stock
2. Fallback without AI Wallet, direct catalog search instead of a dead chat box
3. Abuse controls, rate limit plus payload cap plus strict argument checks
4. Structured logs, JSON events with tool, result count and timing
5. Exact tests, boundary price, stock values and rejected bad input

## Is this RAG

No embeddings, no vector database and no document retrieval here

This is tool calling over an MCP style interface, the model decides it needs catalog data and calls `search_catalog` with structured arguments, the site returns exact products, prices and stock, then the model writes the answer from that result

RAG fits manuals and policies, price and stock fit tools because the data is structured and changes often

## Evals

Run `npm run eval`

| Case | Expected |
| --- | --- |
| warm desk lamp under 100 | lamp-01, €79, stock 14 |
| lamp under 79 | lamp-01, cap is inclusive |
| lamp under 78 | no match |
| standing desk under 400 | no match, desk is €499 |
| show desk-01 | desk-01, €499, stock 8 |
| unknown tool or bad input | rejected |

Current result is 16/16 evals and 11/11 tests

The evals already caught a real bug during development, a standing desk search also matched the lamp through its desk tag, search now requires every keyword to match

## Fallback

With AI Wallet, the visitor model plans the tool call

Without AI Wallet, a small deterministic planner maps the request to the same tools and the page labels the answer as fallback search

Same contract either way, so evals cover both paths

## Abuse controls and logs

- `POST /api/mcp` allows 30 calls per minute per client by default, then returns 429 with retry timing
- Bodies over 16 KB return 413
- Query length, price range and product id shape are validated before any tool runs
- Logs are one JSON object per line with event, tool, result count, remaining quota and milliseconds
- Raw query text, API keys and authorization values are dropped from logs

## Try it

Open the live demo and ask for warm desk lamp under 100, the page shows the tool call, the exact result and the structured event

Try standing desk under 400 to see an honest no match instead of a cheaper invented desk

## Files

- `index.html` and `public/index.html`, static demo for GitHub Pages
- `src/catalog.js`, catalog, validation and tool definitions
- `src/agent.js`, deterministic planner and no wallet fallback
- `src/evals.js`, tool calling eval suite
- `src/guard.js`, rate limiter and structured logs
- `src/server.js`, Node server with JSON RPC endpoint and abuse controls
- `test/catalog.test.js`, exact price, stock, fallback, eval, limiter and server tests
- `assets/demo.gif`, short walkthrough

## Run locally

```bash
npm test
npm run eval
npm start
```

Then open http://localhost:4173

## Next steps

1. Add a TensorPass site key for the deployed domain
2. Replace the minimal JSON RPC surface with a full MCP transport
3. Point `search_catalog` at a real inventory API
4. Run the same eval cases against live models and track tool choice drift
