import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicEvents } from "@/lib/public-events";
import { performers, toSlug, tourArtists } from "@/lib/people";
import { fmtDate, fmtTime } from "@/lib/data";
import { BRAND, SITE, abs, fullTitle, londonIso, ukPlace } from "@/lib/seo";
import { Chips, LandingHero, ShowList } from "@/components/landing";

// Built from the line-ups of public events, so a new performer gets a page as soon as their event is published
export const dynamic = "force-dynamic";

async function find(slug: string) {
  return performers(await publicEvents()).find((p) => p.slug === slug);
}

const tour = (slug: string) => tourArtists().find((a) => a.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const p = await find(slug);
  if (!p) {
    const a = tour(slug);
    if (!a) return {};
    const year = new Date(a.show).getFullYear();
    const title = `${a.name} UK tour ${year}: ${a.tour}, ${a.venue} ${a.city}`;
    const description = `${a.name} live at ${a.venue}, ${a.city} on ${fmtDate(a.show, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. ${a.tour}: date, venue, how to get there and where to buy official tickets, on Brittix.`;
    const url = `${SITE}/performers/${a.slug}`;
    return {
      title: { absolute: `${title} | ${BRAND}` }, description,
      keywords: [a.name, `${a.name} UK tour`, `${a.name} ${year}`, `${a.name} tickets`, `${a.name} ${a.venue}`, `${a.name} ${a.city}`, a.tour, `${a.genre} concerts UK`],
      alternates: { canonical: url },
      openGraph: { type: "profile", url, siteName: BRAND, locale: "en_GB", title, description, ...(a.img ? { images: [{ url: abs(a.img), alt: a.name }] } : {}) },
      twitter: { card: "summary", title, description },
    };
  }
  const towns = [...new Set(p.events.map((e) => e.city))];
  const year = p.events.length ? new Date(p.events[0].startsAt).getFullYear() : new Date().getFullYear();
  const title = p.events.length ? `${p.name} live in ${towns.join(", ")} ${year} · UK tickets & dates` : `${p.name}${p.role ? `, ${p.role.toLowerCase()}` : ""} · UK shows & tickets`;
  const description = p.events.length
    ? `See ${p.name}${p.role ? `, ${p.role.toLowerCase()},` : ""} live in the UK: ${p.events.map((e) => `${fullTitle(e)} at ${e.venue}, ${e.city}`).join("; ")}. Dates, venues and tickets on Brittix.`
    : `${p.bio ?? `${p.name} on Brittix.`} Follow ${p.name} for the next UK show dates and tickets on Brittix.`;
  const url = `${SITE}/performers/${p.slug}`;
  const image = p.photo ? abs(p.photo) : undefined;
  return {
    title: { absolute: `${title} | ${BRAND}` },
    description: description.slice(0, 300),
    keywords: [p.name, `${p.name} UK`, `${p.name} tickets`, `${p.name} live`, `${p.name} ${year}`, ...towns.map((t) => `${p.name} ${t}`), ...(p.role ? [`${p.role} UK`] : [])],
    alternates: { canonical: url },
    openGraph: { type: "profile", url, siteName: BRAND, locale: "en_GB", title, description, ...(image ? { images: [{ url: image, alt: p.name }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function PerformerPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const p = await find(slug);
  if (!p) {
    const a = tour(slug);
    if (!a) notFound();
    return <TourArtist a={a} />;
  }
  const towns = [...new Set(p.events.map((e) => e.city))];
  const others = [...new Map(p.events.flatMap((e) => (e.lineup ?? []).filter((a) => toSlug(a.name) !== p.slug).map((a) => [toSlug(a.name), a.name] as const))).entries()];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE}/performers/${p.slug}#person`,
    name: p.name,
    ...(p.role ? { jobTitle: p.role } : {}),
    ...(p.bio ? { description: p.bio } : {}),
    ...(p.photo ? { image: abs(p.photo) } : {}),
    url: `${SITE}/performers/${p.slug}`,
    performerIn: p.events.map((e) => {
      const pl = ukPlace(e);
      return {
        "@type": "Event", name: fullTitle(e), url: `${SITE}/events/${e.slug}`, startDate: londonIso(e.startsAt),
        eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: e.venue, address: { "@type": "PostalAddress", streetAddress: pl.street, addressLocality: pl.town, addressRegion: pl.region, ...(pl.postcode ? { postalCode: pl.postcode } : {}), addressCountry: "GB" } },
      };
    }),
  };
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LandingHero kicker={p.role ? `${p.role} · Live in the UK` : "Live in the UK"} title={p.name} accent={towns.length ? `live in ${towns.join(" & ")}` : "live in the UK"} photo={p.photo} portrait
        lead={!p.events.length ? `${p.bio ?? ""} New UK dates are announced here first. Check back soon, or see what's on near you.` : `${p.bio ? `${p.bio} ` : ""}Catch ${p.name} on stage${p.events.length > 1 ? ` at ${p.events.length} UK shows` : ""}. Book on Brittix, ${p.events.some((e) => e.seating === "reserved") ? "choose your own seats, " : ""}and keep your ticket on your phone.`}>
        <Chips items={towns.length ? towns.map((t) => ({ href: `/whats-on/${toSlug(t)}`, label: `What's on in ${t}` })) : [{ href: "/whats-on", label: "What's on near you" }]} />
      </LandingHero>
      {p.events.length > 0 && <ShowList events={p.events} heading={`${p.name}: upcoming UK shows`} />}
      {others.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[21px] font-semibold tracking-[-0.02em]">On the same stage</h2>
          <Chips items={others.map(([slug, name]) => ({ href: `/performers/${slug}`, label: name }))} />
        </section>
      )}
    </div>
  );
}

