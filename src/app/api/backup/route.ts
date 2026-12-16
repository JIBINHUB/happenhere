import { supabase } from "@/lib/supabase";
import { imagesBucket } from "@/lib/r2";

/**
 * Backups of all Brittix data in Leaf Storage (owner PIN only).
 * POST makes a new backup; GET lists them, or downloads one with ?key=backups/<file>.json.
 */
async function ownerOnly(req: Request) {
  const { data } = await supabase.rpc("admin_login", { p_pin: req.headers.get("x-owner-pin") });
  return !!(data && typeof data === "object" && "ok" in data);
}

export async function POST(req: Request) {
  const pin = req.headers.get("x-owner-pin");
  const { data } = await supabase.rpc("admin_backup", { p_pin: pin });
  if (!data || typeof data !== "object" || "error" in data) return Response.json({ error: "Not allowed" }, { status: 401 });
  const bucket = await imagesBucket();
  if (!bucket) return Response.json({ error: "Brittix storage isn't available here" }, { status: 503 });
  const key = `backups/brittix-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.json`;
  const body = new TextEncoder().encode(JSON.stringify(data, null, 1));
  await bucket.put(key, body.buffer as ArrayBuffer, { httpMetadata: { contentType: "application/json" } });
  return Response.json({ key, bytes: body.byteLength });
}

export async function GET(req: Request) {
  if (!(await ownerOnly(req))) return Response.json({ error: "Not allowed" }, { status: 401 });
  const bucket = await imagesBucket();
  if (!bucket) return Response.json({ backups: [] });
  const key = new URL(req.url).searchParams.get("key");
  if (key) {
    if (!/^backups\/brittix-[0-9T-]+\.json$/.test(key)) return new Response("Not found", { status: 404 });
    const obj = await bucket.get(key);
    if (!obj) return new Response("Not found", { status: 404 });
    return new Response(obj.body, { headers: { "content-type": "application/json", "content-disposition": `attachment; filename="${key.slice(8)}"`, "cache-control": "no-store" } });
  }
  const page = await bucket.list({ prefix: "backups/", limit: 1000 });
  const backups = page.objects.map((o) => ({ key: o.key, bytes: o.size })).sort((a, b) => b.key.localeCompare(a.key));
  return Response.json({ backups }, { headers: { "cache-control": "no-store" } });
}
