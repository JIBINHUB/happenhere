import { supabase } from "@/lib/supabase";
import { imagesBucket } from "@/lib/r2";

/** Profile picture for a logged-in member: saved in Brittix storage, its address kept on the account. */
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 2 * 1024 * 1024;

async function setAvatar(token: string, url: string | null) {
  const { data, error } = await supabase.rpc("member_set_avatar", { p_token: token, p_url: url });
  if (error || !data || (typeof data === "object" && "error" in data)) return null;
  return data as { ok: true; old: string | null };
}

async function removeOld(old: string | null) {
  if (!old?.startsWith("/img/avatars/")) return;
  const bucket = await imagesBucket();
  await bucket?.delete(old.slice(5)).catch(() => {});
}

export async function POST(req: Request) {
  const token = req.headers.get("x-member-token") ?? "";
  const me = await supabase.rpc("member_me", { p_token: token });
  if (!me.data || (typeof me.data === "object" && "error" in me.data)) return Response.json({ error: "Please log in again" }, { status: 401 });
  const bucket = await imagesBucket();
  if (!bucket) return Response.json({ error: "Picture storage isn't available here" }, { status: 503 });
  const type = req.headers.get("content-type") ?? "";
  if (!TYPES[type]) return Response.json({ error: "Use a JPEG, PNG or WebP picture" }, { status: 400 });
  const body = await req.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX) return Response.json({ error: "The picture must be under 2 MB" }, { status: 400 });
  const key = `avatars/${crypto.randomUUID()}.${TYPES[type]}`;
  await bucket.put(key, body, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  const url = `/img/${key}`;
  const r = await setAvatar(token, url);
  if (!r) {
    await bucket.delete(key).catch(() => {});
    return Response.json({ error: "Couldn't save the picture" }, { status: 400 });
  }
  await removeOld(r.old);
  return Response.json({ url });
}

export async function DELETE(req: Request) {
  const r = await setAvatar(req.headers.get("x-member-token") ?? "", null);
  if (!r) return Response.json({ error: "Please log in again" }, { status: 401 });
  await removeOld(r.old);
  return Response.json({ ok: true });
}
