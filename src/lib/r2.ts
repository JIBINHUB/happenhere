import { getCloudflareContext } from "@opennextjs/cloudflare";
import { supabase } from "@/lib/supabase";

/** The R2 bucket for uploaded event images (binding IMAGES in wrangler.jsonc). Null when it isn't set up. */
export type R2Object = { key: string; size: number; uploaded?: Date };
export type ImagesBucket = {
  put(key: string, body: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string; cacheControl?: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; size: number; httpEtag: string; httpMetadata?: { contentType?: string } } | null>;
  list(opts?: { cursor?: string; limit?: number; prefix?: string }): Promise<{ objects: R2Object[]; truncated: boolean; cursor?: string }>;
  delete(key: string): Promise<void>;
};

export async function imagesBucket(): Promise<ImagesBucket | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return (env as unknown as { IMAGES?: ImagesBucket }).IMAGES ?? null;
  } catch {
    return null;
  }
}

/** Asks Supabase whether the request carries the owner PIN or an approved organiser's login. */
export async function uploaderAllowed(req: Request) {
  const pin = req.headers.get("x-owner-pin");
  const token = req.headers.get("x-org-token");
  if (!pin && !token) return false;
  const { data } = await supabase.rpc("can_upload", { p_pin: pin, p_token: token });
  return !!(data && typeof data === "object" && "ok" in data);
}
