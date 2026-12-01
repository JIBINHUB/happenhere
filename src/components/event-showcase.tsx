"use client";

/**
 * Home showcase: a centre-focused poster carousel (side posters shrink and dim), your city first,
 * with editorial type underneath: counter, category line, big title, date/time/venue row, Get tickets.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { fromPrice } from "./event-card";
import { IArrowRight, IChevronLeft, IPin } from "./icons";

const pad = (n: number) => String(n).padStart(2, "0");
const age = (rule: string) => {
  const a = rule.split(" ")[0];
  return a === "All" ? "All ages" : a;
};

export function EventShowcase({ match }: { match: (e: EventItem) => boolean }) {
  const [city, setCity] = useState("London");
  const [active, setActive] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    try {
      const c = localStorage.getItem("hh.city");
      if (c) setCity(c);
    } catch {}
    const on = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("hh:city", on);
    return () => window.removeEventListener("hh:city", on);
  }, []);

  const pool = useMemo(() => EVENTS.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [match]);

  const events = useMemo(() => {
    const local = pool.filter((e) => e.city === city);
    return [...local, ...pool.filter((e) => e.city !== city)];
  }, [pool, city]);

  // Back to the first poster whenever the list changes
  useEffect(() => {
    setActive(0);
    scroller.current?.scrollTo({ left: 0 });
  }, [events]);

  const go = (i: number) => {
    const sc = scroller.current;
    const el = sc?.children[i] as HTMLElement | undefined;
    if (!sc || !el) return;
    sc.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - sc.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
    setActive(i);
  };
  const onScroll = () => {
    const sc = scroller.current;
    if (!sc) return;
    const mid = sc.scrollLeft + sc.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    Array.from(sc.children).forEach((c, i) => {
      const el = c as HTMLElement;
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
      if (d < dist) [best, dist] = [i, d];
    });
    setActive(best);
  };

  const e = events[Math.min(active, events.length - 1)];
  if (!e) return <p className="py-10 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>;

  const from = fromPrice(e);

  return (
    <div className="mx-auto max-w-[820px]">
      {/* POSTERS */}
      <div className="min-w-0">
        <div className="relative">
          <div
            ref={scroller}
            onScroll={onScroll}
            role="listbox"
            aria-label="Events showing"
            className="no-scrollbar -mx-5 flex snap-x snap-mandatory items-center gap-3 overflow-x-auto px-[calc(50%-105px)] py-4 md:mx-0 md:px-[calc(50%-125px)]"
          >
            {events.map((x, i) => {
              const on = i === active;
              return (
                <motion.button
                  key={x.slug}
                  type="button"
                  role="option"
                  aria-selected={on}
                  aria-label={`${x.title}, ${fmtDate(x.startsAt, { day: "numeric", month: "long" })}`}
                  onClick={() => go(i)}
                  animate={{ scale: on ? 1 : 0.84, opacity: on ? 1 : 0.55 }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 30 }}
                  className={clsx(
                    "glass-frame relative aspect-[3/4.1] w-[210px] shrink-0 snap-center rounded-[30px] p-[6px] text-left md:w-[250px]",
                    on && "border-white/25",
                  )}
                >
                  <span className="relative block h-full overflow-hidden rounded-[24px]">
                    <Photo id={x.cover} alt="" w={520} h={720} className="absolute inset-0 h-full w-full" />
                    <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.2)_0%,transparent_35%,transparent_55%,rgb(0_0_0/.55)_100%)]" />

                    {/* number: glass chip with an outlined numeral */}
                    <span className="liquid-glass absolute left-2.5 top-2.5 flex h-11 items-center gap-1 rounded-full pl-3 pr-3.5">
                      <span className="num text-[24px] font-extrabold italic leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.4px_#fff]">{pad(i + 1)}</span>
                      <span className="num text-[10px] font-semibold text-white/60">/{pad(events.length)}</span>
                    </span>

                    {/* title plate */}
                    <span className="liquid-glass absolute inset-x-2.5 bottom-2.5 block rounded-[18px] px-3 py-2.5 text-white">
                      <span className="poster line-clamp-2 block text-[16px] md:text-[18px]">{x.title}</span>
                      <span className="num mt-1 flex items-center gap-1.5 text-[11px] text-white/70">
                        {fmtDate(x.startsAt, { day: "numeric", month: "short" })}
                        <span className="h-1 w-1 rounded-full bg-white/50" />
                        {x.city}
                      </span>
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </div>
          {/* desktop arrows */}
          <button type="button" aria-label="Previous event" onClick={() => go(Math.max(0, active - 1))} disabled={active === 0} className="glass absolute left-1 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 mouse-only">
            <IChevronLeft size={20} />
          </button>
          <button type="button" aria-label="Next event" onClick={() => go(Math.min(events.length - 1, active + 1))} disabled={active === events.length - 1} className="glass absolute right-1 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 mouse-only">
            <IChevronLeft size={20} className="rotate-180" />
          </button>
        </div>

        {/* counter */}
        <div className="num mt-5 flex items-center justify-center gap-3 text-[12px] text-fg-3">
          <span className="text-fg">{pad(active + 1)}</span>
          <span className="relative h-px w-16 bg-white/15">
            <motion.span className="absolute inset-y-0 left-0 bg-white" animate={{ width: `${((active + 1) / events.length) * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 30 }} />
          </span>
          <span>{pad(events.length)}</span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={e.slug}
            initial={{ opacity: 0, y: reduce ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -6 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 px-2 text-center"
            aria-live="polite"
          >
            <p className="flex items-center justify-center gap-3 text-[13px] text-fg-2">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-flame" />
                {e.category}
              </span>
              <span aria-hidden className="h-3.5 w-px bg-white/15" />
              <span className="flex items-center gap-1">
                <IPin size={14} className="text-fg-3" />
                {e.city}
              </span>
              <span aria-hidden className="h-3.5 w-px bg-white/15" />
              <span className="text-fg-3">{age(e.ageRule)}</span>
            </p>
            <h3 className="mx-auto mt-3 max-w-[640px] text-[34px] font-semibold leading-[1] tracking-[-0.045em] md:text-[50px]">
              {e.title}
              {e.subtitle && <span className="block text-fg-3">{e.subtitle}</span>}
            </h3>

            <dl className="mx-auto mt-6 flex max-w-[560px] items-stretch justify-center divide-x divide-white/10 border-y border-white/10">
              {[
                ["Date", fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })],
                ["Time", fmtTime(e.startsAt)],
                ["Venue", e.venue],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0 flex-1 px-3 py-3.5">
                  <dt className="text-[10.5px] uppercase tracking-[0.16em] text-fg-3">{k}</dt>
                  <dd className="num mt-1 truncate text-[14px] font-medium md:text-[15px]">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex items-center justify-center gap-4">
              <Link href={`/events/${e.slug}`} className="group flex h-[52px] items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-semibold text-[#111] transition-transform active:scale-[0.97]">
                Get tickets
                <span className="grid h-10 w-10 place-items-center rounded-full bg-flame text-white transition-transform duration-300 group-hover:translate-x-0.5">
                  <IArrowRight size={18} />
                </span>
                <span className="sr-only">for {e.title}</span>
              </Link>
              <p className="text-left leading-tight">
                <span className="block text-[10.5px] uppercase tracking-[0.16em] text-fg-3">{from === 0 ? "Entry" : "From"}</span>
                <span className="num text-[20px] font-semibold tracking-[-0.02em]">{from === 0 ? "Free" : gbp(from)}</span>
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

    </div>
  );
}
