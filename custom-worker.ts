/**
 * Brittix's Cloudflare entry point.
 *
 * OpenNext's own worker loads the whole Next.js server (about 5 MB) the first time each fresh
 * copy of the Worker gets a visit, so that loading time counts against that visit's CPU limit
 * (10 ms on the free plan) and visits failed with Error 1102. Importing the server here, at the
 * top, makes Cloudflare load it while starting the Worker instead (start-up has its own,
 * separate allowance), so each visit only does the work of its own page.
 */
// @ts-ignore: built by `opennextjs-cloudflare build`
import "./.open-next/server-functions/default/handler.mjs";
// @ts-ignore: built by `opennextjs-cloudflare build`
import worker from "./.open-next/worker.js";

export default {
  fetch: worker.fetch,
};

// @ts-ignore: built by `opennextjs-cloudflare build`
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