/** A big name touring the UK, sold by the venue or an official ticket seller (not Brittix) */
function TourArtist({ a }: { a: ReturnType<typeof tourArtists>[number] }) {
  const others = tourArtists().filter((x) => x.slug !== a.slug);
  const when = `${fmtDate(a.show, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${a.time ? `, ${fmtTime(a.show)}` : ""}`;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Person", "@id": `${SITE}/performers/${a.slug}#person`, name: a.name, ...(a.img ? { image: abs(a.img) } : {}), url: `${SITE}/performers/${a.slug}` },
    {
      "@context": "https://schema.org", "@type": "Event", name: `${a.name}: ${a.tour}`, startDate: a.time ? londonIso(a.show) : a.show.slice(0, 10),
      eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: a.venue, address: { "@type": "PostalAddress", addressLocality: a.city, addressCountry: "GB" } },
      performer: { "@type": a.genre === "Rock" || /fighters/i.test(a.name) ? "MusicGroup" : "Person", name: a.name },
      ...(a.img ? { image: abs(a.img) } : {}),
      ...(a.source ? { offers: { "@type": "Offer", url: a.source, availability: "https://schema.org/InStock" } } : {}),
    },
  ];
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LandingHero kicker={`${a.genre} · UK tour`} title={a.name} accent={a.tour} photo={a.img} portrait
        lead={`${a.name} plays ${a.venue}, ${a.city} on ${when}. Here's the date, the venue and where to get official tickets.`}>
        <div className="mt-6 flex flex-wrap gap-2">
          {a.source && <a href={a.source} target="_blank" rel="noopener noreferrer" data-no-transition="true" className="rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#111]">Official tickets & details ↗</a>}
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.venue}, ${a.city}`)}`} target="_blank" rel="noopener noreferrer" data-no-transition="true" className="rounded-full bg-white/10 px-5 py-2.5 text-[14px] font-semibold">Find {a.venue} ↗</a>
        </div>
      </LandingHero>
      <section className="mt-10 grid gap-3 md:grid-cols-3">
        {[["Date", when], ["Venue", `${a.venue}, ${a.city}`], ["Tour", a.tour]].map(([k, v]) => (
          <div key={k} className="card rounded-[22px] p-5"><p className="label">{k}</p><p className="mt-2 text-[17px] font-semibold">{v}</p></div>
        ))}
      </section>
      <p className="mt-4 text-[13px] text-fg-3">Tickets for this show are sold by the venue or its official ticket seller, not Brittix. Always buy from the official link to avoid fake tickets.</p>
      <section className="mt-10">
        <h2 className="text-[21px] font-semibold tracking-[-0.02em]">More artists on tour in the UK</h2>
        <Chips items={others.map((x) => ({ href: `/performers/${x.slug}`, label: x.name }))} />
      </section>
      <section className="mt-6">
        <Chips items={[{ href: "/whats-on", label: "What's on near you" }, { href: "/discover", label: "Find something tonight" }]} />
      </section>
    </div>
  );
}
