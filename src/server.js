import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { tools, callTool } from "./catalog.js";

const port = process.env.PORT ?? 4173;

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);

  // Minimal JSON-RPC surface shaped like an MCP tools endpoint:
  // tools/list and tools/call. Swap in a full MCP transport for production.
  if (url.pathname === "/api/mcp" && req.method === "POST") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { id, method, params } = JSON.parse(body || "{}");
    try {
      const result =
        method === "tools/list"
          ? { tools }
          : method === "tools/call"
            ? { content: [{ type: "text", text: JSON.stringify(callTool(params.name, params.arguments)) }] }
            : (() => { throw new Error(`Unknown method: ${method}`); })();
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id, result }));
    } catch (err) {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id, error: { message: err.message } }));
    }
    return;
  }

  const file = url.pathname === "/" ? "public/index.html" : `public${url.pathname}`;
  try {
    const data = await readFile(new URL(`../${file}`, import.meta.url));
    res.writeHead(200, { "content-type": file.endsWith(".js") ? "text/javascript" : "text/html" });
    res.end(data);
  } catch {
    res.writeHead(404).end("Not found");
  }
});

server.listen(port, () => console.log(`http://localhost:${port}`));
