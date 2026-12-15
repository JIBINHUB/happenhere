import type { Metadata } from "next";
import Link from "next/link";
import { siteEntries } from "@/lib/sitemap-data";
import { SITE } from "@/lib/seo";
import { Photo } from "@/components/ui";
import { LandingHero } from "@/components/landing";

// The same list Google gets in sitemap.xml, as a page for people; new events appear on their own
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sitemap: every Brittix page, event, town and artist",
  description: "Everything on Brittix in one place: UK events, what's on by town, who's taking the stage, organisers and community requests.",
  alternates: { canonical: "/sitemap" },
};

const local = (u: string) => u.replace(SITE, "") || "/";

export default async function Sitemap() {
  const entries = await siteEntries();
  const groups = [...new Set(entries.map((e) => e.group))];
  const count = (f: (u: string) => boolean) => entries.filter((e) => f(local(e.loc))).length;
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8">
      <LandingHero kicker="Sitemap" title="Every page. Every event." accent="All in one place."
        lead="Real nights out across the UK, from family magic shows in Plymouth to cult cinema in Leeds. Tap anything to go there.">
        <div className="mt-6 flex flex-wrap gap-2 text-[13px]">
          {[[entries.length, "pages"], [count((u) => u.startsWith("/events/")), "events"], [count((u) => u.startsWith("/whats-on/")), "towns"], [count((u) => u.startsWith("/performers/")), "artists"]].map(([n, l]) => (
            <span key={l} className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5"><b className="num">{n}</b> {l}</span>
          ))}
          <a href="/sitemap.xml" data-no-transition="true" className="rounded-full border border-white/15 px-3.5 py-1.5 text-fg-3 hover:text-white">sitemap.xml for search engines</a>
        </div>
      </LandingHero>

      {groups.map((g) => (
        <section key={g} className="mt-10" aria-label={g}>
          <h2 className="flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.2em] text-fg-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[linear-gradient(135deg,#ff5a24,#f012b4)]" />{g}
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {entries.filter((e) => e.group === g).map((e) => {
              const pic = e.images?.[e.images.length - 1]?.loc;
              return (
                <li key={e.loc}>
                  <Link href={local(e.loc)} className="card group flex h-full overflow-hidden rounded-[20px] transition-colors hover:bg-white/[0.06]">
                    {pic && <Photo id={local(pic)} alt="" w={300} className="aspect-square w-[92px] shrink-0" />}
                    <div className="min-w-0 flex-1 p-3.5">
                      <p className="text-[15px] font-semibold leading-tight">{e.label}</p>
                      {e.note && <p className="mt-1 text-[12.5px] leading-snug text-fg-2">{e.note}</p>}
                      <p className="mt-1.5 truncate text-[11.5px] text-fg-3 group-hover:text-fg-2">brittix.com{local(e.loc) === "/" ? "" : local(e.loc)}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
