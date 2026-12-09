"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EVENTS, fmtDate, fmtTime } from "@/lib/data";
import { ICalendar, ITicket } from "./icons";

/** Commons photo, resized by Wikimedia (hot-linking is allowed; credits are shown under the row). */
const photo = (file: string, w = 480) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`;
const filePage = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`;

/**
 * "Artists on tour in the UK": real announced UK shows, biggest names first, then the acts on
 * Brittix events. Dates, venues and tour names come from the official announcements linked on
 * each card; times are only shown where the listing gives one. Photos are openly licensed
 * Wikimedia Commons images, credited under the row; Brittix acts use their event poster.
 */
type Artist = {
  name: string;
  genre: string;
  tour: string;
  /** ISO date; `time` says whether the listing gives a start time. */
  show: string;
  time?: boolean;
  venue: string;
  city: string;
  hue: string;
  /** Commons file and its credit. */
  file?: string;
  by?: string;
  licence?: string;
  /** Local photo for acts on Brittix events. */
  img?: string;
  /** Where the date comes from (external), or the Brittix event page. */
  source?: string;
  href?: string;
  pos?: string;
};

// Ordered by fan base, biggest first.
const STARS: Artist[] = [
  { name: "Harry Styles", genre: "Pop", tour: "Together, Together Tour", show: "2027-08-25T12:00:00Z", venue: "Wembley Stadium", city: "London", file: "HarryStylesWembley170623_(65_of_93)_(52982678051)_(cropped_2).jpg", by: "Raph_PH", licence: "CC BY 2.0", source: "https://discover.ticketmaster.co.uk/news/harry-styles-announces-2027-uk-tour-dates-80131/", hue: "from-[#7b2ff7] to-[#f012b4]" },
  { name: "Shreya Ghoshal", genre: "Bollywood · Playback", tour: "The Unstoppable Tour", show: "2027-06-04T17:30:00Z", time: true, venue: "The O2", city: "London", file: "Shreya_Ghoshal_Behindwoods_Gold_Icons_Awards_2023_(cropped).jpg", by: "Behindwoods", licence: "CC BY-SA 3.0", source: "https://www.theo2.co.uk/events/detail/shreya-ghoshal", hue: "from-[#f012b4] to-[#ff9a5e]" },
  { name: "Foo Fighters", genre: "Rock", tour: "2027 Stadium Tour", show: "2027-09-09T12:00:00Z", venue: "Wembley Stadium", city: "London", file: "FoosDublin210819-6_(48620330261)_(cropped).jpg", by: "Raph_PH", licence: "CC BY 2.0", source: "https://www.popscoop.org/2026/11/16/foo-fighters-announce-major-2027-uk-and-european-tour-including-two-wembley-stadium-shows/", hue: "from-[#2f8cff] to-[#7b2ff7]" },
  { name: "Udit Narayan", genre: "Bollywood · Playback", tour: "Live in London", show: "2026-12-20T12:00:00Z", venue: "OVO Arena Wembley", city: "London", file: "Udit-Narayan-2019.jpg", by: "Bollywood Hungama", licence: "CC BY-SA 3.0", source: "https://www.bandsintown.com/a/67484-udit-narayan", hue: "from-[#ff9a5e] to-[#f012b4]", pos: "object-[50%_30%]" },
  { name: "Jubin Nautiyal", genre: "Bollywood · Pop", tour: "Live in London", show: "2026-12-13T12:00:00Z", venue: "OVO Arena Wembley", city: "London", file: "Jubin_Nauityal_at_the_Good_Homes_Awards_2015.jpg", by: "Bollywood Hungama", licence: "CC BY 3.0", source: "https://www.ovoarena.co.uk/events/detail/jubin-nautiyal-1", hue: "from-[#14b8a6] to-[#2f8cff]" },
  { name: "Sam Fender", genre: "Indie rock", tour: "Proper Massive Stadium Tour", show: "2027-06-18T12:00:00Z", venue: "Wembley Stadium", city: "London", file: "Boardmaster21_(67)_(51386236113)_(cropped)_2.jpg", by: "Raph_PH", licence: "CC BY 2.0", source: "https://www.musicweek.com/live/read/sam-fender-to-play-2027-stadium-tour-including-wembley-dates-with-album-pre-orders-now-open/095303", hue: "from-[#7b2ff7] to-[#2f8cff]" },
];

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
        img: l.photo,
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
        {ARTISTS.map((a) => {
          const on = !!saved[a.name];
          return (
            <li key={a.name} className="relative w-[78%] shrink-0 snap-start pt-[52px] sm:w-[270px]">
              {/* avatar: gradient ring breaking through the card's top edge */}
              <span className={`absolute left-1/2 top-0 z-10 grid h-[104px] w-[104px] -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br p-[3px] ${a.hue}`}>
                <span className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-ink-2">
                  <span className={`bg-gradient-to-br bg-clip-text text-[34px] font-bold tracking-[-0.04em] text-transparent ${a.hue}`}>{initials(a.name)}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.img ?? photo(a.file!)} alt={a.name} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover ${a.pos ?? "object-[50%_20%]"}`} />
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

      <p className="mt-4 text-[11px] leading-relaxed text-fg-3">
        Dates from each official announcement; check with the seller before you buy. Photos from Wikimedia Commons:{" "}
        {STARS.map((a, i) => (
          <span key={a.name}>
            {i > 0 && " · "}
            <a href={filePage(a.file!)} target="_blank" rel="noopener noreferrer" data-no-transition="true" className="underline decoration-white/25 underline-offset-2 hover:text-fg-2">
              {a.name}
            </a>{" "}
            by {a.by} ({a.licence})
          </span>
        ))}
        . {OURS.length > 0 && "Brittix acts: photos from their event poster."}
      </p>
    </section>
  );
}
