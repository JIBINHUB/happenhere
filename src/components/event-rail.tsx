"use client";

/**
 * Home event rows.
 * - EventGrid: poster-first grid — tall poster in a glass frame with a save heart, then date,
 *   title, venue and starting price underneath. Your city first.
 * - PopularRow: the most-joined events as a centred spotlight carousel — one large poster, its
 *   details and Book tickets underneath, dots below. Swipe on touch, arrows with a mouse.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { fromPrice } from "./event-card";
import { Photo } from "./ui";
import { IChevronLeft, IHeart } from "./icons";
import { STATUS } from "./stories";

const isLive = (e: EventItem) => !!STATUS[EVENTS.indexOf(e)]?.startsWith("Live");

function useCity() {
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
  return city;
}

export function EventGrid({ match }: { match: (e: EventItem) => boolean }) {
  const city = useCity();
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("bx.saved") ?? "{}"));
    } catch {}
  }, []);

  const events = useMemo(() => {
    const pool = EVENTS.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return [...pool.filter((e) => e.city === city), ...pool.filter((e) => e.city !== city)];
  }, [match, city]);

  const toggle = (slug: string) =>
    setSaved((prev) => {
      const next = { ...prev, [slug]: !prev[slug] };
      try { localStorage.setItem("bx.saved", JSON.stringify(next)); } catch {}
      return next;
    });

  if (!events.length) return <p className="py-14 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>;

  return (
    <ul aria-label="Events on sale" className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      {events.map((e) => {
        const on = !!saved[e.slug];
        const from = fromPrice(e);
        const title = `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`;
        return (
          <li key={e.slug} className="glass-frame group relative flex min-w-0 flex-col rounded-[22px] p-1.5 transition-transform duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[17px] bg-[#1c1c1f]">
              <Photo id={e.cover} alt="" w={560} h={750} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />
              {isLive(e) && (
                <span className="liquid-glass absolute left-2 top-2 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white">
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-flame" /> Live
                </span>
              )}
              <span className="liquid-glass absolute bottom-2 left-2 max-w-[calc(100%-16px)] truncate rounded-full px-2.5 py-1 text-[11px] font-medium text-white">
                {e.category}
              </span>
            </div>
            <div className="flex flex-1 flex-col px-2 pb-1.5 pt-3">
              <p className="num truncate text-[11.5px] uppercase !tracking-[0.04em] text-lilac md:text-[12px]">
                {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })}, {fmtTime(e.startsAt)}
              </p>
              <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-[1.25] tracking-[-0.015em] md:text-[17px]">{title}</h3>
              <p className="mt-1 truncate text-[12px] text-fg-3 md:text-[13px]">
                {e.venue}, {e.city}
              </p>
              <p className="num mt-auto pt-2 text-[12.5px] text-fg-2 md:text-[13.5px]">{from === 0 ? "Free entry" : `${gbp(from)} onwards`}</p>
            </div>
            <Link href={`/events/${e.slug}`} className="absolute inset-0 rounded-[22px]" aria-label={`${title}, ${fmtDate(e.startsAt, { day: "numeric", month: "long" })}`} />
            <button
              type="button"
              onClick={() => toggle(e.slug)}
              aria-pressed={on}
              aria-label={on ? `Remove ${title} from saved` : `Save ${title}`}
              className={`liquid-glass absolute right-3.5 top-3.5 grid h-9 w-9 place-items-center rounded-full ${on ? "text-flame" : "text-white"}`}
            >
              <IHeart size={17} filled={on} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function PopularRow() {
  const events = useMemo(() => [...EVENTS].sort((a, b) => b.joined - a.joined), []);
  const sc = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  const go = (i: number) => {
    const el = sc.current;
    const c = el?.children[i] as HTMLElement | undefined;
    if (!el || !c) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2, behavior: calm ? "auto" : "smooth" });
  };
  const onScroll = () => {
    const el = sc.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    const dist = (Array.from(el.children) as HTMLElement[]).map((c) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid));
    setActive(dist.indexOf(Math.min(...dist)));
  };

  const e = events[active];
  const from = fromPrice(e);
  const title = `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`;
  const arrow = "liquid-glass mouse-only absolute top-1/2 h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30";

  return (
    <div>
      <div className="relative">
        <ul
          ref={sc}
          onScroll={onScroll}
          aria-label="Popular events"
          className="no-scrollbar relative -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[calc(50%-120px)] py-3 md:mx-0 md:gap-5 md:px-[calc(50%-150px)]"
        >
          {events.map((x, i) => (
            <li key={x.slug} className="w-[240px] shrink-0 snap-center md:w-[300px]">
              <Link
                href={`/events/${x.slug}`}
                onClick={(ev) => {
                  if (i !== active) {
                    ev.preventDefault();
                    go(i);
                  }
                }}
                aria-label={`${x.title}, ${fmtDate(x.startsAt, { day: "numeric", month: "long" })}`}
                className={`glass-frame block rounded-[26px] p-1.5 transition-[transform,opacity] duration-500 ease-[var(--ease-out-soft)] ${i === active ? "" : "scale-[0.88] opacity-45"}`}
              >
                <span className="block aspect-[3/4] overflow-hidden rounded-[21px] bg-[#1c1c1f]">
                  <Photo id={x.cover} alt="" w={640} h={850} className="h-full w-full" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" aria-label="Previous event" onClick={() => go(active - 1)} disabled={active === 0} className={`${arrow} left-0`}>
          <IChevronLeft size={20} />
        </button>
        <button type="button" aria-label="Next event" onClick={() => go(active + 1)} disabled={active === events.length - 1} className={`${arrow} right-0`}>
          <IChevronLeft size={20} className="rotate-180" />
        </button>
      </div>

      <div className="mx-auto mt-2 max-w-[520px] text-center" aria-live="polite">
        <p className="num text-[12px] uppercase !tracking-[0.04em] text-lilac md:text-[13px]">
          {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })}, {fmtTime(e.startsAt)}
        </p>
        {/* fixed heights so the page doesn't jump between short and long titles */}
        <div className="mt-1.5 flex min-h-[50px] items-center justify-center md:min-h-0">
          <h3 className="line-clamp-2 text-[21px] font-semibold leading-[1.2] tracking-[-0.025em] md:text-[26px]">{title}</h3>
        </div>
        <p className="mt-1 truncate text-[13px] text-fg-3 md:text-[14px]">
          {e.venue}, {e.city} · {from === 0 ? "Free entry" : `${gbp(from)} onwards`}
        </p>
        <Link href={`/events/${e.slug}`} className="mt-4 inline-flex h-12 items-center justify-center rounded-[14px] bg-white px-10 text-[15px] font-semibold text-[#111] transition-transform active:scale-[0.97]">
          Book tickets<span className="sr-only"> for {title}</span>
        </Link>
      </div>

      <div className="mt-5 flex justify-center">
        {events.map((x, i) => (
          <button key={x.slug} type="button" onClick={() => go(i)} aria-label={`Show ${x.title}`} aria-current={i === active} className="grid h-6 place-items-center px-1">
            <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-white" : "w-1.5 bg-white/30"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
