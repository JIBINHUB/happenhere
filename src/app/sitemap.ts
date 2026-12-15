import type { MetadataRoute } from "next";
import { DbEvent, EVENTS } from "@/lib/data";
import { supabase } from "@/lib/supabase";

/**
 * brittix.com/sitemap.xml for Google: the public pages and every public event page.
 * Built on each request, so new events show up straight away. Dashboards, logins,
 * checkout, tickets and invites are left out (they are private and marked noindex).
 */
export const dynamic = "force-dynamic";

const SITE = "https://brittix.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/discover`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/host`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/organise`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/make-it-happen`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  // The events customers can see (hidden ones are already left out by the database)
  let slugs: string[] = [];
  try {
    const { data, error } = await supabase.rpc("public_events");
    if (!error) slugs = ((data as DbEvent[] | null) ?? []).map((e) => e.slug);
  } catch { /* database unreachable */ }
  if (!slugs.length) slugs = EVENTS.map((e) => e.slug);

  return [
    ...pages,
    ...[...new Set(slugs)].map((slug) => ({ url: `${SITE}/events/${slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
