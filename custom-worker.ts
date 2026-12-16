/**
 * Brittix's Cloudflare entry point.
 *
 * On Cloudflare's free plan each visit may use only 10 ms of computer time, and building a page with
 * Next.js can take longer than that (especially in a freshly started copy of the site). No page here is
 * built differently per visitor (personal parts are filled in by the browser), so finished pages are kept
 * in Cloudflare's edge cache and handed out straight from there, which costs almost nothing.
 * A kept page older than FRESH_SECONDS is still handed out at once, and a new copy is built in the
 * background after the visitor already has their page, so a slow build never shows anyone an error.
 * Every deploy starts with an empty set of kept pages (the version id is part of the cache key).
 */
// @ts-ignore: built by `opennextjs-cloudflare build`
import worker from "./.open-next/worker.js";

const FRESH_SECONDS = 60;
const KEEP_SECONDS = 7 * 24 * 3600;
const STAMP = "x-bx-built-at";

type Env = { CF_VERSION_METADATA?: { id: string } } & Record<string, unknown>;
type Ctx = { waitUntil(p: Promise<unknown>): void };

/** Pages and page data (client-side navigation) that look the same for everyone. */
function cacheable(req: Request, url: URL) {
  if (req.method !== "GET" || req.headers.has("authorization")) return false;
  const p = url.pathname;
  if (p.startsWith("/_next/") || p.startsWith("/img/") || p.startsWith("/api/") || p.startsWith("/cdn-cgi/")) return false;
  if (/\.[a-z0-9]{2,5}$/i.test(p) && !/\.(xml|txt)$/.test(p)) return false; // files: Cloudflare serves those directly
  // page data for client-side navigation is only safe to share when its URL carries its own hash
  if (req.headers.get("rsc") === "1" && !url.searchParams.has("_rsc")) return false;
  return true;
}

const build = async (req: Request, env: Env, ctx: Ctx) => (await worker.fetch(req, env, ctx)) as Response;

// Next.js marks pages "no-store" by default, but no page here holds anything personal, so only
// errors, redirects and responses that set a cookie are left out.
const keepable = (res: Response) => res.status === 200 && !res.headers.has("set-cookie");

async function store(cache: Cache, key: Request, res: Response) {
  const copy = new Response(res.body, res);
  copy.headers.set("cache-control", `public, max-age=${KEEP_SECONDS}`);
  copy.headers.set(STAMP, String(Date.now()));
  await cache.put(key, copy);
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    if (!cacheable(req, url)) return build(req, env, ctx);

    const cache = (caches as unknown as { default: Cache }).default;
    const keyUrl = new URL(url);
    keyUrl.searchParams.set("__v", env.CF_VERSION_METADATA?.id ?? "dev");
    if (req.headers.get("rsc") === "1") keyUrl.searchParams.set("__rsc", "1");
    const key = new Request(keyUrl.toString(), { method: "GET" });

    const hit = await cache.match(key);
    if (hit) {
      const age = (Date.now() - Number(hit.headers.get(STAMP) ?? 0)) / 1000;
      if (age > FRESH_SECONDS) {
        // refresh in the background; the visitor already has the kept page
        // a page that is gone now (a deleted event) is dropped, so the old copy isn't handed out again
        ctx.waitUntil(build(req.clone(), env, ctx).then((r) => (keepable(r) ? store(cache, key, r) : r.status === 404 || r.status === 410 ? cache.delete(key).then(() => undefined) : undefined)).catch(() => undefined));
      }
      const out = new Response(hit.body, hit);
      out.headers.set("cache-control", "public, max-age=0, must-revalidate");
      out.headers.delete(STAMP);
      return out;
    }

    const res = await build(req, env, ctx);
    if (!keepable(res) || !res.body) return res;
    const [a, b] = res.body.tee();
    ctx.waitUntil(store(cache, key, new Response(b, res)));
    return new Response(a, res);
  },
};

// @ts-ignore: built by `opennextjs-cloudflare build`
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
