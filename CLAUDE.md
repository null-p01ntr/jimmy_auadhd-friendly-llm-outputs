# auadhd-format

Serves an AuADHD-friendly output-format rules block and 4 scaffold templates to coding agents over MCP and HTTP. One Hono app runs on Node (token optional) and Cloudflare Workers (token-free).

## Commands
| Task | Command |
|---|---|
| Install | `npm install` |
| Test | `npm test` |
| Typecheck | `npm run typecheck` |
| Run (open) | `npm start` |
| Run (token) | `TOKEN=<16+ chars> npm start` |
| Docker | `docker compose up -d --build` |
| Worker (local) | `npx wrangler dev` |
| Worker deploy | `npm run worker:deploy` (needs `wrangler login`, unverified) |

## Architecture
- `src/core/rules.ts` is the product text. `src/core/mcp.ts` is the stateless JSON-RPC handler. `src/core/app.ts` is the Hono app (auth, rate limit, routes).
- `src/node.ts` and `src/worker.ts` are thin entry points. No build step: Node runs the `.ts` directly.
- Brand icon: `assets/brand/jimmy-hair.png` (header + MCP icon; `jimmy-hair-source.jpg` is the original), `neutron.png` (README footer). `jimmy-hair-128.png` is embedded as a data URI in `src/core/icon.ts` (a data URI passes the tunnel path rule; a separate icon URL would not).
- Decisions: `docs/decisions/`.

## Rules
- Keep core runtime-agnostic: Web APIs only (`crypto.subtle`, `Request`), no `node:` imports in `src/core/`.
- Imports use the `.ts` extension. No enums or other non-erasable TypeScript.
- The MCP tool list and its order never change at runtime.
- Changing the rules text means updating the golden tests in the same commit.

## Don't
- Don't log tokens, bodies or full prompts.
- Don't add a model call without superseding `docs/decisions/0001-run-mode.md`.
- Don't deploy, push or open ports without asking. 42 runs on an SD card: use `ionice -c3 nice -n10` for install and image builds.

## References
- @docs/decisions/0005-token-modes.md
- @docs/decisions/0008-test-plan.md
