import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp, redactPath } from "../src/core/app.ts";
import { RULES_BLOCK, TEMPLATE_NAMES } from "../src/core/rules.ts";

const TOKEN = "t".repeat(32);
const open = createApp({ rateLimitPerMin: 0 });
const locked = createApp({ token: TOKEN, rateLimitPerMin: 0 });
const rpc = (app: ReturnType<typeof createApp>, body: unknown, path = "/mcp", headers: Record<string, string> = {}) =>
  app.request(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

// --- open mode ---
test("open: /rules serves the block", async () => {
  const r = await open.request("/rules");
  assert.equal(r.status, 200);
  assert.equal(await r.text(), RULES_BLOCK);
});
test("open: /templates/:name returns each template, unknown is 404", async () => {
  for (const n of TEMPLATE_NAMES) assert.equal((await open.request(`/templates/${n}`)).status, 200);
  assert.equal((await open.request("/templates/nope")).status, 404);
  assert.equal((await open.request("/templates/__proto__")).status, 404);
});
test("open: mcp initialize + tools/list has exactly 3 fixed tools", async () => {
  const init = await (await rpc(open, { jsonrpc: "2.0", id: 1, method: "initialize" })).json();
  assert.equal(init.result.serverInfo.name, "auadhd-format");
  const list = await (await rpc(open, { jsonrpc: "2.0", id: 2, method: "tools/list" })).json();
  assert.deepEqual(list.result.tools.map((t: { name: string }) => t.name), ["get_format_rules", "list_templates", "get_template"]);
});
test("open: mcp tools/call get_format_rules returns the block", async () => {
  const j = await (await rpc(open, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_format_rules" } })).json();
  assert.equal(j.result.content[0].text, RULES_BLOCK);
});
test("open: mcp bad template gives a structured error, not empty", async () => {
  const j = await (await rpc(open, { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_template", arguments: { name: "x" } } })).json();
  assert.equal(j.result.isError, true);
  assert.match(j.result.content[0].text, /Valid names/);
});
test("open: notification gets 202, bad JSON gets 400, unknown method gets -32601", async () => {
  assert.equal((await rpc(open, { jsonrpc: "2.0", method: "notifications/initialized" })).status, 202);
  const bad = await open.request("/mcp", { method: "POST", body: "{nope" });
  assert.equal(bad.status, 400);
  const j = await (await rpc(open, { jsonrpc: "2.0", id: 5, method: "wat" })).json();
  assert.equal(j.error.code, -32601);
});

test("open: initialize carries the brand icon as a PNG data URI", async () => {
  const init = await (await rpc(open, { jsonrpc: "2.0", id: 1, method: "initialize" })).json();
  const icon = init.result.serverInfo.icons[0];
  assert.match(icon.src, /^data:image\/png;base64,[A-Za-z0-9+/=]+$/);
  assert.equal(icon.mimeType, "image/png");
  assert.ok(icon.src.length < 8000); // keeps initialize small
});

// --- token mode ---
test("token: no token is 401, /health stays open", async () => {
  assert.equal((await locked.request("/rules")).status, 401);
  assert.equal((await rpc(locked, { jsonrpc: "2.0", id: 1, method: "ping" })).status, 401);
  assert.equal((await locked.request("/health")).status, 200);
});
test("token: wrong token is 401 (path and header)", async () => {
  assert.equal((await locked.request("/t/wrong/rules")).status, 401);
  assert.equal((await locked.request("/rules", { headers: { authorization: "Bearer wrong" } })).status, 401);
});
test("token: correct path token and bearer header both work", async () => {
  assert.equal((await locked.request(`/t/${TOKEN}/rules`)).status, 200);
  assert.equal((await locked.request("/rules", { headers: { authorization: `Bearer ${TOKEN}` } })).status, 200);
  const j = await (await rpc(locked, { jsonrpc: "2.0", id: 1, method: "ping" }, `/t/${TOKEN}/mcp`)).json();
  assert.deepEqual(j.result, {});
});

test("alias: /mcp/<token> works, wrong token is 401, bare /mcp needs auth", async () => {
  const ok = await (await rpc(locked, { jsonrpc: "2.0", id: 1, method: "ping" }, `/mcp/${TOKEN}`)).json();
  assert.deepEqual(ok.result, {});
  assert.equal((await rpc(locked, { jsonrpc: "2.0", id: 1, method: "ping" }, "/mcp/wrong")).status, 401);
  assert.equal((await rpc(locked, { jsonrpc: "2.0", id: 1, method: "ping" }, "/mcp")).status, 401);
  assert.equal(redactPath(`/mcp/${TOKEN}`), "/mcp/***");
  assert.match(`/mcp/${TOKEN}`, /^\/mcp\/[A-Za-z0-9_-]+$/); // the tunnel path regex
});

// --- guardrails ---
test("log: token is redacted", async () => {
  assert.equal(redactPath(`/t/${TOKEN}/mcp`), "/t/***/mcp");
  const lines: string[] = [];
  const app = createApp({ token: TOKEN, rateLimitPerMin: 0, log: (l) => lines.push(l) });
  await app.request(`/t/${TOKEN}/rules`);
  assert.ok(lines.length > 0);
  assert.ok(lines.every((l) => !l.includes(TOKEN)));
});
test("rate limit: 429 after the cap", async () => {
  const app = createApp({ rateLimitPerMin: 3 });
  const codes: number[] = [];
  for (let i = 0; i < 5; i++) codes.push((await app.request("/health", { headers: { "x-forwarded-for": "1.2.3.4" } })).status);
  assert.deepEqual(codes, [200, 200, 200, 429, 429]);
});
