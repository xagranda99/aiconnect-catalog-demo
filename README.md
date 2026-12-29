# Catalog assistant — TensorPass AI Connect demo

Built by Xavier Granda Paz (GitHub: xagranda99) after being shortlisted for
the TensorPass AI Engineer role.

## Idea

A shop whose AI assistant runs on each visitor's own ChatGPT / Claude /
Gemini account via AI Wallet (TensorPass AI Connect), instead of the shop
paying per answer with its own provider key. The shop's only job is to
expose its data as tools; the visitor's model calls them.

This mirrors my production work on Atlántico (WhatsApp AI agents for local
businesses, Meta Tech Provider): catalog + agent, with the cost and the
credentials on the right side.

## What's here

- `src/catalog.js` — site-owned catalog plus MCP-style tool definitions
  (`search_catalog`, `get_product`) and a `callTool` dispatcher.
- `src/server.js` — zero-dependency Node server: static page plus a
  JSON-RPC `/api/mcp` endpoint (`tools/list`, `tools/call`).
- `public/index.html` — detects `window.aiwallet`, explains the connect
  flow, and lets anyone exercise the same tools the model would call.
- `test/catalog.test.js` — Node built-in test runner.

## Run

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
