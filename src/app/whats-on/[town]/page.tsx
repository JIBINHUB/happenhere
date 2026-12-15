import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicEvents } from "@/lib/public-events";
import { organisers, toSlug, towns } from "@/lib/people";
import { BRAND, SITE, abs, fullTitle, londonIso, ukPlace } from "@/lib/seo";
import { Chips, LandingHero, ShowList } from "@/components/landing";

// "What's on in Plymouth" style pages, one per town with public events; new towns appear on their own
export const dynamic = "force-dynamic";

async function find(slug: string) {
  return towns(await publicEvents()).find((t) => t.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ town: string }> }): Promise<Metadata> {
  const t = await find((await params).town);
  if (!t) return {};
  const region = ukPlace(t.events[0]).region;
  const year = new Date(t.events[0].startsAt).getFullYear();
  const title = `What's on in ${t.name}: events & tickets ${year}`;
  const description = `Things to do in ${t.name}, ${region}: ${t.events.map((e) => fullTitle(e)).join(", ")}. Dates, venues and tickets for ${t.name} events on Brittix.`;
  const url = `${SITE}/whats-on/${t.slug}`;
  return {
    title: { absolute: `${title} | ${BRAND}` },
    description: description.slice(0, 300),
    keywords: [`events in ${t.name}`, `what's on in ${t.name}`, `things to do in ${t.name}`, `${t.name} events ${year}`, `${t.name} tickets`, `events in ${region}`],
    alternates: { canonical: url },
    openGraph: { type: "website", url, siteName: BRAND, locale: "en_GB", title, description, images: [{ url: abs(t.events[0].thumb ?? t.events[0].cover), alt: `Events in ${t.name}` }] },
    twitter: { card: "summary_large_image", title, description },
    other: { "geo.region": ukPlace(t.events[0]).nation.code, "geo.placename": t.name },
  };
}

export default async function TownPage({ params }: { params: Promise<{ town: string }> }) {
  const t = await find((await params).town);
  if (!t) notFound();
  const all = towns(await publicEvents());
  const region = ukPlace(t.events[0]).region;
  const hosts = organisers(t.events);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `What's on in ${t.name}`,
    itemListElement: t.events.map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/events/${e.slug}`, name: `${fullTitle(e)} · ${londonIso(e.startsAt).slice(0, 10)}` })),
  };
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LandingHero kicker={`${region} · United Kingdom`} title="What's on in" accent={t.name} photo={t.events[0].thumb ?? t.events[0].cover}
        lead={`${t.events.length} ${t.events.length === 1 ? "night out" : "nights out"} in ${t.name}, hand-picked on Brittix. Find something for tonight, this weekend or the whole family.`}>
        <Chips items={hosts.map((h) => ({ href: `/organisers/${h.slug}`, label: `By ${h.name}` }))} />
      </LandingHero>
      <ShowList events={t.events} heading={`Upcoming events in ${t.name}`} />
      <section className="mt-10">
        <h2 className="text-[21px] font-semibold tracking-[-0.02em]">More UK towns</h2>
        <Chips items={all.filter((x) => x.slug !== t.slug).map((x) => ({ href: `/whats-on/${x.slug}`, label: x.name }))} />
      </section>
    </div>
  );
}
