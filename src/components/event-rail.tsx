"use client";

/**
 * Home event rows.
 * - EventRail: big swipeable event cards — host pill with Follow on top, heavy uppercase title,
 *   an orange LIVE/date pill, time, going count and an avatar stack. Your city first.
 * - PopularRow: the most-joined events on a curved row; cards tilt and dip as they leave the
 *   centre, each with a blue date pill on its top edge.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AVATARS, EVENTS, EventItem, fmtDate, fmtTime } from "@/lib/data";
import { Photo } from "./ui";
import { IUser } from "./icons";
import { STATUS } from "./stories";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
const ordinal = (d: number) => (d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th");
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

  useEffect(() => {
    try {
      setFollowing(JSON.parse(localStorage.getItem("bx.follow") ?? "{}"));
    } catch {}
  }, []);

  const events = useMemo(() => {
    const pool = EVENTS.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return [...pool.filter((e) => e.city === city), ...pool.filter((e) => e.city !== city)];
  }, [match, city]);

  useEffect(() => {
    scroller.current?.scrollTo({ left: 0 });
  }, [events]);

  const toggle = (name: string) =>
    setFollowing((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      try { localStorage.setItem("bx.follow", JSON.stringify(next)); } catch {}
      return next;
    });

  if (!events.length) return <p className="py-14 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>;

  return (
    <ul ref={scroller} aria-label="Events on sale" className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:mx-0 md:scroll-px-0 md:px-0">
      {events.map((e, i) => {
        const live = isLive(e);
        const on = following[e.host.name];
        return (
          <li key={e.slug} className="relative aspect-[3/4.2] w-[272px] shrink-0 snap-start overflow-hidden rounded-[30px] bg-[#1c1c1f] md:w-[296px]">
            <Photo id={e.cover} alt="" w={640} h={900} className="absolute inset-0 h-full w-full transition-transform duration-700 hover:scale-[1.03]" />
            <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.25)_0%,transparent_30%,transparent_50%,rgb(0_0_0/.82)_100%)]" />
            <Link href={`/events/${e.slug}`} className="absolute inset-0" aria-label={`${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}, ${fmtDate(e.startsAt, { day: "numeric", month: "long" })}`} />

            {/* host */}
            <div className="absolute inset-x-3 top-3 flex items-center gap-2.5 rounded-full border border-white/10 bg-black/50 p-1.5">
              <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-9 w-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[14px] font-medium text-white">{e.host.name}</p>
                <p className="num truncate text-[9.5px] uppercase tracking-[0.06em] text-white/55">{k(e.joined)} going</p>
              </div>
              <button
                type="button"
                onClick={() => toggle(e.host.name)}
                aria-pressed={!!on}
                aria-label={on ? `Unfollow ${e.host.name}` : `Follow ${e.host.name}`}
                className="relative rounded-full bg-white/10 px-3.5 py-1.5 text-[12px] font-medium text-sun transition-colors hover:bg-white/15"
              >
                {on ? <span className="text-white/75">Following</span> : "Follow"}
              </button>
            </div>

            {/* title + meta */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4">
              <h3 className="poster line-clamp-2 text-[31px] text-white">{e.title}</h3>
              <div className="mt-3 flex items-center gap-2.5 text-[13px] text-white/80">
                <span className="rounded-full bg-flame px-3 py-1 text-[12.5px] font-semibold uppercase text-white">
                  {live ? "Live" : fmtDate(e.startsAt, { day: "numeric", month: "short" })}
                </span>
                <span className="num flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-white/50" />
                  {fmtTime(e.startsAt)}
                </span>
                <span className="num flex items-center gap-1">
                  <IUser size={14} /> {k(e.joined)}
                </span>
                <span className="ml-auto flex -space-x-2.5">
                  {AVATARS.slice(i % 3, (i % 3) + 1).map((a) => (
                    <Photo key={a} id={a} alt="" w={60} h={60} className="h-7 w-7 rounded-full ring-2 ring-black" />
                  ))}
                  <span className="num grid h-7 w-7 place-items-center rounded-full bg-white/15 text-[9.5px] font-semibold text-white ring-2 ring-black">+{(e.joined % 40) + 9}</span>
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function PopularRow() {
  const events = useMemo(() => [...EVENTS].sort((a, b) => b.joined - a.joined), []);
  const sc = useRef<HTMLUListElement>(null);

  // Curve: cards tilt and dip with their distance from the centre (direct DOM writes, no re-render)
  const bend = () => {
    const el = sc.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    for (const c of Array.from(el.children) as HTMLElement[]) {
      const o = Math.max(-1.6, Math.min(1.6, (c.offsetLeft + c.offsetWidth / 2 - mid) / (el.clientWidth / 2)));
      c.style.transform = `translateY(${o * o * 16}px) rotate(${o * 8}deg)`;
    }
  };

  useIsoLayoutEffect(() => {
    const el = sc.current;
    if (!el) return;
    const second = el.children[1] as HTMLElement | undefined;
    if (second) el.scrollLeft = second.offsetLeft + second.offsetWidth / 2 - el.clientWidth / 2;
    bend();
    const ro = new ResizeObserver(bend);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let raf = 0;
  const onScroll = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(bend);
  };

  return (
    <ul
      ref={sc}
      onScroll={onScroll}
      aria-label="Popular events"
      className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[calc(50%-85px)] pb-12 pt-5 md:mx-0 md:px-[calc(50%-100px)]"
    >
      {events.map((e) => {
        const d = Number(fmtDate(e.startsAt, { day: "numeric" }));
        return (
          <li key={e.slug} className="relative w-[170px] shrink-0 snap-center origin-bottom will-change-transform md:w-[200px]">
            <Link href={`/events/${e.slug}`} className="block">
              <span className="relative block aspect-[3/4] overflow-hidden rounded-[26px] bg-[#1c1c1f]">
                <Photo id={e.cover} alt="" w={420} h={560} className="h-full w-full" />
                <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/.75))] px-3.5 pb-3 pt-10">
                  <span className="line-clamp-2 text-[13.5px] font-semibold leading-tight text-white">{e.title}</span>
                  <span className="num mt-0.5 block text-[11px] text-white/65">{e.city}</span>
                </span>
              </span>
              <span className="num absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky px-3.5 py-1 text-[15px] font-medium text-white shadow-[0_6px_16px_rgb(47_140_255/.4)]">
                {d}
                <sup className="text-[9px]">{ordinal(d)}</sup> {fmtDate(e.startsAt, { month: "short" }).toLowerCase()}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
