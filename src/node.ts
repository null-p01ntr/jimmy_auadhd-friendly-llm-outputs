// Node entry: local or on a home server. TOKEN set = token mode, unset = open mode.
import { serve } from "@hono/node-server";
import { createApp } from "./core/app.ts";

const token = process.env.TOKEN?.trim() || undefined;
const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? "0.0.0.0";

if (token && token.length < 16) {
  console.error("TOKEN is too short (min 16 chars). Generate one: openssl rand -hex 24");
  process.exit(1);
}

const app = createApp({ token, rateLimitPerMin: Number(process.env.RATE_LIMIT ?? 60), log: (l) => console.log(l) });
serve({ fetch: app.fetch, port, hostname: host }, () => {
  console.log(`auadhd-format listening on http://${host}:${port} (auth: ${token ? "token" : "none"})`);
});
