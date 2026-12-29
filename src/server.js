import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { tools, callTool } from "./catalog.js";
import { createRateLimiter, structuredLog } from "./guard.js";

const MAX_BODY_BYTES = 16384;

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(payload));
}

export function createAppServer({
  limiter = createRateLimiter({ limit: Number(process.env.RATE_LIMIT ?? 30), windowMs: 60000 }),
  log = structuredLog,
} = {}) {
  return createServer(async (req, res) => {
    const started = Date.now();
    const url = new URL(req.url, "http://localhost");

    if (url.pathname === "/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (url.pathname === "/api/mcp") {
      if (req.method !== "POST") {
        sendJson(res, 405, { error: "method not allowed" });
        return;
      }
      const client = req.socket.remoteAddress ?? "anonymous";
      const quota = limiter.check(client);
      if (!quota.allowed) {
        log("rate_limited", { level: "warn", client, limit: quota.limit, retryAfterMs: quota.retryAfterMs });
        sendJson(res, 429, { error: "rate limit exceeded", retryAfterMs: quota.retryAfterMs }, {
          "retry-after": String(Math.ceil(quota.retryAfterMs / 1000)),
          "x-ratelimit-limit": String(quota.limit),
          "x-ratelimit-remaining": "0",
        });
        return;
      }

      let body = "";
      let tooLarge = false;
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > MAX_BODY_BYTES) { tooLarge = true; break; }
      }
      if (tooLarge) {
        log("payload_too_large", { level: "warn", client, bytes: Buffer.byteLength(body) });
        sendJson(res, 413, { error: "payload too large" });
        return;
      }

      let id = null;
      try {
        const parsed = JSON.parse(body || "{}");
        id = parsed.id ?? null;
        const { method, params = {} } = parsed;
        let result;
        if (method === "tools/list") {
          result = { tools };
        } else if (method === "tools/call") {
          const value = callTool(params.name, params.arguments ?? {});
          result = { content: [{ type: "text", text: JSON.stringify(value) }] };
          log("tool_call", {
            client,
            tool: params.name,
            resultCount: Array.isArray(value) ? value.length : value ? 1 : 0,
            remaining: quota.remaining,
            ms: Date.now() - started,
          });
        } else {
          throw new Error(`Unknown method: ${method}`);
        }
        sendJson(res, 200, { jsonrpc: "2.0", id, result }, {
          "x-ratelimit-limit": String(quota.limit),
          "x-ratelimit-remaining": String(quota.remaining),
        });
      } catch (err) {
        log("tool_error", { level: "warn", client, error: err.message, ms: Date.now() - started });
        sendJson(res, 400, { jsonrpc: "2.0", id, error: { message: err.message } });
      }
      return;
    }

    const file = url.pathname === "/" ? "public/index.html" : `public${url.pathname}`;
    if (file.includes("..")) {
      res.writeHead(400).end("Bad request");
      return;
    }
    try {
      const data = await readFile(new URL(`../${file}`, import.meta.url));
      res.writeHead(200, { "content-type": file.endsWith(".js") ? "text/javascript" : "text/html" });
      res.end(data);
    } catch {
      res.writeHead(404).end("Not found");
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = process.env.PORT ?? 4173;
  createAppServer().listen(port, () => {
    structuredLog("server_started", { port: Number(port) });
    console.log(`http://localhost:${port}`);
  });
}
