import { supabase } from "@/lib/supabase";
import { imagesBucket } from "@/lib/r2";

/** R2 usage for the owner dashboard (owner PIN only). Database figures come straight from Supabase. */
export async function GET(req: Request) {
  const pin = req.headers.get("x-owner-pin");
  const { data } = await supabase.rpc("admin_login", { p_pin: pin });
  if (!(data && typeof data === "object" && "ok" in data)) return Response.json({ error: "Not allowed" }, { status: 401 });
  const bucket = await imagesBucket();
  if (!bucket) return Response.json({ r2: null });
  let bytes = 0, files = 0, cursor: string | undefined;
  do {
    const page = await bucket.list({ cursor, limit: 1000 });
    page.objects.forEach((o) => { bytes += o.size; files++; });
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return Response.json({ r2: { bytes, files } }, { headers: { "cache-control": "no-store" } });
}
