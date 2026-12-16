import { getCloudflareContext } from "@opennextjs/cloudflare";
import { DbEvent, mergeEvents } from "@/lib/data";
import { ownFiles } from "@/lib/event-files";
import { imagesBucket } from "@/lib/r2";
import { supabase } from "@/lib/supabase";

/**
 * Owner dashboard: delete an event completely. The database removes the event with its bookings, seats,
 * scans, organiser access and history; then the event's own pictures are deleted from storage, and its
 * page is dropped from Cloudflare's kept pages. Owner PIN only.
 */
export async function POST(req: Request) {
  const pin = req.headers.get("x-owner-pin") ?? "";
  const { slug, confirm } = (await req.json().catch(() => ({}))) as { slug?: string; confirm?: string };
  if (!slug || confirm !== slug) return Response.json({ error: "Confirm by typing DELETE" }, { status: 400 });

  // Work out the event's own files first, while it still exists (this also checks the PIN)
  const ov = await supabase.rpc("admin_overview", { p_pin: pin });
  const o = ov.data as { error?: string; events?: DbEvent[]; removed?: string[] } | null;
  if (!o || o.error || !o.events) return Response.json({ error: "Not allowed" }, { status: 401 });
  const all = mergeEvents([...o.events, ...(o.removed ?? []).map((s) => ({ slug: s, removed: true }) as DbEvent)]);
  const target = all.find((e) => e.slug === slug);
  const files = target ? ownFiles(target, all.filter((e) => e.slug !== slug)) : { keys: [], folders: [] };

  const r = await supabase.rpc("admin_purge_event", { p_pin: pin, p_slug: slug, p_confirm: confirm });
  const d = r.data as { ok?: boolean; error?: string; message?: string; bookings?: number; seats?: number; scans?: number; history?: number } | null;
  if (r.error || !d?.ok) return Response.json({ error: d?.message ?? d?.error ?? "Couldn't delete the event" }, { status: 400 });

  // Storage: the event's uploads and its own poster folder
  let removedFiles = 0, storageError = "";
  const bucket = await imagesBucket();
  if (!bucket) storageError = "Storage isn't reachable here, so the pictures were left";
  else {
    try {
      const keys = new Set(files.keys);
      for (const prefix of files.folders) {
        let cursor: string | undefined;
        do {
          const page = await bucket.list({ prefix, cursor, limit: 1000 });
          page.objects.forEach((x) => keys.add(x.key));
          cursor = page.truncated ? page.cursor : undefined;
        } while (cursor);
      }
      for (const k of keys) { await bucket.delete(k); removedFiles++; }
    } catch { storageError = "Some pictures couldn't be deleted; try again"; }
  }

  // Cloudflare's kept copies of the event's pages (this version of the site)
  try {
    const { env } = await getCloudflareContext({ async: true });
    const v = (env as unknown as { CF_VERSION_METADATA?: { id: string } }).CF_VERSION_METADATA?.id;
    const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    if (v && cache) {
      const origin = new URL(req.url).origin;
      await Promise.all(["", "/seats"].flatMap((p) => [origin, "https://brittix.com", "https://www.brittix.com"].map((h) =>
        cache.delete(new Request(`${h}/events/${slug}${p}?__v=${v}`)))));
    }
  } catch { /* not on Cloudflare (local preview) */ }

  return Response.json({ ok: true, bookings: d.bookings ?? 0, seats: d.seats ?? 0, scans: d.scans ?? 0, history: d.history ?? 0, files: removedFiles, storageError });
}
