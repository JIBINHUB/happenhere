import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EVENTS, fmtDate, fmtTime, gbp, getEvent } from "@/lib/data";
import { BookingCard } from "@/components/booking-card";
import { AvatarStack, Chip, Photo } from "@/components/ui";
import { IAccess, IChevronLeft, IPhone, IPin, IShield, IVerified } from "@/components/icons";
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
        <div
          className={`on-photo relative isolate h-[68svh] min-h-[460px] overflow-hidden lg:rounded-[22px] ${e.coverAspect ? "lg:h-auto lg:max-h-none lg:[aspect-ratio:var(--cover-ar)]" : "lg:h-[calc(100svh-64px)]"}`}
          style={e.coverAspect ? ({ "--cover-ar": e.coverAspect } as React.CSSProperties) : undefined}
        >
          {/* on phones the photo melts into the page backdrop */}
          <div className="absolute inset-0 -z-10 [mask-image:linear-gradient(180deg,#000_76%,transparent)] lg:[mask-image:none]">
            <Photo id={e.cover} alt={`${e.title} atmosphere`} w={1600} priority className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.35)_0%,rgb(0_0_0/.1)_40%,rgb(9_9_11/.92)_100%)]" />
          </div>

          <div className="flex items-center justify-between p-5">
            <Link href="/discover" aria-label="Back" className="glass-btn grid h-12 w-12 place-items-center rounded-full">
              <IChevronLeft />
            </Link>
            <EventActions title={e.title} />
          </div>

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
            {/* white ticket stub: notched sides, category in brand gradient, dashed tear, then the city */}
            <p
              className="inline-flex items-stretch bg-white text-[11px] font-bold uppercase tracking-[0.2em] text-[#14112b] shadow-[0_10px_30px_-10px_rgb(0_0_0/.6)]"
              style={{
                borderRadius: 6,
                WebkitMask: "radial-gradient(circle at 0 50%, transparent 5px, #000 5.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 5px, #000 5.5px) right / 51% 100% no-repeat",
                mask: "radial-gradient(circle at 0 50%, transparent 5px, #000 5.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 5px, #000 5.5px) right / 51% 100% no-repeat",
              }}
            >
              <span className="bg-[linear-gradient(100deg,#7b2ff7,#f012b4_55%,#ff7a3d)] bg-clip-text py-2 pl-4 pr-3 text-transparent">{e.category}</span>
              <span className="my-1.5 border-l border-dashed border-[#14112b]/25" aria-hidden />
              <span className="flex items-center gap-1 py-2 pl-3 pr-4">
                <IPin size={12} className="text-[#f012b4]" />
                {e.city}
              </span>
            </p>
            <h1 className="mx-auto mt-2 max-w-[560px] text-[38px] font-semibold leading-[1.02] tracking-[-0.035em] md:text-[50px]">
              {e.title}
              {e.subtitle && <span className="mt-1 block whitespace-nowrap text-[clamp(18px,6vw,30px)] leading-tight tracking-[-0.025em] text-fg/70">{e.subtitle}</span>}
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
        <dl className="card relative grid grid-cols-3 overflow-hidden rounded-[24px] p-4 pt-[18px]">
          {[
            ["Date", fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })],
            ["Starts", fmtTime(e.startsAt)],
            ["Entry", e.ageRule.split(" · ")[0], e.ageRule.split(" · ")[1]],
          ].map(([k, v, note], i) => (
            <div key={k} className={i ? "border-l border-white/[0.07] pl-4" : ""}>
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-fg-3">{k}</dt>
              <dd className="num mt-0.5 text-[17px] font-medium tracking-[-0.02em]">{v}</dd>
              {note && <dd className="mt-0.5 text-[11.5px] leading-tight text-fg-3">{note}</dd>}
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
              <span key={l.name} className={`card flex h-12 shrink-0 items-center gap-2.5 rounded-[22px] py-1 pr-4 text-[14px] ${l.photo ? "pl-1" : "pl-4"}`}>
                {l.photo && <Photo id={l.photo} alt="" w={90} h={90} className="h-10 w-10 rounded-full" />} {l.name}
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

        {e.poster && (
          <section className="mt-7" aria-labelledby="programme">
            <h2 id="programme" className="text-[18px] font-semibold tracking-[-0.02em]">Programme</h2>
            <Photo id={e.poster} alt={`${e.title} programme poster with performers, date, venue and ticket prices`} w={1024} className="mt-3 w-full rounded-[22px]" />
          </section>
        )}

        {e.ticketArt && (
          <section className="mt-7" aria-labelledby="ticket-types">
            <h2 id="ticket-types" className="text-[18px] font-semibold tracking-[-0.02em]">Tickets</h2>
            <ul className="mt-3 space-y-3">
              {e.ticketArt.map((a) => {
                const t = e.tiers.find((x) => x.id === a.tierId);
                if (!t) return null;
                return (
                  <li key={a.tierId} className="card overflow-hidden rounded-[22px]">
                    <Photo id={a.src} alt={`${t.name} ticket design`} w={1128} className="aspect-[1127/557] w-full" />
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="text-[15px] font-semibold">{t.name}</p>
                        {t.note && <p className="text-[12.5px] text-fg-3">{t.note}</p>}
                      </div>
                      <p className="num text-[17px] font-semibold">{gbp(t.pricePence)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {e.gallery.length > 0 && <section className="mt-7" aria-labelledby="gallery">
          <h2 id="gallery" className="text-[18px] font-semibold tracking-[-0.02em]">Gallery</h2>
          <div className="no-scrollbar -mx-5 mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 lg:mx-0 lg:scroll-px-0 lg:px-0">
            {e.gallery.map((g) => (
              <Photo key={g} id={g} alt={`${e.title} gallery photo`} w={600} h={460} className="aspect-[4/3] w-[64%] shrink-0 snap-start rounded-[22px] sm:w-[44%]" />
            ))}
          </div>
        </section>}

        <section className="card relative mt-7 overflow-hidden rounded-[24px]" aria-label="Venue and access">
          <InfoRow icon={<IPin size={20} />} label="Venue">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15.5px] font-semibold leading-snug">{e.venue}</p>
                <p className="mt-0.5 text-[13px] text-fg-3">{e.address}</p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue}, ${e.address}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 rounded-full border border-white/20 px-3.5 py-2 text-[12.5px] font-medium transition-colors hover:bg-white/10"
              >
                Directions
              </a>
            </div>
          </InfoRow>
          {e.contact && (
            <InfoRow icon={<IPhone size={20} />} label="For more information">
              <div className="flex flex-wrap gap-2">
                {e.contact.map((n) => (
                  <a key={n} href={`tel:${n.replace(/\s/g, "")}`} className="num flex items-center gap-2.5 rounded-full bg-white/[0.08] py-1.5 pl-1.5 pr-4 text-[14px] font-medium transition-colors hover:bg-white/15">
                    {/* small solid handset in a white dot */}
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[#14112b]" aria-hidden>
                      <svg width="12" height="12" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
                      </svg>
                    </span>
                    {n}
                  </a>
                ))}
              </div>
            </InfoRow>
          )}
          {e.accessibility.length > 0 && (
            <InfoRow icon={<IAccess size={20} />} label="Accessibility">
              <p className="text-[14.5px]">{e.accessibility.join(" · ")}</p>
            </InfoRow>
          )}
          <InfoRow icon={<IShield size={20} />} label="Refunds & entry">
            <p className="text-[14.5px] leading-relaxed text-fg-2">{e.terms}</p>
          </InfoRow>
        </section>

        <div className="mt-7">
          <BookingCard e={e} />
        </div>

        {e.seatPlanImage && (
          <section className="mt-7" aria-labelledby="seating">
            <h2 id="seating" className="text-[18px] font-semibold tracking-[-0.02em]">Seating plan</h2>
            <p className="mt-1 text-[13.5px] text-fg-3">{e.venue}. The stage is in front of row A.</p>
            <Photo id={e.seatPlanImage} alt={`${e.venue} seating plan, rows A to L`} w={1284} className="mt-3 w-full rounded-[22px] bg-white" />
          </section>
        )}
        <div className="h-8" />
      </div>

      <TicketCta event={e} fromPence={from} scarce={scarce && scarce.remaining < 30 ? `${scarce.remaining} ${scarce.name} left` : undefined} />
    </article>
  );
}

/** One line of the venue card: a gradient icon tile, a small label, then the content. */
function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3.5 border-b border-white/[0.07] p-4 last:border-b-0">
      <span className="brand-line grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-white shadow-[0_6px_18px_-6px_rgb(240_18_180/.7)]">{icon}</span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-fg-3">{label}</p>
        {children}
      </div>
    </div>
  );
}
