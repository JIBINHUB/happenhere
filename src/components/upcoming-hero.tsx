"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp, img } from "@/lib/data";
import { ArcCarousel, type ArcItem } from "./ui/arc-carousel";
import { fromPrice } from "./event-card";
import { IArrowRight, IPin } from "./icons";
import { motion } from "motion/react";

/** Home hero: upcoming events in the viewer's chosen city, on a spring arc. */
export function UpcomingHero({ match, filterKey = "all" }: { match?: (e: EventItem) => boolean; filterKey?: string } = {}) {
  const [city, setCity] = useState("London");

  useEffect(() => {
    try {
      const c = localStorage.getItem("hh.city");
      if (c) setCity(c);
    } catch {}
    const on = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("hh:city", on);
    return () => window.removeEventListener("hh:city", on);
  }, []);

  const { items, localCount, start } = useMemo(() => {
    const sorted = [...EVENTS].filter((e) => (match ? match(e) : true)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const local = sorted.filter((e) => e.city === city);
    const rest = sorted.filter((e) => e.city !== city);
    // Put your city's events in the centre of the arc, with other UK events either side
    const lead = local.length ? rest.slice(0, 2) : [];
    const ordered = [...lead, ...local, ...rest.slice(lead.length)];
    const start = local.length ? lead.length : Math.min(2, ordered.length - 1);
    const list: ArcItem[] = ordered.map((e) => {
      const from = fromPrice(e);
      return {
        id: e.slug,
        href: `/events/${e.slug}`,
        image: img(e.cover, 600, 840),
        eyebrow: `${e.category} · ${e.city}`,
        title: `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`,
        meta: `${fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · ${fmtTime(e.startsAt)}`,
        badge: from === 0 ? "Free" : `from ${gbp(from)}`,
      };
    });
    return { items: list, localCount: local.length, start };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, filterKey]);

  return (
    <section aria-labelledby="upcoming-title" className="relative">
      <p id="upcoming-title" className="text-center text-[13px] text-fg-2">
        {localCount > 0 ? (
          <>
            <span className="num font-semibold text-fg">{localCount}</span> upcoming in <span className="font-semibold text-fg">{city}</span>
            {localCount < items.length && <> · plus more across the UK</>}
          </>
        ) : (
          <>Nothing listed in {city} yet — here&apos;s what&apos;s on across the UK</>
        )}
      </p>

      <ArcCarousel
        key={`${city}-${filterKey}`}
        items={items}
        initialIndex={start}
        ariaLabel={`Upcoming events near ${city}`}
        className="mt-2"
        renderFocus={(it) => <FocusPanel item={it} />}
      />
    </section>
  );
}

/** Days until an event, computed on the client (avoids server/client clock mismatch). */
function useDaysAway(iso: string) {
  const [d, setD] = useState<number | null>(null);
  useEffect(() => {
    setD(Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5));
  }, [iso]);
  return d;
}

/** Focus panel: tilted tear-off calendar + word-by-word title + info chips. */
function FocusPanel({ item }: { item: ArcItem }) {
  const e = EVENTS.find((x) => x.slug === item.id)!;
  const days = useDaysAway(e.startsAt);
  const from = fromPrice(e);
  const words = `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`.split(" ");

  return (
    <div className="mx-auto flex max-w-[680px] flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
      {/* Tear-off calendar */}
      <motion.div
        initial={{ rotate: -14, y: 10, opacity: 0 }}
        animate={{ rotate: -5, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="relative w-[84px] shrink-0 overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_rgb(120_50_10/.18)] ring-1 ring-white"
        aria-hidden
      >
        <div className="bg-gradient-to-br from-[#ffa15c] to-[#ff6a1f] py-1.5 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-white">
          {fmtDate(e.startsAt, { month: "short" })}
        </div>
        <div className="flex flex-col items-center py-2">
          <span className="num text-[34px] font-bold leading-none tracking-[-0.04em]">{fmtDate(e.startsAt, { day: "numeric" })}</span>
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-3">{fmtDate(e.startsAt, { weekday: "short" })}</span>
        </div>
        {/* perforation */}
        <span className="absolute inset-x-2 top-[29px] border-t border-dashed border-white/70" />
      </motion.div>

      <div className="min-w-0">
        {/* Gig-poster sticker */}
        <motion.span
          initial={{ rotate: 6, scale: 0.6, opacity: 0 }}
          animate={{ rotate: -3, scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 14 }}
          className="inline-block rounded-[7px] bg-[#16110e] px-2.5 py-[3px] text-[11.5px] font-bold uppercase tracking-[0.16em] text-white shadow-[3px_3px_0_var(--color-flame)]"
        >
          {e.category}
        </motion.span>
        <h2 className="mt-2 text-[24px] font-semibold leading-[1.1] tracking-[-0.035em] md:text-[30px]">
          {words.map((w, k) => (
            <motion.span
              key={k}
              className="mr-[0.25em] inline-block"
              initial={{ y: "60%", opacity: 0, filter: "blur(6px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.5, delay: 0.06 * k, ease: [0.22, 1, 0.36, 1] }}
            >
              {w}
            </motion.span>
          ))}
        </h2>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
          <span className="soft-btn flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px]">
            <IPin size={14} className="text-flame" /> {e.venue}, {e.city}
          </span>
          <span className="num soft-btn rounded-full px-3 py-1.5 text-[12.5px]">{fmtTime(e.startsAt)}</span>
          {days !== null && days >= 0 && (
            <span className="num rounded-full bg-[#16110e] px-3 py-1.5 text-[12.5px] text-white">
              {days === 0 ? "Today" : days === 1 ? "Tomorrow" : `in ${days} days`}
            </span>
          )}
          <Link href={item.href} className="group flex h-[34px] items-center gap-1.5 rounded-full bg-flame pl-3.5 pr-1 text-[12.5px] font-semibold text-white shadow-[0_8px_20px_rgb(255_106_31/.35)]">
            <span className="num">{from === 0 ? "Free" : `from ${gbp(from)}`}</span>
            <span className="grid h-[26px] w-[26px] place-items-center rounded-full bg-white text-black transition-transform group-hover:translate-x-0.5">
              <IArrowRight size={13} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
