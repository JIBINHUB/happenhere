"use client";

/**
 * Home showcase: a centre-focused poster carousel (side posters shrink and dim), your city first,
 * with the focused event's title, age badge and a Get tickets button underneath.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { fromPrice } from "./event-card";
import { IArrowRight, IChevronLeft } from "./icons";

const age = (rule: string) => {
  const a = rule.split(" ")[0];
  return a === "All" ? "U" : a;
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
            className="no-scrollbar -mx-5 flex snap-x snap-mandatory items-center gap-3 overflow-x-auto px-[calc(50%-100px)] py-3 md:mx-0 md:px-[calc(50%-120px)]"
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
                    "relative aspect-[3/4.1] w-[200px] shrink-0 snap-center overflow-hidden rounded-[26px] text-left md:w-[240px]",
                    on ? "shadow-[0_18px_50px_rgb(255_90_36/.35)] ring-2 ring-flame" : "ring-1 ring-white/10",
                  )}
                >
                  <Photo id={x.cover} alt="" w={520} h={720} className="absolute inset-0 h-full w-full" />
                  <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.15)_0%,transparent_40%,rgb(0_0_0/.8)_100%)]" />
                  <span className="absolute left-3.5 top-2 text-[40px] font-extrabold italic leading-none text-white [text-shadow:0_2px_12px_rgb(0_0_0/.5)]">{i + 1}</span>
                  <span className="poster absolute inset-x-3 bottom-3.5 line-clamp-3 text-center text-[21px] text-white md:text-[25px]">{x.title}</span>
                </motion.button>
              );
            })}
          </div>
          {/* desktop arrows */}
          <button type="button" aria-label="Previous event" onClick={() => go(Math.max(0, active - 1))} disabled={active === 0} className="glass absolute left-1 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 md:grid">
            <IChevronLeft size={20} />
          </button>
          <button type="button" aria-label="Next event" onClick={() => go(Math.min(events.length - 1, active + 1))} disabled={active === events.length - 1} className="glass absolute right-1 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 md:grid">
            <IChevronLeft size={20} className="rotate-180" />
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={e.slug} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="mt-3 px-2 text-center">
            <p className="text-[17px] font-semibold leading-snug tracking-[-0.02em] md:text-[19px]">
              {e.title}
              {e.subtitle ? ` – ${e.subtitle}` : ""}
              <span className="num ml-2 inline-grid h-6 min-w-6 place-items-center rounded-[6px] bg-[#f2a33a] px-1 align-[2px] text-[12px] font-bold text-white">{age(e.ageRule)}</span>
            </p>
            <p className="num mt-1 text-[13.5px] text-fg-3">
              {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(e.startsAt)} · {e.venue}, {e.city}
            </p>
            <Link href={`/events/${e.slug}`} className="group mx-auto mt-4 flex h-12 w-full max-w-[320px] items-center justify-center gap-2 rounded-full bg-flame text-[15px] font-semibold text-white shadow-[0_10px_26px_rgb(255_90_36/.35)] transition-colors hover:bg-flame-2">
              Get tickets · <span className="num">{from === 0 ? "Free" : `from ${gbp(from)}`}</span>
              <IArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>

    </div>
  );
}
