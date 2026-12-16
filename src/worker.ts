// Cloudflare Workers entry: token-free, read-only, public by design.
import { createApp } from "./core/app.ts";

const app = createApp({ rateLimitPerMin: 60 });
export default { fetch: app.fetch };
