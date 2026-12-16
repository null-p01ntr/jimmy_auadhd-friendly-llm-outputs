// Runtime-agnostic Hono app. Used by Node (src/node.ts) and Workers (src/worker.ts).
import { Hono, type Context } from "hono";
import { handleRpc } from "./mcp.ts";
import { RULES_BLOCK, TEMPLATES, TEMPLATE_NAMES } from "./rules.ts";

export type AppOptions = {
  /** If set, every route except /health needs it: `/t/<token>/...` or `Authorization: Bearer <token>`. */
  token?: string;
  /** Requests per minute per client IP (best effort, in memory). 0 disables. Default 60. */
  rateLimitPerMin?: number;
  /** Metadata-only log sink. Receives paths with the token already redacted. */
  log?: (line: string) => void;
};

const enc = new TextEncoder();

async function sha256(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

/** Constant-time compare: hash both sides so lengths match, then XOR all bytes. */
async function tokenMatches(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const PATH_TOKEN = /^\/t\/([^/]+)(\/.*)?$/;
const MCP_TOKEN = /^\/mcp\/([^/]+)$/; // alias: /mcp/<token>
export const redactPath = (p: string) => p.replace(/^\/t\/[^/]+/, "/t/***").replace(/^\/mcp\/[^/]+$/, "/mcp/***");

export function createApp(opts: AppOptions = {}) {
  const { token, log } = opts;
  const limit = opts.rateLimitPerMin ?? 60;
  const hits = new Map<string, { n: number; reset: number }>();

  const root = new Hono();

  // Metadata-only logging. Never the token, never bodies.
  root.use("*", async (c, next) => {
    const t0 = Date.now();
    await next();
    log?.(`${c.req.method} ${redactPath(new URL(c.req.url).pathname)} ${c.res.status} ${Date.now() - t0}ms`);
  });

  // Auth (only when a token is configured). /health stays open for probes.
  root.use("*", async (c, next) => {
    const path = new URL(c.req.url).pathname;
    if (!token || path === "/health") return next();
    const m = path.match(PATH_TOKEN) ?? path.match(MCP_TOKEN);
    const bearer = c.req.header("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    const given = m?.[1] ?? bearer ?? "";
    if (!given || !(await tokenMatches(decodeURIComponent(given), token))) {
      return c.json({ error: "unauthorized", hint: "Use /t/<token>/... or an Authorization: Bearer header." }, 401);
    }
    return next();
  });

  // Rate limit (best effort per process/isolate).
  root.use("*", async (c, next) => {
    if (limit <= 0) return next();
    const ip = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const now = Date.now();
    if (hits.size > 1000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    const h = hits.get(ip);
    if (!h || h.reset < now) hits.set(ip, { n: 1, reset: now + 60_000 });
    else if (++h.n > limit) return c.json({ error: "rate_limited" }, 429, { "retry-after": "60" });
    return next();
  });

  const api = new Hono();
  api.get("/health", (c) => c.json({ ok: true }));
  api.get("/", (c) =>
    c.json({
      name: "auadhd-format",
      auth: token ? "token" : "none",
      endpoints: { rules: "/rules", templates: "/templates", template: "/templates/:name", mcp: "POST /mcp" },
    }),
  );
  api.get("/rules", (c) => c.text(RULES_BLOCK, 200, { "content-type": "text/markdown; charset=utf-8" }));
  api.get("/templates", (c) => c.json(TEMPLATE_NAMES.map((n) => ({ name: n, title: TEMPLATES[n].title, use_when: TEMPLATES[n].use_when }))));
  api.get("/templates/:name", (c) => {
    const n = c.req.param("name");
    if (!Object.hasOwn(TEMPLATES, n)) return c.json({ error: "unknown_template", valid: TEMPLATE_NAMES }, 404);
    return c.text(TEMPLATES[n].body, 200, { "content-type": "text/markdown; charset=utf-8" });
  });
  api.get("/mcp", (c) => c.json({ error: "use POST with a JSON-RPC body" }, 405, { allow: "POST" }));
  const mcpHandler = async (c: Context) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
    }
    if (Array.isArray(body)) {
      if (body.length === 0 || body.length > 20) return c.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid batch" } }, 400);
      const out = body.map((r) => handleRpc(r ?? {})).filter((r) => r !== null);
      return out.length ? c.json(out) : c.body(null, 202);
    }
    const res = handleRpc((body ?? {}) as Parameters<typeof handleRpc>[0]);
    return res ? c.json(res) : c.body(null, 202);
  };
  api.post("/mcp", mcpHandler);

  root.post("/mcp/:token", mcpHandler); // alias, token checked by the auth middleware
  root.get("/mcp/:token", (c) => c.json({ error: "use POST with a JSON-RPC body" }, 405, { allow: "POST" }));
  root.route("/", api);
  root.route("/t/:token", api);
  root.notFound((c) => c.json({ error: "not_found" }, 404));
  return root;
}
