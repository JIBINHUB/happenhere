"use client";

/**
 * Home event rows.
 * - EventRail: big swipeable event cards — liquid-glass host pill with Follow on top and a glass
 *   ticket stub below (title, venue, tear line, date, time, price). Your city first.
 * - PopularRow: the most-joined events as a centred spotlight carousel — one large poster, its
 *   details and Book tickets underneath, dots below. Swipe on touch, arrows with a mouse.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { fromPrice } from "./event-card";
import { FollowButton } from "./follow-button";
import { Photo } from "./ui";
import { IChevronLeft } from "./icons";
import { STATUS } from "./stories";

const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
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

export function EventRail({ match }: { match: (e: EventItem) => boolean }) {
  const city = useCity();
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const scroller = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    try {
      setFollowing(JSON.parse(localStorage.getItem("bx.follow") ?? "{}"));
    } catch {}
  }, []);

  const events = useMemo(() => {
    const pool = EVENTS.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return [...pool.filter((e) => e.city === city), ...pool.filter((e) => e.city !== city)];
  }, [match, city]);

  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  const slide = (d: number) => {
    const el = scroller.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: d * (card.offsetWidth + 12), behavior: calm ? "auto" : "smooth" });
  };

  useEffect(() => {
    scroller.current?.scrollTo({ left: 0 });
    measure();
  }, [events]);

  const toggle = (name: string) =>
    setFollowing((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      try { localStorage.setItem("bx.follow", JSON.stringify(next)); } catch {}
      return next;
    });

  if (!events.length) return <p className="py-14 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>;

  return (
    <div className="relative">
    <ul ref={scroller} onScroll={measure} aria-label="Events on sale" className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:mx-0 md:scroll-px-0 md:px-0">
      {events.map((e) => {
        const price = fromPrice(e);
        const live = isLive(e);
        const on = following[e.host.name];
        return (
          <li key={e.slug} className="relative aspect-[3/4.2] w-[272px] shrink-0 snap-start overflow-hidden rounded-[30px] bg-[#1c1c1f] md:w-[296px]">
            <Photo id={e.cover} alt="" w={640} h={900} className="absolute inset-0 h-full w-full transition-transform duration-700 hover:scale-[1.03]" />
            <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.25)_0%,transparent_30%,transparent_55%,rgb(0_0_0/.55)_100%)]" />
            <Link href={`/events/${e.slug}`} className="absolute inset-0" aria-label={`${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}, ${fmtDate(e.startsAt, { day: "numeric", month: "long" })}`} />

            {/* host */}
            <div className="liquid-glass absolute inset-x-3 top-3 flex items-center gap-2.5 rounded-full p-1.5">
              <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-9 w-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[14px] font-medium text-white">{e.host.name}</p>
                <p className="num truncate text-[9.5px] uppercase tracking-[0.06em] text-white/65">{k(e.joined)} going</p>
              </div>
              <FollowButton name={e.host.name} on={!!on} onToggle={() => toggle(e.host.name)} />
            </div>

            {/* ticket stub: title above the tear line; date, time and price below it */}
            <div className="ticket-shell liquid-glass pointer-events-none absolute inset-x-3 bottom-3 rounded-[22px] text-white" style={{ "--notch": "9px", "--notch-y": "calc(100% - 62px)" } as React.CSSProperties}>
              <div className="px-4 pb-3 pt-3.5">
                <h3 className="poster line-clamp-2 text-[23px]">{e.title}</h3>
                <p className="mt-1.5 truncate text-[12px] text-white/70">
                  {e.venue}, {e.city}
                </p>
              </div>
              <div className="relative flex h-[62px] items-center gap-3 px-4 before:absolute before:inset-x-4 before:top-0 before:border-t before:border-dashed before:border-white/35">
                <p className="num flex items-baseline gap-1">
                  <span className="text-[28px] font-bold leading-none tracking-[-0.04em]">{fmtDate(e.startsAt, { day: "numeric" })}</span>
                  <span className="text-[11px] font-semibold uppercase text-[#ffb36b]">{fmtDate(e.startsAt, { month: "short" })}</span>
                </p>
                <span aria-hidden className="h-7 w-px bg-white/20" />
                <p className="min-w-0 flex-1 leading-tight">
                  <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/60">
                    {live && <span className="live-dot h-1.5 w-1.5 rounded-full bg-flame" />}
                    {live ? "Live" : fmtDate(e.startsAt, { weekday: "long" })}
                  </span>
                  <span className="num block whitespace-nowrap text-[13px] font-semibold">{fmtTime(e.startsAt)}</span>
                </p>
                <span className="num shrink-0 rounded-full bg-white px-3 py-1.5 text-[13px] font-bold text-[#111]">{price === 0 ? "Free" : gbp(price)}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
      <button type="button" aria-label="Previous events" onClick={() => slide(-1)} disabled={edge.start} className="liquid-glass mouse-only absolute left-2 top-1/2 h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:invisible">
        <IChevronLeft size={20} />
      </button>
      <button type="button" aria-label="Next events" onClick={() => slide(1)} disabled={edge.end} className="liquid-glass mouse-only absolute right-2 top-1/2 h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:invisible">
        <IChevronLeft size={20} className="rotate-180" />
      </button>
    </div>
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
