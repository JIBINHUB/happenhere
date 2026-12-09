"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EVENTS, fmtDate, fmtTime } from "@/lib/data";
import { ICalendar, ITicket } from "./icons";

import { STARS, type Artist } from "@/lib/artists";

// Acts on Brittix events, after the big names. The headliner leads.
const HUES = ["from-[#f012b4] to-[#7b2ff7]", "from-[#ff9a5e] to-[#f012b4]", "from-[#2f8cff] to-[#14b8a6]"];
const OURS: Artist[] = EVENTS.filter((e) => e.onSale && e.lineup?.some((l) => l.photo?.startsWith("/events/")))
  .flatMap((e) =>
    [...(e.lineup ?? [])]
      .sort((a, b) => (a.role === "Playback singer" ? -1 : b.role === "Playback singer" ? 1 : 0))
      .map((l, i) => ({
        name: l.name,
        genre: l.role ?? "Live act",
        tour: e.title,
        show: e.startsAt,
        time: true,
        venue: e.venue,
        city: e.city,
        img: l.photo?.replace(/^\/events\/[^/]+\/lineup-(.+)\.jpg$/, "/artists/$1.webp"),
        href: `/events/${e.slug}`,
        hue: HUES[i % HUES.length],
      })),
  );

const ARTISTS = [...STARS, ...OURS];

const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function Artists() {
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("bx.artists") ?? "{}"));
    } catch {}
  }, []);
  const toggle = (name: string) =>
    setSaved((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      try { localStorage.setItem("bx.artists", JSON.stringify(next)); } catch {}
      return next;
    });

  return (
    <section aria-labelledby="artists-title" className="mt-14">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="artists-title" className="text-[22px] font-bold leading-tight tracking-[-0.03em] md:text-[28px]">
            Artists on <span className="accent">tour in the UK</span>
          </h2>
          <p className="mt-1 text-[13.5px] text-fg-3">Big names and our own stars, live in the UK. Follow an act to hear when tickets drop.</p>
        </div>
      </div>

      <ul className="edge-fade no-scrollbar -mx-5 mt-14 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 md:mx-0 md:scroll-px-0 md:px-0">
        {ARTISTS.map((a, i) => {
          const on = !!saved[a.name];
          return (
            <li key={a.name} className="relative w-[78%] shrink-0 snap-start pt-[52px] sm:w-[270px]">
              {/* avatar: gradient ring breaking through the card's top edge */}
              <span className={`absolute left-1/2 top-0 z-10 grid h-[104px] w-[104px] -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br p-[3px] ${a.hue}`}>
                <span className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-ink-2">
                  <span className={`bg-gradient-to-br bg-clip-text text-[34px] font-bold tracking-[-0.04em] text-transparent ${a.hue}`}>{initials(a.name)}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.img} alt={a.name} width={320} height={320} loading={i < 3 ? "eager" : "lazy"} fetchPriority={i < 2 ? "high" : "auto"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                </span>
              </span>
              <button
                type="button"
                onClick={() => toggle(a.name)}
                aria-pressed={on}
                aria-label={on ? `Stop following ${a.name}` : `Follow ${a.name}`}
                className={`liquid-glass absolute right-3 top-[40px] z-10 grid h-10 w-10 place-items-center rounded-full ${on ? "text-white" : "text-white/85"}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6.5 3.8h11a1 1 0 0 1 1 1V20L12 16l-6.5 4V4.8a1 1 0 0 1 1-1z" />
                </svg>
              </button>

              <div className="glass-frame rounded-[26px] px-5 pb-5 pt-[64px] text-center">
                <h3 className="text-[21px] font-semibold tracking-[-0.025em]">{a.name}</h3>
                <p className="mt-0.5 text-[13.5px] text-fg-3">{a.genre}</p>
                <p className="mx-auto mt-3 flex w-fit max-w-full items-center gap-1.5 rounded-full bg-white/8 px-3 py-1 text-[12px] text-fg-2">
                  <ITicket size={13} className="shrink-0" /> <span className="truncate">{a.tour}</span>
                </p>
                <div className="my-4 border-t border-dashed border-white/15" />
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-fg-3">{a.href ? "On Brittix" : "Next UK show"}</p>
                <p className="num mt-1.5 flex items-center justify-center gap-1.5 text-[15px] font-medium">
                  <ICalendar size={15} className="text-[#bda4ff]" />
                  {fmtDate(a.show, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                  {a.time && <>, {fmtTime(a.show)}</>}
                </p>
                <p className="mt-1 truncate text-[13px] text-fg-2">
                  {a.venue}, {a.city}
                </p>
                {a.href ? (
                  <Link href={a.href} className="mt-3.5 inline-block rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-ink">
                    Get tickets
                  </Link>
                ) : (
                  <a href={a.source} target="_blank" rel="noopener noreferrer" data-no-transition="true" className="mt-3.5 inline-block border-b border-dashed border-white/50 pb-0.5 text-[12.5px] font-medium text-fg-2 hover:text-white">
                    Official announcement
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>

    </section>
  );
}
