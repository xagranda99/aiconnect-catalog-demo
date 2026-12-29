# Catalog assistant — TensorPass AI Connect demo

**▶ Live demo: https://xagranda99.github.io/aiconnect-catalog-demo/**

![Demo](assets/demo.gif)

🎬 Video: [assets/demo.mp4](assets/demo.mp4)

Built by Xavier Granda Paz (GitHub: xagranda99) after being shortlisted for
the TensorPass AI Engineer role.

## The pitch in one line

**The shop pays €0 per answer. Your AI does the talking.**

A shop whose AI assistant runs on each visitor's own ChatGPT / Claude /
Gemini account via AI Wallet (TensorPass AI Connect), instead of the shop
paying per answer with its own provider key. The shop's only job is to
expose its data as tools; the visitor's model calls them.

- 🔑 **No key on the site** — credentials stay with the visitor.
- 💸 **No per-answer cost** — inference runs on the visitor's account.
- 🛠️ **Tools, not scraping** — `search_catalog` / `get_product` return
  live price and stock.
- 🏪 **Mirrors production** — same pattern as Atlántico (WhatsApp AI
  agents for local businesses, Meta Tech Provider): catalog + agent,
  with cost and credentials on the right side.

## Try it

Open the [live demo](https://xagranda99.github.io/aiconnect-catalog-demo/)
and ask “warm desk lamp under 100”. You will see the exact
`tools/call search_catalog` the visitor's model would make, and the
product it returns. The static page runs the same catalog logic as the
Node endpoint below; with AI Wallet installed, your own model makes
these calls for real.

## What's here

- `index.html` — polished static demo for GitHub Pages (chat UI, tool-call
  trace, product cards).
- `src/catalog.js` — site-owned catalog plus MCP-style tool definitions
  (`search_catalog`, `get_product`) and a `callTool` dispatcher.
- `src/server.js` — zero-dependency Node server: static page plus a
  JSON-RPC `/api/mcp` endpoint (`tools/list`, `tools/call`).
- `assets/demo.gif` / `assets/demo.mp4` — 10-second walkthrough.
- `test/catalog.test.js` — Node built-in test runner.

## Run locally

```bash
npm test
npm start   # http://localhost:4173
```

## Next steps to production

1. Create a TensorPass site key for the deployed domain and pass it to the
   AI Connect client, so visitors without AI Wallet get free answers /
   sign-in and the site can be listed for discovery.
2. Replace the minimal JSON-RPC surface with a full MCP transport.
3. Point `search_catalog` at a real inventory API and add a
   `check_availability` tool with per-visitor approval for actions that
   must run once (e.g. reserving stock).
