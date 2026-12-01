"use client";

/**
 * Booking-app style showcase: a centre-focused poster carousel (side posters shrink and dim),
 * the focused event's title + age badge, then a white booking sheet with a date strip,
 * city chips and a venue card whose ticket chips show availability on their left edge.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { fromPrice } from "./event-card";
import { IArrowRight, IChevronLeft, IHeart, IPin, IX } from "./icons";

const dayKey = (iso: string) => iso.slice(0, 10);
const age = (rule: string) => {
  const a = rule.split(" ")[0];
  return a === "All" ? "U" : a;
};
const initials = (venue: string) =>
  venue
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 3)
    .map((w) => w[0])
    .join("") || venue.slice(0, 2).toUpperCase();

export function EventShowcase({ match }: { match: (e: EventItem) => boolean }) {
  const [city, setCity] = useState("London");
  const [scope, setScope] = useState<"city" | "all">("all");
  const [active, setActive] = useState(0);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [tip, setTip] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    try {
      const c = localStorage.getItem("hh.city");
      if (c) setCity(c);
      setSaved(JSON.parse(localStorage.getItem("bx.venues") ?? "{}"));
      if (localStorage.getItem("bx.tip") === "0") setTip(false);
    } catch {}
    const on = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("hh:city", on);
    return () => window.removeEventListener("hh:city", on);
  }, []);

  const pool = useMemo(() => EVENTS.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [match]);
  const localCount = pool.filter((e) => e.city === city).length;
  // Changing city goes back to the full UK list (your city first)
  useEffect(() => setScope("all"), [city]);

  const events = useMemo(() => {
    const local = pool.filter((e) => e.city === city);
    return scope === "city" && local.length ? local : [...local, ...pool.filter((e) => e.city !== city)];
  }, [pool, city, scope]);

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

  const dates = Array.from(new Map(events.map((x, i) => [dayKey(x.startsAt), i])).entries()).sort(([a], [b]) => a.localeCompare(b));
  const from = fromPrice(e);
  const fav = saved[e.venue];
  const toggleFav = () => {
    const next = { ...saved, [e.venue]: !fav };
    setSaved(next);
    try { localStorage.setItem("bx.venues", JSON.stringify(next)); } catch {}
  };

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-start md:gap-8">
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
              {e.category} · {fmtTime(e.startsAt)}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* BOOKING SHEET */}
      <div className="min-w-0 rounded-[30px] bg-white p-4 text-[#111] md:p-5">
        {/* dates */}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:-mx-5 md:px-5" role="tablist" aria-label="Dates">
          {dates.map(([d, i]) => {
            const on = dayKey(e.startsAt) === d;
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => go(i)}
                className={clsx(
                  "flex h-[66px] w-[58px] shrink-0 flex-col items-center justify-center rounded-[16px] border transition-colors",
                  on ? "border-flame bg-flame text-white shadow-[0_8px_20px_rgb(255_90_36/.35)]" : "border-black/10 hover:border-black/25",
                )}
              >
                <span className={clsx("text-[12px] font-medium uppercase", on ? "text-white/90" : "text-black/70")}>{fmtDate(d + "T12:00:00Z", { weekday: "short" })}</span>
                <span className="num text-[19px] font-medium leading-tight">{fmtDate(d + "T12:00:00Z", { day: "numeric" })}</span>
              </button>
            );
          })}
        </div>

        {/* city chips */}
        <div className="no-scrollbar mt-3.5 flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => localCount && setScope("city")}
            aria-pressed={scope === "city"}
            disabled={!localCount}
            className={clsx("flex h-10 shrink-0 items-center gap-1.5 rounded-[12px] border px-3.5 text-[14.5px] transition-colors disabled:opacity-40", scope === "city" ? "border-flame bg-flame text-white" : "border-black/12 text-black/80")}
          >
            <IPin size={16} /> {city}
          </button>
          <button type="button" onClick={() => setScope("all")} aria-pressed={scope === "all"} className={clsx("h-10 shrink-0 rounded-[12px] border px-3.5 text-[14.5px] transition-colors", scope === "all" ? "border-flame bg-flame text-white" : "border-black/12 text-black/80")}>
            All UK
          </button>
          <span className="flex h-10 shrink-0 items-center rounded-[12px] border border-black/12 px-3.5 text-[14.5px] text-black/60">
            {e.seating === "reserved" ? "Reserved seats" : "General admission"}
          </span>
        </div>

        {/* venue card */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={e.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-4 rounded-[20px] border border-black/8 p-3.5 shadow-[0_6px_20px_rgb(0_0_0/.06)]">
            <div className="flex items-start gap-3">
              <span className="w-11 shrink-0 pt-0.5 text-[20px] font-extrabold italic leading-none tracking-[-0.06em] text-[#f2a33a]">{initials(e.venue)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-medium">
                  {e.venue}, {e.city}
                </p>
                <p className="num truncate text-[12.5px] text-black/50">
                  {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {e.ageRule}
                </p>
              </div>
              <button type="button" onClick={toggleFav} aria-pressed={!!fav} aria-label={fav ? `Remove ${e.venue} from favourites` : `Save ${e.venue} as a favourite`} className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors", fav ? "text-flame" : "text-black/80")}>
                <IHeart size={24} filled={fav} />
              </button>
            </div>

            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tickets">
              {e.tiers.map((t) => {
                const sold = t.remaining === 0;
                const low = !sold && t.remaining <= 30;
                return (
                  <li key={t.id} className="relative">
                    <Link
                      href={sold ? "#" : `/events/${e.slug}`}
                      aria-disabled={sold}
                      aria-label={`${t.name}, ${t.pricePence ? gbp(t.pricePence) : "Free"}${sold ? ", sold out" : low ? ", selling fast" : ""}`}
                      className={clsx(
                        "num flex h-10 items-center overflow-hidden rounded-[10px] bg-[#111] pr-3 text-[13px] text-white transition-transform active:scale-95",
                        sold && "pointer-events-none opacity-35 line-through",
                      )}
                    >
                      <span className={clsx("mr-2.5 h-full w-[5px]", sold ? "bg-white/30" : low ? "bg-[#f2c230]" : "bg-[#34c759]")} />
                      {fmtTime(e.startsAt)} · {t.name} · {t.pricePence ? gbp(t.pricePence) : "Free"}
                    </Link>
                    {low && <span aria-hidden className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full border-2 border-white bg-flame" />}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2.5 flex items-center gap-3 text-[11px] text-black/45">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#34c759]" /> Available</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#f2c230]" /> Selling fast</span>
            </p>
          </motion.div>
        </AnimatePresence>

        <Link href={`/events/${e.slug}`} className="group mt-4 flex h-14 items-center justify-center gap-2 rounded-full bg-flame text-[16px] font-semibold text-white shadow-[0_10px_26px_rgb(255_90_36/.4)] transition-colors hover:bg-flame-2">
          Book now · <span className="num">{from === 0 ? "Free" : `from ${gbp(from)}`}</span>
          <IArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
        </Link>

        {tip && (
          <p className="mt-3 flex items-center justify-between gap-3 border-t border-black/8 pt-3 text-[13px] text-black/75">
            <span className="flex items-center gap-1.5">
              Save favourite venues by tapping the <IHeart size={16} />
            </span>
            <button
              type="button"
              aria-label="Dismiss tip"
              onClick={() => {
                setTip(false);
                try { localStorage.setItem("bx.tip", "0"); } catch {}
              }}
              className="grid h-6 w-6 place-items-center rounded-full bg-black/5"
            >
              <IX size={12} />
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
