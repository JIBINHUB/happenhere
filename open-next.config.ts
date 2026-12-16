import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * Pages built ahead of time (home, discover, dashboards, checkout, tickets…) are served straight from
 * the files made during the build, without starting Next.js, so they never hit the free plan's 10 ms
 * CPU limit. Those pages load live data in the browser, so the ready-made files never go stale.
 * Pages that read the database on the server (events, towns, performers…) are still built per visit.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
