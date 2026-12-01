import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EVENTS, fmtDate, fmtTime, gbp, getEvent } from "@/lib/data";
import { AvatarStack, Chip, Photo } from "@/components/ui";
import { IAccess, IChevronLeft, IPin, IShield, IVerified } from "@/components/icons";
import { EventActions, TicketCta } from "./event-client";

export function generateStaticParams() {
  return EVENTS.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = getEvent((await params).slug);
  if (!e) return {};
  return { title: `${e.title} ${e.subtitle ?? ""}`.trim(), description: e.description.slice(0, 155), alternates: { canonical: `/events/${e.slug}` } };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = getEvent((await params).slug);
  if (!e) notFound();
  const live = e.tiers.filter((t) => t.remaining > 0);
  const from = Math.min(...(live.length ? live : e.tiers).map((t) => t.pricePence));
  const scarce = [...live].sort((a, b) => a.remaining - b.remaining)[0];
  const lineup = e.lineup ?? [{ name: e.host.name, photo: e.host.avatar }];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${e.title} ${e.subtitle ?? ""}`.trim(),
    startDate: e.startsAt,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.venue, address: e.address },
    organizer: { "@type": "Organization", name: e.host.name },
    offers: e.tiers.map((t) => ({ "@type": "Offer", name: t.name, price: (t.pricePence / 100).toFixed(2), priceCurrency: "GBP", availability: t.remaining ? "https://schema.org/InStock" : "https://schema.org/SoldOut" })),
  };

  return (
    <article className="mx-auto max-w-[1240px] lg:grid lg:grid-cols-[1fr_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* HERO PHOTO */}
      <div className="relative lg:sticky lg:top-8 lg:self-start">
        <div className="on-photo relative isolate h-[68svh] min-h-[460px] overflow-hidden lg:h-[calc(100svh-64px)] lg:rounded-[22px]">
          <Photo id={e.cover} alt={`${e.title} atmosphere`} w={1600} priority className="absolute inset-0 -z-10 h-full w-full" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_0_0/.35)_0%,rgb(0_0_0/.1)_40%,rgb(11_11_13/.92)_100%)]" />

          <div className="flex items-center justify-between p-5">
            <Link href="/discover" aria-label="Back" className="glass-btn grid h-12 w-12 place-items-center rounded-full">
              <IChevronLeft />
            </Link>
            <EventActions title={e.title} />
          </div>

          <span className="glass-btn absolute left-5 top-24 flex items-center gap-2 rounded-[22px] px-3 py-1.5 text-[12.5px]">
            <span className="h-1.5 w-1.5 rounded-full bg-track-fg" /> {e.ageRule}
          </span>
          {e.doors && (
            <div className="absolute right-6 top-[42%] flex items-center gap-2">
              <span className="h-px w-10 bg-tint-2" />
              <span className="glass-btn rounded-[22px] px-3 py-2 text-right">
                <span className="block text-[9.5px] font-semibold uppercase tracking-[0.12em] text-fg/60">Doors open</span>
                <span className="num text-[13px] font-medium">{e.doors}</span>
              </span>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 p-5 text-center lg:p-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sun">{e.category} · {e.city}</p>
            <h1 className="mx-auto mt-2 max-w-[560px] text-[38px] font-semibold leading-[1.02] tracking-[-0.035em] md:text-[50px]">
              {e.title}
              {e.subtitle && <span className="block text-fg/70">{e.subtitle}</span>}
            </h1>
            <p className="mt-2 text-[14.5px] leading-snug text-fg/65">{fmtDate(e.startsAt, { day: "numeric", month: "long" })}, {fmtTime(e.startsAt)}<br />{e.venue}, {e.city}</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 py-1 pl-1 pr-3.5 text-[13.5px] text-fg/85 backdrop-blur-md">
              <span className="h-7 w-7 overflow-hidden rounded-full"><Photo id={e.host.avatar} alt="" w={80} h={80} className="h-full w-full" /></span>
              by {e.host.name}
              {e.host.verified && <IVerified size={16} className="text-flame" />}
            </p>
          </div>
        </div>
      </div>

      {/* DETAILS */}
      <div className="px-5 pt-5 lg:px-0 lg:pt-0">
        <dl className="card grid grid-cols-3 rounded-[22px] p-4">
          {[
            ["Date", fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })],
            ["Starts", fmtTime(e.startsAt)],
            ["Entry", e.ageRule.split(" ")[0]],
          ].map(([k, v], i) => (
            <div key={k} className={i ? "border-l border-line pl-4" : ""}>
              <dt className="text-[11.5px] text-fg-3">{k}</dt>
              <dd className="num mt-0.5 text-[17px] font-medium tracking-[-0.02em]">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">Lineup</h2>
            <p className="flex items-center gap-1.5 text-[12.5px] text-fg-3"><IPin size={14} /> {e.venue}</p>
          </div>
          <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            {lineup.map((l) => (
              <span key={l.name} className="card flex h-12 shrink-0 items-center gap-2.5 rounded-[22px] py-1 pl-1 pr-4 text-[14px]">
                <Photo id={l.photo} alt="" w={90} h={90} className="h-10 w-10 rounded-full" /> {l.name}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-7">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em]">About</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{e.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">{e.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div>
          <div className="mt-5"><AvatarStack count={e.joined} /></div>
        </section>

        <section className="mt-7" aria-labelledby="gallery">
          <h2 id="gallery" className="text-[18px] font-semibold tracking-[-0.02em]">Gallery</h2>
          <div className="no-scrollbar -mx-5 mt-3 flex snap-x gap-3 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            {e.gallery.map((g) => (
              <Photo key={g} id={g} alt={`${e.title} gallery photo`} w={600} h={460} className="aspect-[4/3] w-[64%] shrink-0 snap-start rounded-[22px] sm:w-[44%]" />
            ))}
          </div>
        </section>

        <section className="mt-7 space-y-2.5" aria-label="Venue and access">
          <Row icon={<IPin size={19} />} label="Venue" value={`${e.venue}, ${e.address}`} />
          <Row icon={<IAccess size={19} />} label="Accessibility" value={e.accessibility.join(" · ")} />
          <Row icon={<IShield size={19} />} label="Refunds" value={e.terms} />
        </section>

        <section className="card mt-7 rounded-[22px] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">Tickets</h2>
            <span className="text-[12px] text-fg-3">{e.seating === "reserved" ? "Choose your seats" : "General admission"}</span>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {e.tiers.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-[15px]">{t.name}</p>
                  <p className={`mt-0.5 text-[12px] ${t.remaining === 0 ? "text-fg-3" : t.remaining < 30 ? "text-flame" : "text-track-fg"}`}>
                    {t.remaining === 0 ? "Sold out" : t.remaining < 30 ? `${t.remaining} left` : "Available"}
                  </p>
                </div>
                <span className={`num text-[16px] font-medium ${t.remaining === 0 ? "text-fg-3 line-through" : ""}`}>{gbp(t.pricePence)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12.5px] leading-relaxed text-fg-3">Prices are the full amount you pay — no hidden fees. Sold by {e.host.name}.</p>
        </section>
        <div className="h-8" />
      </div>

      <TicketCta event={e} fromPence={from} scarce={scarce && scarce.remaining < 30 ? `${scarce.remaining} ${scarce.name} left` : undefined} />
    </article>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card flex items-center gap-3.5 rounded-[22px] p-3.5">
      <span className="icon-chip grid h-11 w-11 shrink-0 place-items-center rounded-full text-flame">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11.5px] text-fg-3">{label}</p>
        <p className="text-[14.5px]">{value}</p>
      </div>
    </div>
  );
}
