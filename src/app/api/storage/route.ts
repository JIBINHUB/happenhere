import { supabase } from "@/lib/supabase";
import { imagesBucket } from "@/lib/r2";

/** Leaf Storage usage for the owner dashboard (owner PIN only). Database figures come straight from Supabase. */
export async function GET(req: Request) {
  const pin = req.headers.get("x-owner-pin");
  const { data } = await supabase.rpc("admin_login", { p_pin: pin });
  if (!(data && typeof data === "object" && "ok" in data)) return Response.json({ error: "Not allowed" }, { status: 401 });
  const bucket = await imagesBucket();
  if (!bucket) return Response.json({ r2: null });
  // Totals for each kind of file, like a photo service: full photos, their small copies, posters, uploads, backups
  const kind = (key: string) =>
    key.startsWith("site/photos/sm/") ? "smallPhotos"
    : key.startsWith("site/people/sm/") ? "smallPeople"
    : key.startsWith("site/photos/") ? "photos"
    : key.startsWith("site/people/") ? "people"
    : key.startsWith("site/artists/") ? "artists"
    : key.startsWith("site/events/") ? "posters"
    : key.startsWith("events/") ? "uploads"
    : key.startsWith("avatars/") ? "avatars"
    : key.startsWith("backups/") ? "backups"
    : "other";
  const parts: Record<string, { bytes: number; files: number }> = {};
  const biggest: { key: string; bytes: number }[] = [];
  // Event pictures (posters and uploads) listed by name, so the dashboard can add them up per event
  const eventFiles: { key: string; bytes: number }[] = [];
  let latest = 0;
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ cursor, limit: 1000 });
    page.objects.forEach((o) => {
      const p = (parts[kind(o.key)] ??= { bytes: 0, files: 0 });
      p.bytes += o.size;
      p.files++;
      biggest.push({ key: o.key, bytes: o.size });
      if (!o.key.startsWith("backups/")) eventFiles.push({ key: o.key, bytes: o.size });
      if (o.uploaded) latest = Math.max(latest, new Date(o.uploaded).getTime());
    });
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  biggest.sort((a, b) => b.bytes - a.bytes);
  return Response.json(
    { r2: parts, biggest: biggest.slice(0, 5), latest: latest ? new Date(latest).toISOString() : null, files: eventFiles },
    { headers: { "cache-control": "no-store" } },
  );
}
