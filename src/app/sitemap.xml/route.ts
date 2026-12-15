import { siteEntries, type Entry } from "@/lib/sitemap-data";

/**
 * brittix.com/sitemap.xml for Google and Bing: public pages, every public event (with its pictures),
 * UK towns, performers, organisers and community requests. Built on each visit, so a new event is
 * listed the moment it's published. People see the same list as a page at /sitemap.
 */
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const url = (u: Entry) => `  <url>
    <loc>${esc(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>${(u.images ?? []).map((i) => `
    <image:image><image:loc>${esc(i.loc)}</image:loc><image:title>${esc(i.title)}</image:title>${i.caption ? `<image:caption>${esc(i.caption)}</image:caption>` : ""}</image:image>`).join("")}
  </url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${(await siteEntries()).map(url).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}
