"use client";

/** Commons photo, resized by Wikimedia (hot-linking is allowed; credits are shown under the row). */
const photo = (file: string, w = 320) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`;
const filePage = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`;

/**
 * "Artists on tour": a swipeable row. Each card has a monogram avatar in a gradient ring that
 * breaks through the top edge, a save button beside it, name, genre and home city, and the next
 * show. Names are real UK acts; tour dates and venues are illustrative (labelled Demo data).
 * Photos are openly licensed Wikimedia Commons images, credited under the row. No statistics are invented.
 */
import { useEffect, useState } from "react";
import { DemoBadge } from "./ui";
import { fmtDate, fmtTime } from "@/lib/data";
import { ICalendar, IPin } from "./icons";

const ARTISTS = [
  { name: "Dua Lipa", file: "Dua_Lipa-69798_(cropped).jpg", by: "Harald Krichel", licence: "CC BY-SA 4.0", genre: "Pop", home: "London", show: "2027-03-12T19:30:00Z", venue: "The O2", city: "London", hue: "from-[#7b2ff7] to-[#f012b4]" },
  { name: "Stormzy", file: "StormzyO2270322_(34_of_77)_(cropped).jpg", by: "Raph_PH", licence: "CC BY 2.0", genre: "Grime · Hip-hop", home: "London", show: "2027-03-20T19:00:00Z", venue: "Co-op Live", city: "Manchester", hue: "from-[#2f8cff] to-[#7b2ff7]" },
  { name: "Ed Sheeran", file: "Ed_Sheeran_2022_(3x4_crop).jpg", by: "Number 10", licence: "CC BY 2.0", genre: "Singer-songwriter", home: "Halifax", show: "2027-04-03T19:30:00Z", venue: "First Direct Arena", city: "Leeds", hue: "from-[#ff9a5e] to-[#f012b4]" },
  { name: "Arctic Monkeys", file: "Arctic_Monkeys_-_Orange_Stage_-_Roskilde_Festival_2014.jpg", by: "Bill Ebbesen", licence: "CC BY 3.0", genre: "Indie rock", home: "Sheffield", show: "2027-04-17T19:00:00Z", venue: "OVO Hydro", city: "Glasgow", hue: "from-[#14b8a6] to-[#2f8cff]" },
  { name: "RAYE", file: "Raye8888.jpg", by: "Genesis7777777", licence: "CC0", genre: "Soul · Pop", home: "London", show: "2027-05-01T19:30:00Z", venue: "Utilita Arena", city: "Birmingham", hue: "from-[#f012b4] to-[#ff9a5e]" },
  { name: "Central Cee", file: "Central_cee-5.jpg", by: "200izo", licence: "CC BY-SA 4.0", genre: "UK rap", home: "London", show: "2027-05-15T20:00:00Z", venue: "Utilita Arena", city: "Newcastle", hue: "from-[#7b2ff7] to-[#2f8cff]" },
  { name: "Little Simz", file: "SimbiAjikawo-TIFF2025-01-Cropped.png", by: "JoshPopov", licence: "CC BY 4.0", genre: "Hip-hop", home: "London", show: "2027-05-29T19:30:00Z", venue: "Bristol Beacon", city: "Bristol", hue: "from-[#ff9a5e] to-[#7b2ff7]" },
];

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
          <p className="mt-1 text-[13.5px] text-fg-3">Follow an act and we&apos;ll tell you when tickets drop.</p>
        </div>
        <DemoBadge className="shrink-0 whitespace-nowrap" />
      </div>

      <ul className="edge-fade no-scrollbar -mx-5 mt-14 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 md:mx-0 md:scroll-px-0 md:px-0">
        {ARTISTS.map((a) => {
          const on = !!saved[a.name];
          return (
            <li key={a.name} className="relative w-[78%] shrink-0 snap-start pt-[52px] sm:w-[270px]">
              {/* avatar: gradient ring breaking through the card's top edge */}
              <span className={`absolute left-1/2 top-0 z-10 grid h-[104px] w-[104px] -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br p-[3px] ${a.hue}`}>
                <span className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-[#131316]">
                  <span className={`bg-gradient-to-br bg-clip-text text-[34px] font-bold tracking-[-0.04em] text-transparent ${a.hue}`}>{initials(a.name)}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(a.file)} alt={a.name} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_20%]" />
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
                <p className="mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-white/8 px-3 py-1 text-[12px] text-fg-2">
                  <IPin size={13} /> From {a.home}
                </p>
                <div className="my-4 border-t border-dashed border-white/15" />
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-fg-3">Next UK show</p>
                <p className="num mt-1.5 flex items-center justify-center gap-1.5 text-[15px] font-medium">
                  <ICalendar size={15} className="text-[#bda4ff]" />
                  {fmtDate(a.show, { weekday: "short", day: "numeric", month: "short" })}, {fmtTime(a.show)}
                </p>
                <p className="mt-1 truncate text-[13px] text-fg-2">
                  {a.venue}, {a.city}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[11px] leading-relaxed text-fg-3">
        Photos from Wikimedia Commons:{" "}
        {ARTISTS.map((a, i) => (
          <span key={a.name}>
            {i > 0 && " · "}
            <a href={filePage(a.file)} target="_blank" rel="noopener noreferrer" data-no-transition="true" className="underline decoration-white/25 underline-offset-2 hover:text-fg-2">
              {a.name}
            </a>{" "}
            by {a.by} ({a.licence})
          </span>
        ))}
        .
      </p>
    </section>
  );
}
