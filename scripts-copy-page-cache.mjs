// Puts the pages made during the build where Cloudflare can hand them out directly
// (see open-next.config.ts). Runs before every `wrangler deploy` / `wrangler dev` (wrangler.jsonc "build").
import fs from "node:fs";
const from = ".open-next/cache", to = ".open-next/assets/cdn-cgi/_next_cache";
if (fs.existsSync(from)) {
  fs.cpSync(from, to, { recursive: true });
  console.log(`Ready-made pages copied to ${to}`);
} else console.log("No ready-made pages to copy");
