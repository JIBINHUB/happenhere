"use client";

/**
 * "Now showing": an editorial split. Big type for the focused event on one side,
 * a fanned deck of poster cards on the other. The front card can be swiped or
 * stepped with the arrows (or arrow keys); it advances on its own and pauses on hover/focus.
 * Your city's events come first.
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { fromPrice } from "./event-card";
import { IArrowRight, IChevronLeft } from "./icons";

const STEP_MS = 7000;
const pad = (n: number) => String(n).padStart(2, "0");
const age = (rule: string) => {
  const a = rule.split(" ")[0];
  return a === "All" ? "All ages" : a;
};

export function EventShowcase({ match }: { match: (e: EventItem) => boolean }) {
  const [city, setCity] = useState("London");
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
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

  const events = useMemo(() => {
    const pool = EVENTS.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return [...pool.filter((e) => e.city === city), ...pool.filter((e) => e.city !== city)];
  }, [match, city]);
  const n = events.length;

  useEffect(() => setActive(0), [events]);

  const step = (d: number) => setActive((a) => (a + d + n) % n);

  useEffect(() => {
    if (paused || reduce || n < 2) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % n), STEP_MS);
    return () => clearTimeout(t);
  }, [active, paused, reduce, n]);

  const e = events[Math.min(active, n - 1)];
  if (!e) return <p className="py-16 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>;
  const from = fromPrice(e);

  return (
    <div
      className="grid grid-cols-1 items-center gap-8 outline-none md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-14"
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Now showing"
      onKeyDown={(k) => {
        if (k.key === "ArrowRight") step(1);
        if (k.key === "ArrowLeft") step(-1);
      }}
      onPointerEnter={(p) => p.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* POSTER DECK */}
      <div className="relative mx-auto w-full max-w-[420px] md:order-2 md:mx-0 md:justify-self-end">
        <div className="relative aspect-[4/5] w-[calc(100%-52px)]">
          {events.map((x, i) => {
            const d = (i - active + n) % n;
            const front = d === 0;
            const shown = d <= 2;
            return (
              <motion.div
                key={x.slug}
                className="absolute inset-0 overflow-hidden rounded-[28px] bg-ink-3 shadow-[0_30px_60px_-20px_rgb(0_0_0/.8)] ring-1 ring-white/10"
                style={{ zIndex: n - d, transformOrigin: "50% 100%" }}
                initial={false}
                animate={{
                  x: shown ? d * 26 : 60,
                  scale: shown ? 1 - d * 0.06 : 0.8,
                  rotate: shown ? d * 3 : 6,
                  opacity: shown ? 1 - d * 0.28 : 0,
                }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 }}
                drag={front && n > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.55}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70) step(1);
                  else if (info.offset.x > 70) step(-1);
                }}
                aria-hidden={!front}
              >
                <Photo id={x.cover} alt={front ? `${x.title} poster` : ""} w={760} h={950} className="pointer-events-none h-full w-full select-none" />
                <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(0_0_0/.55)_100%)]" />
                <span className="absolute left-4 top-4 flex flex-col items-center rounded-[14px] border border-white/20 bg-black/35 px-2.5 py-1.5 text-white backdrop-blur-md">
                  <span className="num text-[20px] font-semibold leading-none">{fmtDate(x.startsAt, { day: "numeric" })}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">{fmtDate(x.startsAt, { month: "short" })}</span>
                </span>
                {x.city === city && (
                  <span className="absolute right-4 top-4 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111]">In {city}</span>
                )}
                {front && <span className="absolute bottom-4 left-4 text-[12px] font-medium text-white/80">{x.venue}</span>}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* DETAILS */}
      <div className="min-w-0 md:order-1">
        {/* counter + progress */}
        <div className="num flex items-center gap-3 text-[13px] text-fg-3">
          <span className="text-fg">{pad(active + 1)}</span>
          <span className="relative h-px w-24 overflow-hidden bg-white/15">
            <motion.span
              key={`${active}-${paused}`}
              className="absolute inset-0 origin-left bg-white"
              initial={{ scaleX: paused || reduce ? 1 : 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: paused || reduce ? 0 : STEP_MS / 1000, ease: "linear" }}
            />
          </span>
          <span>{pad(n)}</span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={e.slug}
            initial={{ opacity: 0, y: reduce ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            aria-live="polite"
          >
            <p className="mt-7 flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[0.16em] text-fg-3">
              {e.category} · {e.city}
              <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10.5px] tracking-[0.08em] text-fg-2">{age(e.ageRule)}</span>
            </p>
            <h3 className="mt-3 text-[38px] font-semibold leading-[0.98] tracking-[-0.045em] md:text-[56px]">
              {e.title}
              {e.subtitle && <span className="block text-fg-3">{e.subtitle}</span>}
            </h3>

            <dl className="mt-8 grid grid-cols-3 border-y border-white/10">
              {[
                ["Date", fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })],
                ["Time", fmtTime(e.startsAt)],
                ["From", from === 0 ? "Free" : gbp(from)],
              ].map(([k, v], i) => (
                <div key={k} className={i ? "border-l border-white/10 py-4 pl-4" : "py-4 pr-4"}>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-fg-3">{k}</dt>
                  <dd className="num mt-1 truncate text-[15px] font-medium md:text-[16px]">{v}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center gap-3">
          <Link
            href={`/events/${e.slug}`}
            className="group flex h-[52px] items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-semibold text-[#111] transition-transform active:scale-[0.97]"
          >
            Get tickets
            <span className="grid h-10 w-10 place-items-center rounded-full bg-flame text-white transition-transform duration-300 group-hover:translate-x-0.5">
              <IArrowRight size={18} />
            </span>
            <span className="sr-only">for {e.title}</span>
          </Link>
          {n > 1 && (
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={() => step(-1)} aria-label="Previous event" className="grid h-[52px] w-[52px] place-items-center rounded-full border border-white/20 transition-colors hover:bg-white/10">
                <IChevronLeft size={20} />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next event" className="grid h-[52px] w-[52px] place-items-center rounded-full border border-white/20 transition-colors hover:bg-white/10">
                <IChevronLeft size={20} className="rotate-180" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
