import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fmtDate, fmtTime, gbp } from "@/lib/data";
import { findEvent } from "@/lib/events-server";
import { eventJsonLd, eventMetadata } from "@/lib/seo";
import { toSlug } from "@/lib/people";
import Link from "next/link";
import { BookingCard } from "@/components/booking-card";
import { AvatarStack, Chip, Photo } from "@/components/ui";
import { IAccess, IChevronLeft, IChevronRight, IClock, IPhone, IPin, IShield, ITicket, IUser, IVerified } from "@/components/icons";
import { BackButton, EventActions, LineupCarousel, ReadMore, StickyBar, TicketCta } from "./event-client";
import { Offers } from "@/components/offers";

// Read from the database on every visit, so dashboard edits show straight away
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await findEvent((await params).slug);
  if (!e) return {};
  return eventMetadata(e);
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await findEvent((await params).slug);
  if (!e) notFound();
  const live = e.tiers.filter((t) => t.remaining > 0);
  const from = Math.min(...(live.length ? live : e.tiers).map((t) => t.pricePence));
  const scarce = [...live].sort((a, b) => a.remaining - b.remaining)[0];
  const lineup = e.lineup ?? [{ name: e.host.name, photo: e.host.avatar }];

  // Google's event data (date, UK address, prices, line-up) so it can show in Google's event listings
  const jsonLd = eventJsonLd(e);

  const fullTitle = `${e.title} ${e.subtitle ?? ""}`.trim();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue}, ${e.address}`)}`;
  const [ageMain, ageNote] = e.ageRule.split(" · ");
  const goodToKnow: [React.ReactNode, string, string?][] = [
    [<IUser key="u" size={20} />, `Entry: ${ageMain.toLowerCase()}`, ageNote],
    e.seating === "reserved"
      ? [<ITicket key="t" size={20} />, "Reserved seating", "Pick your own seats when you book"]
      : [<ITicket key="t" size={20} />, "Free seating", "Seats are first come, first served"],
    ...e.accessibility.map((a, i): [React.ReactNode, string] => [<IAccess key={`a${i}`} size={20} />, a]),
    [<IShield key="s" size={20} />, "Tickets checked at the door", "Show the QR code on your phone or a screenshot"],
  ];

  return (
    <article className="mx-auto max-w-[1240px] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:px-8 lg:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <StickyBar title={fullTitle} />

      {/* POSTER: the whole cover, with the actions floating on top */}
      <div className="relative lg:sticky lg:top-8 lg:self-start">
        {/* On phones the buttons get their own bar above the poster, so they never cover its text */}
        <div className="relative isolate pt-[calc(max(10px,env(safe-area-inset-top))+46px)] lg:pt-[56px]">
          {/* Phones: the poster, softly blurred, runs up behind the button bar so the two read as one */}
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[calc(max(10px,env(safe-area-inset-top))+130px)] overflow-hidden lg:hidden" aria-hidden>
            <Photo id={e.cover} alt="" w={400} className="absolute inset-x-0 top-0 h-full w-full scale-125 object-top opacity-80 blur-2xl" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(9_9_11/.55),rgb(9_9_11/.2)_60%,transparent)]" />
          </div>
          {/* Phones: the poster's dark foot melts into the page below it */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-[180px] translate-y-[100px] overflow-hidden [mask-image:linear-gradient(180deg,#000_30%,transparent)] lg:hidden" aria-hidden>
            <Photo id={e.cover} alt="" w={400} className="absolute inset-0 h-full w-full scale-125 object-bottom opacity-70 blur-2xl" />
            <div className="absolute inset-0 bg-[rgb(9_9_11/.35)]" />
          </div>
        <div data-hero-poster className="relative isolate overflow-hidden lg:mx-auto lg:max-h-[calc(100svh-124px)] lg:max-w-full lg:rounded-[24px]" style={{ aspectRatio: e.coverAspect ?? 4 / 5 }}>
          <div className="absolute inset-0 -z-10 [mask-image:linear-gradient(180deg,transparent,#000_6%,#000_96%,transparent)] lg:[mask-image:none]">
            <Photo id={e.cover} alt={`${e.title} poster`} w={1600} priority className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-x-0 top-0 hidden h-28 bg-[linear-gradient(180deg,rgb(0_0_0/.45),transparent)] lg:block" />
          </div>
        </div>
          <div className="on-photo absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[max(10px,env(safe-area-inset-top))] lg:p-0">
            <BackButton className="glass-btn grid h-10 w-10 place-items-center rounded-full">
              <IChevronLeft />
            </BackButton>
            <EventActions title={e.title} />
          </div>
        </div>
        <div id="event-hero-end" aria-hidden />
      </div>

      <div className="bx-sheet relative mt-4 px-5 lg:mt-0 lg:px-0">
        {/* TITLE */}
        <header>
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-md bg-white/[0.09] px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-2">{e.category}</span>
            <span className="flex items-center gap-1 rounded-md bg-white/[0.09] px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-2"><IPin size={11} />{e.city}</span>
          </div>
          <h1 className="mt-3 text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] md:text-[38px]">
            {e.title}
            {e.subtitle && <span className="text-fg/70"> {e.subtitle}</span>}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-[14px] text-fg-2">
            by <Link href={`/organisers/${toSlug(e.host.name)}`} className="underline decoration-white/25 underline-offset-2 hover:text-white">{e.host.name}</Link>
            {e.host.verified && <IVerified size={15} className="text-flame" />}
          </p>
          <p className="num mt-2 text-[15px] font-semibold">
            <span className="bg-[linear-gradient(100deg,#c79bff,#ff7ad1_55%,#ffb27a)] bg-clip-text text-transparent">
              {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })}, {fmtTime(e.startsAt)}
            </span>
          </p>
        </header>

        {/* KEY DETAILS: tappable rows */}
        <div className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]">
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3.5 py-3.5">
            <RowIcon><IPin size={19} /></RowIcon>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium leading-snug">{e.venue}</span>
              <span className="block truncate text-[13px] text-fg-3">{e.address}</span>
            </span>
            <IChevronRight size={18} className="shrink-0 text-fg-3 transition-transform group-hover:translate-x-0.5" />
          </a>
          <div className="flex items-center gap-3.5 py-3.5">
            <RowIcon><IClock size={19} /></RowIcon>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium leading-snug">{e.doors ? `Doors open at ${e.doors}` : `Starts at ${fmtTime(e.startsAt)}`}</span>
              <span className="block text-[13px] text-fg-3">{e.doors ? `Show starts ${fmtTime(e.startsAt)}` : fmtDate(e.startsAt, { weekday: "long", day: "numeric", month: "long" })}</span>
            </span>
          </div>
          {e.contact && (
            <div className="flex items-center gap-3.5 py-3.5">
              <RowIcon><IPhone size={19} /></RowIcon>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-snug">Questions? Call the organiser</span>
                <span className="mt-2 flex flex-wrap gap-2">
                  {e.contact.map((n) => (
                    <a key={n} href={`tel:${n.replace(/\s/g, "")}`} className="num rounded-full bg-white/[0.08] px-3.5 py-1.5 text-[13.5px] font-medium transition-colors hover:bg-white/15">{n}</a>
                  ))}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* OFFERS: same section as the home page's Welcome offer */}
        {e.offers && e.offers.length > 0 && (
          <Offers
            id="offers"
            className="mt-9"
            title="Offers for you"
            subtitle="On this event"
            eventOffers={e.offers}
            bookHref={e.seating === "reserved" ? `/events/${e.slug}/seats` : `/events/${e.slug}#tickets`}
          />
        )}

        {/* LINEUP */}
        <section className="mt-8" aria-labelledby="lineup">
          <h2 id="lineup" className="text-[19px] font-semibold tracking-[-0.02em]">Who&rsquo;s taking the stage</h2>
          <LineupCarousel artists={lineup} />
          {e.lineup?.length ? (
            <p className="mt-3 text-[13.5px] text-fg-3">
              More about{" "}
              {e.lineup.map((a, i) => (
                <span key={a.name}>{i > 0 && (i === e.lineup!.length - 1 ? " and " : ", ")}<Link href={`/performers/${toSlug(a.name)}`} className="text-fg-2 underline decoration-white/25 underline-offset-2 hover:text-white">{a.name}</Link></span>
              ))}
              {" "}· <Link href={`/whats-on/${toSlug(e.city)}`} className="text-fg-2 underline decoration-white/25 underline-offset-2 hover:text-white">What&rsquo;s on in {e.city}</Link>
            </p>
          ) : null}
        </section>

        {/* ABOUT */}
        <section className="mt-8" aria-labelledby="about">
          <h2 id="about" className="text-[19px] font-semibold tracking-[-0.02em]">About the event</h2>
          <div className="mt-2"><ReadMore lines={4}>{e.about ? (
            <div className="space-y-3">
              {e.about.map((b, i) => b.h ? (
                <p key={i} className="pt-1 text-[15px] font-semibold text-fg">{b.h}</p>
              ) : b.li ? (
                <ul key={i} className="list-disc space-y-1 pl-5 marker:text-fg-3">{b.li.map((t) => <li key={t}>{t}</li>)}</ul>
              ) : (
                <p key={i}>{b.p}</p>
              ))}
            </div>
          ) : e.description}</ReadMore></div>
          <div className="mt-4 flex flex-wrap gap-2">{e.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div>
          <div className="mt-5"><AvatarStack count={e.joined} /></div>
        </section>

        {/* GOOD TO KNOW */}
        <section className="mt-8" aria-labelledby="know">
          <h2 id="know" className="text-[19px] font-semibold tracking-[-0.02em]">Good to know</h2>
          <ul className="mt-3 space-y-3.5">
            {goodToKnow.map(([icon, text, note]) => (
              <li key={text} className="flex gap-3.5">
                <span className="mt-0.5 shrink-0 text-fg-2">{icon}</span>
                <span>
                  <span className="block text-[15px] leading-snug">{text}</span>
                  {note && <span className="block text-[13px] text-fg-3">{note}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {e.poster && (
          <section className="mt-8" aria-labelledby="programme">
            <h2 id="programme" className="text-[19px] font-semibold tracking-[-0.02em]">Programme</h2>
            <Photo id={e.poster} alt={`${e.title} programme poster with performers, date, venue and ticket prices`} w={1024} className="mt-3 w-full rounded-[22px]" />
          </section>
        )}

        {e.ticketArt && (
          <section className="mt-8" aria-labelledby="ticket-types">
            <h2 id="ticket-types" className="text-[19px] font-semibold tracking-[-0.02em]">Tickets</h2>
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

        {e.gallery.length > 0 && <section className="mt-8" aria-labelledby="gallery">
          <h2 id="gallery" className="text-[19px] font-semibold tracking-[-0.02em]">Gallery</h2>
          <div className="no-scrollbar -mx-5 mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 lg:mx-0 lg:scroll-px-0 lg:px-0">
            {e.gallery.map((g) => (
              <Photo key={g} id={g} alt={`${e.title} gallery photo`} w={600} h={460} className="aspect-[4/3] w-[64%] shrink-0 snap-start rounded-[22px] sm:w-[44%]" />
            ))}
          </div>
        </section>}

        <div className="mt-8">
          <BookingCard e={e} />
        </div>

        {e.seatPlanImage && (
          <section className="mt-8" aria-labelledby="seating">
            <h2 id="seating" className="text-[19px] font-semibold tracking-[-0.02em]">Seating plan</h2>
            <p className="mt-1 text-[13.5px] text-fg-3">{e.venue}. The stage is in front of row A.</p>
            <Photo id={e.seatPlanImage} alt={`${e.venue} seating plan`} w={1284} className="mt-3 w-full rounded-[22px] bg-white" />
          </section>
        )}

        {/* ORGANISER */}
        <section className="mt-8" aria-labelledby="organiser">
          <h2 id="organiser" className="text-[19px] font-semibold tracking-[-0.02em]">Organised by</h2>
          <div className="card mt-3 flex items-center gap-4 rounded-[22px] p-4">
            <Photo id={e.host.avatar} alt="" w={120} h={120} className="h-14 w-14 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[16px] font-semibold">
                <span className="truncate">{e.host.name}</span>
                {e.host.verified && <IVerified size={16} className="shrink-0 text-flame" />}
              </p>
              <p className="text-[13px] text-fg-3">{e.host.verified ? "Verified organiser" : "Organiser"} · {e.city}</p>
            </div>
            <div className="shrink-0 border-l border-white/[0.08] pl-4 text-right">
              <p className="num text-[18px] font-semibold leading-none">{e.joined}+</p>
              <p className="mt-1 text-[11.5px] text-fg-3">going</p>
            </div>
          </div>
        </section>

        {/* MORE */}
        <section className="mt-8" aria-labelledby="more">
          <h2 id="more" className="text-[19px] font-semibold tracking-[-0.02em]">More</h2>
          <details className="group card mt-3 rounded-[18px]">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <IShield size={19} className="text-fg-2" />
              <span className="flex-1 text-[15px] font-medium">Terms and conditions</span>
              <IChevronRight size={18} className="text-fg-3 transition-transform group-open:rotate-90" />
            </summary>
            <p className="px-4 pb-4 text-[14px] leading-relaxed text-fg-2">{e.terms} Prices include all fees. Sold by {e.host.name}.</p>
          </details>
        </section>
        <div className="h-8" />
      </div>

      <TicketCta event={e} fromPence={from} scarce={scarce && scarce.remaining < 30 ? `${scarce.remaining} ${scarce.name} left` : undefined} />
    </article>
  );
}

/** Small outlined circle holding a row's icon. */
function RowIcon({ children }: { children: React.ReactNode }) {
  return <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/[0.12] text-fg-2">{children}</span>;
}
