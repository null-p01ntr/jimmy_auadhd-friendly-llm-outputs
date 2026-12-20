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

## Use it with Claude (hosted, ready to use)

Public, token-free, read-only. Nothing to install.

| What | URL |
| :--- | :--- |
| **MCP** | `https://jimmy-auadhd-formatter.dogac-seyhan.workers.dev/mcp` |
| Rules (copy and paste) | `https://jimmy-auadhd-formatter.dogac-seyhan.workers.dev/rules` |

**1. Add the connector**

| Where | Steps |
| :--- | :--- |
| claude.ai / desktop | Settings, **Connectors**, **Add custom connector**. Name it `Jimmy`, paste the MCP URL. No auth. |
| Claude Code | `claude mcp add --transport http jimmy https://jimmy-auadhd-formatter.dogac-seyhan.workers.dev/mcp` (add `--scope user` for every project) |

**2. Add it to your Claude instructions**

A connector only makes the tools available; the model may not call them. Paste this into Settings, **Profile** (personal preferences), a Project's instructions, or `CLAUDE.md`:

```markdown
At the start of every session, call the Jimmy connector tool get_format_rules and follow it for every reply.

## Output Format Rules (AuADHD-friendly)
- Never write paragraphs longer than 2 sentences.
- Prefer bullet lists, compact tables, and Mermaid diagrams over prose.
- Put file paths and symbols in **bold code**.
- Separate distinct sections with `---`.
- Do not dump full unchanged files; use short diffs.
- End implementation turns with one concrete hands-on check.
- Offer at most 2-3 choices, with a default.
- Define any jargon in one plain sentence plus an example.
- Multi-step builds: one step at a time, then wait for "next".
```

**3. Test it:** start a new chat and ask "Design a small login feature." You should get a goal, a diagram, a list of changes and one next step, with no long paragraphs.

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

* **URL:** `/mcp/<TOKEN>` or `/t/<TOKEN>/mcp` (for clients that only take a URL).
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

## Token cost (measured)

Jimmy is built for **scannability, not token savings**. Measured honestly, it costs more tokens on most tasks.

Setup: `claude-sonnet-5-5`, 12 prompts x 3 runs, same bare setup for both arms (no tools, no `CLAUDE.md`); only the system prompt differs. Full table and method: [`bench/results.md`](bench/results.md). Re-run with `node bench/run.ts`.

| Metric (average per reply) | Plain | Jimmy | Change |
| :--- | ---: | ---: | ---: |
| Input tokens (rules block adds about 490) | 1194 | 1682 | +41% |
| Output tokens | 1541 | 1702 | +10% |
| Input + output | 2735 | 3385 | +24% |
| Longest paragraph (sentences) | 2.1 | 1.0 | -50% |
| Bullets, table rows and diagrams | 14.7 | 24.3 | +65% |

What this means:

* **Median output change is about +48%.** Explanations, reviews and yes/no decisions grow the most, because tables and diagrams cost tokens.
* **Multi-step builds shrink by 41-61%.** The step-gate rule gives one step, then stops.
* **The rules block is a fixed cost** of about 490 input tokens per session, and it can be prompt-cached.
* **The rules hold.** Jimmy replies never had a paragraph longer than 2 sentences; plain replies reached 3.
* Small sample (3 runs per prompt), so treat single rows as noisy.

---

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
