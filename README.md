<p align="center">
  <img src="assets/brand/jimmy-hair.png" alt="Jimmy" width="140">
</p>

# Jimmy - AuADHD Friendly Output Formatter

Psst... buddy, yes back to me

Make coding agents answer in **short, scannable, visual blocks** instead of walls of prose.
Serves a ready-made rules block and 4 scaffold templates over **MCP** and plain **HTTP**.

```mermaid
flowchart LR
  Agent -->|MCP or GET /rules| Server
  Server --> Rules[Rules block + templates]
  Rules --> Agent
```

---

## Pick a mode

| Mode | Auth | Where | Command |
| :--- | :--- | :--- | :--- |
| Local, open | none | your machine | `npm start` |
| Local / home server, token | token | your server | `TOKEN=... npm start` or Docker |
| Cloudflare Workers | none (public, read-only) | Cloudflare | `npm run worker:deploy` |

---

## Quick start (local)

1. `npm install`
2. `npm start` (open mode, `http://localhost:8787`)
3. Check: `curl localhost:8787/rules`

## Token mode (home server)

1. `openssl rand -hex 24` and put it in `.env` as `TOKEN=...` (see `.env.example`).
2. `docker compose up -d --build`
3. Check: `curl http://127.0.0.1:8787/t/<TOKEN>/rules` returns the rules; without the token you get `401`.

Two ways to send the token:

* **URL:** `/mcp/<TOKEN>` or `/t/<TOKEN>/mcp` (for clients that only take a URL). The first shape also fits a tunnel path rule like `^/mcp/[A-Za-z0-9_-]+$`.
* **Header:** `Authorization: Bearer <TOKEN>` (preferred; headers don't land in URL logs).

> Path tokens can leak via proxy logs and browser history. Use a long random token and rotate it (about every 90 days). This server never logs the token.

## Cloudflare Workers (token-free)

1. `npx wrangler login`
2. `npm run worker:deploy`
3. Your URL: `https://jimmy-auadhd-formatter.<you>.workers.dev`

The Worker is public and read-only: it only serves static text. Add a Cloudflare rate-limiting rule in the dashboard for real abuse protection; the built-in limiter is per isolate and best effort.

## Connect an agent

* **MCP URL:** `https://<host>/mcp` (token mode: `https://<host>/t/<TOKEN>/mcp`)
* **No MCP?** Paste the output of `GET /rules` into your agent's system prompt or `CLAUDE.md`.

## Endpoints

| Route | Returns |
| :--- | :--- |
| `GET /rules` | The rules block (Markdown) |
| `GET /templates` | Template list (JSON) |
| `GET /templates/:name` | One template (Markdown) |
| `POST /mcp` | MCP (JSON-RPC): `get_format_rules`, `list_templates`, `get_template` |
| `GET /health` | `{"ok":true}` (always open) |

Templates: `delta_spec`, `step_gate`, `state_table`, `debug_report`.

## Brand

The server advertises an icon in its MCP `serverInfo` (embedded PNG, `assets/brand/`). Clients that support MCP icons show it next to the server name.

## Develop

| Task | Command |
| :--- | :--- |
| Test | `npm test` |
| Typecheck | `npm run typecheck` |

Node 22.18+ runs the TypeScript directly, so there is no build step. Decisions live in `docs/decisions/`.

## License

Code: [Apache-2.0](LICENSE). Copyright 2026 Doğaç Seyhan (see [NOTICE](NOTICE)).

The logos in `assets/brand/` are **not** covered by this license and belong to their respective owners.

---

<p align="center">
  <img src="assets/brand/neutron.png" alt="Neutron" width="64">
</p>
