import { imagesBucket } from "@/lib/r2";

/** Serves uploaded event images from R2. Keys are random, so files never change and can be cached for a year. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  if (!/^events\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)) return new Response("Not found", { status: 404 });
  const bucket = await imagesBucket();
  const obj = bucket && (await bucket.get(path));
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: { "content-type": obj.httpMetadata?.contentType ?? "image/jpeg", "cache-control": "public, max-age=31536000, immutable", etag: obj.httpEtag },
  });
}
