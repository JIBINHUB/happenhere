"use client";

/**
 * Home event rows.
 * - EventRail: big swipeable event cards — liquid-glass host pill with Follow on top and a centred
 *   caption below (title, date and time, price shaped like a ticket). Your city first.
 * - PopularRow: the most-joined events as a centred poster carousel — big poster with a frosted
 *   save button, neighbours smaller, title and "date • venue" below, stretching dots. Swipe on touch,
 *   arrows with a mouse.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { flyPoster } from "./flow-motion";
import { useWarm } from "./page-transitions";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp, DEFAULT_CITY, img } from "@/lib/data";
import { useEvents } from "@/lib/events";
import { fromPrice } from "./event-card";
import { FollowButton } from "./follow-button";
import { Photo } from "./ui";
import { IChevronLeft } from "./icons";
import { STATUS } from "./stories";
import { ComingSoon, isSoon } from "./coming-soon";

const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
const isLive = (e: EventItem) => !!STATUS[EVENTS.indexOf(e)]?.startsWith("Live");

/** The chosen city (defaults to where the open event is); updates when the city picker changes. */
function useCity() {
  const [city, setCity] = useState(DEFAULT_CITY);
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

  const all = useEvents();
  const events = useMemo(() => {
    const pool = all.filter(match).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    // every event, the chosen city's first (featured leading), then the rest
    const here = pool.filter((e) => e.city === city);
    const rest = pool.filter((e) => e.city !== city);
    return [...here.filter((e) => e.featured), ...here.filter((e) => !e.featured), ...rest.filter((e) => e.featured), ...rest.filter((e) => !e.featured)];
  }, [match, city, all]);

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
    <ul ref={scroller} onScroll={measure} aria-label="Events on sale" className="edge-fade no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:mx-0 md:scroll-px-0 md:px-0">
      {events.map((e) => {
        const price = fromPrice(e);
        const live = isLive(e);
        const on = following[e.host.name];
        return (
          <li key={e.slug} className="relative aspect-[3/4.2] w-[272px] shrink-0 snap-start overflow-hidden rounded-[30px] bg-ink-2 md:w-[296px]">
            <Photo id={e.thumb ?? e.cover} alt="" w={640} h={900} className="absolute inset-0 h-full w-full transition-transform duration-700 hover:scale-[1.03]" />
            <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.25)_0%,transparent_28%,transparent_52%,rgb(0_0_0/.6)_74%,rgb(0_0_0/.92)_100%)]" />
            {isSoon(e) && <ComingSoon title={e.title} image={img(e.thumb ?? e.cover, 640)} />}
            {!isSoon(e) && <Link href={`/events/${e.slug}`} className="absolute inset-0" aria-label={`${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}, ${fmtDate(e.startsAt, { day: "numeric", month: "long" })}`} />}

            {/* host */}
            <div className="liquid-glass absolute inset-x-3 top-3 flex items-center gap-2.5 rounded-full p-1.5">
              <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-9 w-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[14px] font-medium text-white">{e.host.name}</p>
                <p className="num truncate text-[9.5px] uppercase tracking-[0.06em] text-white/65">{k(e.joined)} going</p>
              </div>
              {!isSoon(e) && <FollowButton name={e.host.name} on={!!on} onToggle={() => toggle(e.host.name)} />}
            </div>

            {/* centred caption on the photo: title, when, and the price as a little ticket */}
            <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex flex-col items-center text-center text-white">
              <h3 className="poster line-clamp-2 text-[22px] leading-[1.02]">{e.title}</h3>
              <p className="num mt-1.5 flex items-center justify-center gap-1.5 whitespace-nowrap text-[11px] uppercase !tracking-[0.12em] text-white/70">
                {live && (
                  <>
                    <span className="live-dot h-1.5 w-1.5 rounded-full bg-flame" /> Live <span className="text-white/35">·</span>
                  </>
                )}
                {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })}
                <span className="text-white/35">·</span>
                {fmtTime(e.startsAt)}
              </p>
              <p
                className="ticket-shell mt-3 flex h-9 items-stretch rounded-[10px] bg-[linear-gradient(100deg,#7b2ff7_0%,#f012b4_55%,#ff9a5e_100%)]"
                style={{ "--notch": "5px", "--notch-y": "50%" } as React.CSSProperties}
              >
                <span className="flex items-center pl-4 pr-2.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/85">
                  {price === 0 ? "Entry" : "From"}
                </span>
                <span aria-hidden className="my-2 border-l border-dashed border-white/70" />
                <span className="num flex items-center pl-2.5 pr-4 text-[17px] font-bold !tracking-[-0.02em]">{price === 0 ? "Free" : gbp(price)}</span>
              </p>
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
  const city = useCity();
  const all = useEvents();
  const events = useMemo(
    () => [...all].sort((a, b) => Number(b.city === city) - Number(a.city === city) || Number(!!b.featured) - Number(!!a.featured) || b.joined - a.joined),
    [city, all],
  );
  const sc = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const warm = useWarm();
  const [active, setActive] = useState(0);
  // Open an event: its poster lifts off the carousel and flies into the event page
  const open = (i: number) => {
    const card = sc.current?.children[i]?.querySelector<HTMLElement>("a");
    const slug = events[i]?.slug;
    if (!card || !slug) return;
    flyPoster(card, () => router.push(`/events/${slug}`));
  };
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("bx.saved") ?? "{}"));
    } catch {}
  }, []);
  const toggle = (slug: string) =>
    setSaved((prev) => {
      const next = { ...prev, [slug]: !prev[slug] };
      try { localStorage.setItem("bx.saved", JSON.stringify(next)); } catch {}
      return next;
    });

  const go = (i: number) => {
    const el = sc.current;
    const c = el?.children[i] as HTMLElement | undefined;
    if (!el || !c) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2, behavior: calm ? "auto" : "smooth" });
  };
  // Every card scales and fades in step with its distance from the centre while you scroll
  // (CSS variable per card, written in a frame callback — no React re-render per pixel).
  const frame = useRef(0);
  const sync = () => {
    const el = sc.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestD = Infinity;
    (Array.from(el.children) as HTMLElement[]).forEach((c, i) => {
      const dist = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      c.style.setProperty("--t", Math.min(1, dist / (c.offsetWidth + 16)).toFixed(3));
      if (dist < bestD) [best, bestD] = [i, dist];
    });
    setActive(best);
  };
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(sync);
  };
  useEffect(() => {
    sync();
    const ro = new ResizeObserver(sync);
    if (sc.current) ro.observe(sc.current);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setActive(0);
    sc.current?.scrollTo({ left: 0 });
    requestAnimationFrame(sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  // Load the event in the middle ahead of time, so tapping it opens instantly
  const activeSlug = events[active]?.slug;
  const activeOpen = events[active] && !isSoon(events[active]);
  useEffect(() => {
    if (!activeSlug || !activeOpen) return;
    const t = window.setTimeout(() => warm(`/events/${activeSlug}`), 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlug, activeOpen]);

  if (!events.length) return <p className="py-14 text-center text-[14px] text-fg-3">No popular events in {city} yet.</p>;
  const e = events[Math.min(active, events.length - 1)];
  const title = `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`;
  const arrow = "liquid-glass mouse-only absolute top-1/2 h-11 w-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30";

  return (
    <div>
      <div className="relative">
        <ul
          ref={sc}
          onScroll={onScroll}
          aria-label="Popular events"
          className="edge-fade no-scrollbar relative -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-[calc(50%-122px)] py-3 md:mx-0 md:gap-5 md:px-[calc(50%-150px)]"
        >
          {events.map((x, i) => {
            const on = i === active;
            const label = `${x.title}${x.subtitle ? ` ${x.subtitle}` : ""}`;
            return (
              <li key={x.slug} className="w-[244px] shrink-0 snap-center md:w-[300px]">
                <div className="relative overflow-hidden rounded-[28px] will-change-transform" style={{ transform: "scale(calc(1 - var(--t, 0) * 0.17))", opacity: "calc(1 - var(--t, 0) * 0.4)" }}>
                  {isSoon(x) && <ComingSoon size="lg" title={x.title} image={img(x.thumb ?? x.cover, 640)} className="pointer-events-none" />}
                  <Link
                    href={`/events/${x.slug}`}
                    data-no-transition="true"
                    onClick={(ev) => {
                      ev.preventDefault();
                      if (!on || isSoon(x)) go(i);
                      else open(i);
                    }}
                    aria-label={`${label}, ${fmtDate(x.startsAt, { day: "numeric", month: "long" })}`}
                    className="block aspect-[3/4] overflow-hidden rounded-[28px] bg-ink-2"
                  >
                    <Photo id={x.cover} alt="" w={680} h={900} className="h-full w-full" />
                  </Link>
                  {/* save: little frosted square, top right */}
                  {!isSoon(x) && <button
                    type="button"
                    onClick={() => toggle(x.slug)}
                    aria-pressed={!!saved[x.slug]}
                    aria-label={saved[x.slug] ? `Remove ${label} from saved` : `Save ${label}`}
                    tabIndex={on ? 0 : -1}
                    className={`liquid-glass absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-[14px] ${saved[x.slug] ? "text-white" : "text-white/90"}`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill={saved[x.slug] ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6.5 3.8h11a1 1 0 0 1 1 1V20L12 16l-6.5 4V4.8a1 1 0 0 1 1-1z" />
                    </svg>
                  </button>}
                </div>
              </li>
            );
          })}
        </ul>
        <button type="button" aria-label="Previous event" onClick={() => go(active - 1)} disabled={active === 0} className={`${arrow} left-0`}>
          <IChevronLeft size={20} />
        </button>
        <button type="button" aria-label="Next event" onClick={() => go(active + 1)} disabled={active === events.length - 1} className={`${arrow} right-0`}>
          <IChevronLeft size={20} className="rotate-180" />
        </button>
      </div>

      <div className="mx-auto mt-3 max-w-[560px] px-2 text-center" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={e.slug}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {isSoon(e) ? (
          <h3 className="line-clamp-2 min-h-[2.4em] text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-white/80 md:min-h-0 md:text-[26px]">{title}</h3>
        ) : (
          <Link href={`/events/${e.slug}`} className="block">
            <h3 className="line-clamp-2 min-h-[2.4em] text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] md:min-h-0 md:text-[26px]">{title}</h3>
          </Link>
        )}
        <p className={`mt-2 text-[14px] text-white/60 md:text-[15px] ${isSoon(e) ? "invisible" : ""}`}>
          {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })}, {fmtTime(e.startsAt)} <span className="mx-0.5">•</span> {e.venue}, {e.city}
        </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* dots: the current one stretches, near ones are bigger than far ones */}
      <div className="mt-6 flex items-center justify-center gap-1.5">
        {events.map((x, i) => {
          const d = Math.abs(i - active);
          return (
            <button key={x.slug} type="button" onClick={() => go(i)} aria-label={`Show ${x.title}`} aria-current={i === active} className="grid h-6 place-items-center px-0.5">
              <span
                className={`block rounded-full transition-all duration-300 ${d === 0 ? "h-2 w-6 bg-white" : d === 1 ? "h-2 w-2 bg-white/45" : "h-1.5 w-1.5 bg-white/25"}`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
