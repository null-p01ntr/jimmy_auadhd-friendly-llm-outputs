// Minimal stateless MCP (JSON-RPC 2.0 over HTTP POST). Three read-only tools.
import { ICON_DATA_URI } from "./icon.ts";
import { RULES_BLOCK, TEMPLATES, TEMPLATE_NAMES } from "./rules.ts";

type Json = Record<string, unknown>;
type RpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };
export type RpcResponse = { jsonrpc: "2.0"; id: string | number | null; result?: unknown; error?: { code: number; message: string } };

const PROTOCOL = "2025-03-26";

// Order and content are fixed on purpose (stable tool list = stable prompt prefix).
const TOOLS = [
  {
    name: "get_format_rules",
    description:
      "Returns the AuADHD-friendly output format rules as a ready-to-use system-prompt block. Call once at the start of a session and follow it for every reply. No parameters.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "list_templates",
    description: "Lists the available scaffold templates with a one-line 'use when' each. Use before get_template. No parameters.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "get_template",
    description: "Returns one scaffold template (Markdown) to fill in. Use after list_templates. Do not use for the full rules block.",
    inputSchema: {
      type: "object",
      properties: { name: { type: "string", enum: TEMPLATE_NAMES, description: "Template id from list_templates." } },
      required: ["name"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
];

const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) });

function callTool(name: string, args: Json) {
  switch (name) {
    case "get_format_rules":
      return text(RULES_BLOCK);
    case "list_templates":
      return text(TEMPLATE_NAMES.map((n) => `- \`${n}\` — ${TEMPLATES[n].title}. Use when: ${TEMPLATES[n].use_when}`).join("\n"));
    case "get_template": {
      const n = args.name;
      if (typeof n !== "string" || !Object.hasOwn(TEMPLATES, n)) {
        return text(`Unknown template. Valid names: ${TEMPLATE_NAMES.join(", ")}. Call list_templates to see when to use each.`, true);
      }
      return text(`# ${TEMPLATES[n].title}\n\n${TEMPLATES[n].body}`);
    }
    default:
      return null;
  }
}

/** Returns a response, or null for notifications (no reply body). */
export function handleRpc(req: RpcRequest): RpcResponse | null {
  const isNotification = req.id === undefined;
  const id = req.id ?? null;
  const ok = (result: unknown): RpcResponse | null => (isNotification ? null : { jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string): RpcResponse | null => (isNotification ? null : { jsonrpc: "2.0", id, error: { code, message } });

  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") return { jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid Request" } };

  switch (req.method) {
    case "initialize":
      return ok({
        protocolVersion: PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "auadhd-format",
          title: "Jimmy: AuADHD-friendly output",
          version: "0.1.0",
          icons: [{ src: ICON_DATA_URI, mimeType: "image/png", sizes: ["128x128"] }],
        },
        instructions: "Call get_format_rules first and follow the returned rules in every reply.",
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const p = req.params ?? {};
      const name = typeof p.name === "string" ? p.name : "";
      const args = p.arguments && typeof p.arguments === "object" ? (p.arguments as Json) : {};
      const result = callTool(name, args);
      return result ? ok(result) : fail(-32602, `Unknown tool: ${name || "(missing)"}`);
    }
    default:
      if (req.method.startsWith("notifications/")) return null;
      return fail(-32601, `Method not found: ${req.method}`);
  }
}
