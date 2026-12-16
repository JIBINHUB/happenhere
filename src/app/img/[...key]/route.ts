import { imagesBucket } from "@/lib/r2";

/**
 * Serves images from Leaf Storage (the brittix-images bucket): event posters uploaded in the dashboards
 * (events/<random>.jpg, never change, cached a year) and the website's own photos (site/..., cached a day).
 * The old addresses (/photos/..., /people/..., /artists/..., /events/<slug>/<file>.jpg) are rewritten here in next.config.ts.
 */
const UPLOAD = /^(events|avatars)\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
const SITE = /^site\/((photos|people)\/(sm\/)?[a-z0-9-]+|artists\/[a-z0-9-]+|events\/[a-z0-9-]+\/[a-z0-9-]+)\.(jpg|png|webp)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  const upload = UPLOAD.test(path);
  if (!upload && !SITE.test(path)) return new Response("Not found", { status: 404 });
  const bucket = await imagesBucket();
  const obj = bucket && (await bucket.get(path));
  if (!obj) {
    // on this computer the picture storage is an empty test copy: show the real pictures from the live site
    if (process.env.NODE_ENV === "development") return fetch(`https://brittix.com/img/${path}`);
    return new Response("Not found", { status: 404 });
  }
  return new Response(obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType ?? TYPES[path.split(".").pop()!] ?? "image/jpeg",
      "cache-control": upload ? "public, max-age=31536000, immutable" : "public, max-age=86400",
      etag: obj.httpEtag,
    },
  });
}
