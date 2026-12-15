import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicEvents } from "@/lib/public-events";
import { organisers, toSlug } from "@/lib/people";
import { BRAND, SITE, abs, fullTitle, londonIso } from "@/lib/seo";
import { Chips, LandingHero, ShowList } from "@/components/landing";
import { IVerified } from "@/components/icons";

// Built from public events, so a new organiser gets a page as soon as their first event is published
export const dynamic = "force-dynamic";

async function find(slug: string) {
  return organisers(await publicEvents()).find((o) => o.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const o = await find((await params).slug);
  if (!o) return {};
  const towns = [...new Set(o.events.map((e) => e.city))];
  const title = `${o.name} events & tickets${towns.length ? ` · ${towns.join(", ")}` : " · UK"}`;
  const description = o.events.length
    ? `${o.name} presents ${o.events.map((e) => `${fullTitle(e)} (${e.venue}, ${e.city})`).join(", ")}. See every ${o.name} show and book tickets on Brittix.`
    : `${o.bio ?? o.name} See the next ${o.name} events and tickets on Brittix.`;
  const pic = o.events[0] ? abs(o.events[0].thumb ?? o.events[0].cover) : o.avatar ? abs(o.avatar) : undefined;
  const url = `${SITE}/organisers/${o.slug}`;
  return {
    title: { absolute: `${title} | ${BRAND}` },
    description: description.slice(0, 300),
    keywords: [o.name, `${o.name} events`, `${o.name} tickets`, ...o.events.map((e) => e.title), ...towns.map((t) => `${o.name} ${t}`)],
    alternates: { canonical: url },
    openGraph: { type: "website", url, siteName: BRAND, locale: "en_GB", title, description, ...(pic ? { images: [{ url: pic, alt: o.name }] } : {}) },
    twitter: { card: pic ? "summary_large_image" : "summary", title, description, ...(pic ? { images: [pic] } : {}) },
  };
}

export default async function OrganiserPage({ params }: { params: Promise<{ slug: string }> }) {
  const o = await find((await params).slug);
  if (!o) notFound();
  const towns = [...new Set(o.events.map((e) => e.city))];
  const stars = [...new Map(o.events.flatMap((e) => (e.lineup ?? []).map((a) => [toSlug(a.name), a.name] as const))).entries()];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE}/organisers/${o.slug}#org`,
    name: o.name,
    url: `${SITE}/organisers/${o.slug}`,
    ...(o.avatar ? { logo: abs(o.avatar) } : {}),
    ...(o.bio ? { description: o.bio } : {}),
    areaServed: { "@type": "Country", name: "United Kingdom" },
    event: o.events.map((e) => ({ "@type": "Event", name: fullTitle(e), url: `${SITE}/events/${e.slug}`, startDate: londonIso(e.startsAt), location: { "@type": "Place", name: e.venue, address: e.address } })),
  };
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LandingHero kicker={o.verified ? "Verified organiser" : "Organiser"} title={o.name} accent={o.events.length === 1 ? `presents ${fullTitle(o.events[0])}` : o.events.length ? `presents ${o.events.length} shows` : "on Brittix"} photo={o.events[0] ? o.events[0].thumb ?? o.events[0].cover : o.avatar}
        lead={o.events.length ? `${o.bio ? `${o.bio} ` : ""}Every ${o.name} event in one place, from ${towns.join(" and ")}. Book on Brittix and keep your ticket on your phone.` : `${o.bio ?? ""} Their next events will be listed here.`}>
        {o.verified && <p className="mt-4 flex items-center gap-1.5 text-[13.5px] text-fg-2"><IVerified size={16} className="text-flame" />Verified on Brittix</p>}
        <Chips items={towns.map((t) => ({ href: `/whats-on/${toSlug(t)}`, label: `What's on in ${t}` }))} />
      </LandingHero>
      {o.events.length > 0 && <ShowList events={o.events} heading={`${o.name}: upcoming events`} />}
      {stars.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[21px] font-semibold tracking-[-0.02em]">Who&rsquo;s taking the stage</h2>
          <Chips items={stars.map(([slug, name]) => ({ href: `/performers/${slug}`, label: name }))} />
        </section>
      )}
    </div>
  );
}
