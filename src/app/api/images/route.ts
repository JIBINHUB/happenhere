import { imagesBucket, uploaderAllowed } from "@/lib/r2";

/** Upload an event image to R2. Only the owner (PIN) or an approved organiser (login token) may upload. */
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await uploaderAllowed(req))) return Response.json({ error: "Not allowed" }, { status: 401 });
  const bucket = await imagesBucket();
  if (!bucket) return Response.json({ error: "Brittix storage isn't available here" }, { status: 503 });
  const type = req.headers.get("content-type") ?? "";
  if (!TYPES[type]) return Response.json({ error: "Use a JPEG, PNG or WebP image" }, { status: 400 });
  const body = await req.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX) return Response.json({ error: "The image must be under 5 MB" }, { status: 400 });
  const key = `events/${crypto.randomUUID()}.${TYPES[type]}`;
  await bucket.put(key, body, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  return Response.json({ url: `/img/${key}` });
}
