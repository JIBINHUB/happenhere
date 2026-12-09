"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ITicket, IParty, IChart, IMegaphone, IPound, ISpark } from "./icons";

/**
 * Brittix offers: a big silvery heading with a tilted discount-ticket mark, then swipeable offer
 * cards — each a dark tint of the brand colours, a lead line, a small note and a dashed
 * "View details" link. Copy is our own ads for Brittix features.
 */
export type OfferCard = {
  href: string;
  icon: (p: { size?: number; className?: string }) => React.ReactNode;
  lead: string;
  note: string;
  cta: string;
  tint: string;
  ring: string;
  glow: string;
};

/** The four card colours, in order: purple, pink, orange, blue. */
const TINTS = [
  { tint: "from-[#34205f] via-[#2a1a4d] to-[#17131f]", ring: "border-[#7b2ff7]/40", glow: "bg-[#7b2ff7]" },
  { tint: "from-[#5c1d46] via-[#3d1832] to-[#18121a]", ring: "border-[#f012b4]/35", glow: "bg-[#f012b4]" },
  { tint: "from-[#5a3220] via-[#3b2418] to-[#18141a]", ring: "border-[#ff9a5e]/35", glow: "bg-[#ff9a5e]" },
  { tint: "from-[#163a63] via-[#142b49] to-[#14151d]", ring: "border-[#2f8cff]/40", glow: "bg-[#2f8cff]" },
];

/** An event's own offers as cards in the home page style; each links to booking. */
function eventOfferCards(offers: { title: string; note: string }[], href: string): OfferCard[] {
  const icons = [ITicket, IPound, ISpark];
  return offers.map((o, i) => ({ href, icon: icons[i % icons.length], lead: o.title, note: o.note, cta: "Book now", ...TINTS[i % TINTS.length] }));
}

const OFFERS: OfferCard[] = [
  {
    href: "/discover",
    icon: ITicket,
    lead: "20% OFF up to £15",
    note: "Valid on your first booking",
    cta: "View details",
    tint: "from-[#34205f] via-[#2a1a4d] to-[#17131f]",
    ring: "border-[#7b2ff7]/40",
    glow: "bg-[#7b2ff7]",
  },
  {
    href: "/organise",
    icon: IChart,
    lead: "0% platform fee",
    note: "Sell tickets and keep every pound",
    cta: "Start selling",
    tint: "from-[#5c1d46] via-[#3d1832] to-[#18121a]",
    ring: "border-[#f012b4]/35",
    glow: "bg-[#f012b4]",
  },
  {
    href: "/host",
    icon: IParty,
    lead: "Host a party, free",
    note: "Invites, RSVPs and a countdown in 2 minutes",
    cta: "Start a party",
    tint: "from-[#5a3220] via-[#3b2418] to-[#18141a]",
    ring: "border-[#ff9a5e]/35",
    glow: "bg-[#ff9a5e]",
  },
  {
    href: "/make-it-happen",
    icon: IMegaphone,
    lead: "Ask for an event",
    note: "Request it, rally votes, let organisers offer",
    cta: "See requests",
    tint: "from-[#163a63] via-[#142b49] to-[#14151d]",
    ring: "border-[#2f8cff]/40",
    glow: "bg-[#2f8cff]",
  },
];

function OfferArt() {
  return (
    <svg viewBox="0 0 96 80" aria-hidden className="h-[64px] w-[77px] shrink-0 md:h-[80px] md:w-[96px]">
      <defs>
        <linearGradient id="offer-art" x1="10" y1="62" x2="84" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4258d8" />
          <stop offset="1" stopColor="#141446" />
        </linearGradient>
      </defs>
      <g transform="rotate(-18 48 42)">
        <path d="M12 26a6 6 0 0 1 6-6h60a6 6 0 0 1 6 6v7a7 7 0 0 0 0 14v7a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6v-7a7 7 0 0 0 0-14z" fill="url(#offer-art)" stroke="rgb(255 255 255 / .22)" strokeWidth="1.5" />
        <text x="48" y="52" textAnchor="middle" fontSize="30" fontWeight="800" fill="#f6c453" style={{ fontFamily: "var(--font-sans)" }}>%</text>
      </g>
      <path d="M78 6q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8z" fill="#fff" />
      <path d="M12 60q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6z" fill="#fff" opacity=".8" />
    </svg>
  );
}

export function Offers({ eventOffers, bookHref = "/discover", title = "Welcome offer", subtitle = "Exclusively for you", id = "offers-title", className = "mt-12" }: { eventOffers?: { title: string; note: string }[]; bookHref?: string; title?: string; subtitle?: string; id?: string; className?: string } = {}) {
  const items = eventOffers ? eventOfferCards(eventOffers, bookHref) : OFFERS;
  const sc = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  const go = (i: number) => {
    const el = sc.current;
    const c = el?.children[i] as HTMLElement | undefined;
    if (!el || !c) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: c.offsetLeft - 20, behavior: calm ? "auto" : "smooth" });
  };
  const onScroll = () => {
    const el = sc.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    const nearest = kids.map((c) => Math.abs(c.offsetLeft - 20 - el.scrollLeft));
    setActive(nearest.indexOf(Math.min(...nearest)));
  };

  return (
    <section aria-labelledby={id} className={className}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id={id} className="bg-[linear-gradient(180deg,#ffffff_30%,#c3ccff_100%)] bg-clip-text text-[30px] font-bold leading-[1.05] tracking-[-0.035em] text-transparent md:text-[42px]">
            {title}
          </h2>
          <p className="mt-1.5 text-[17px] text-white/75 md:text-[19px]">{subtitle}</p>
        </div>
        <OfferArt />
      </div>

      <ul
        ref={sc}
        onScroll={onScroll}
        aria-label="Offers"
        className="edge-fade no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:mx-0 md:scroll-px-0 md:px-0"
      >
        {items.map((o) => {
          const Icon = o.icon;
          return (
            <li key={o.lead} className="w-[80%] shrink-0 snap-start sm:w-[420px]">
              {/* every card is exactly the same size */}
              <Link
                href={o.href}
                className={`relative grid h-[140px] grid-cols-[auto_1fr] content-center items-center gap-x-4 gap-y-1 overflow-hidden rounded-[26px] border bg-gradient-to-br px-5 sm:h-[120px] sm:grid-cols-[auto_1fr_auto] ${o.tint} ${o.ring}`}
              >
                <span aria-hidden className={`absolute -left-6 -top-10 h-24 w-24 rounded-full opacity-30 blur-2xl ${o.glow}`} />
                <span className="relative row-span-2 grid h-14 w-14 shrink-0 place-items-center self-center rounded-[18px] bg-white/12 text-white sm:row-span-1">
                  <Icon size={28} />
                </span>
                <span className="relative min-w-0">
                  <span className="block truncate text-[19px] font-semibold leading-tight tracking-[-0.025em] text-white sm:text-[21px]">{o.lead}</span>
                  <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-white/70 sm:truncate sm:text-[13.5px]">{o.note}</span>
                </span>
                <span className="relative col-start-2 mt-1 w-fit border-b border-dashed border-white/70 pb-0.5 text-[14px] font-semibold text-white sm:col-start-3 sm:mt-0">{o.cta}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* slide dots (tap to jump) */}
      <div className="mt-4 flex justify-center gap-1.5 md:hidden">
        {items.map((o, i) => (
          <button key={o.lead} type="button" onClick={() => go(i)} aria-label={`Show offer ${i + 1}: ${o.lead}`} aria-current={i === active} className="grid h-5 place-items-center px-0.5">
            <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-white" : "w-1.5 bg-white/30"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}
