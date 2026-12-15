"use client";

/**
 * Instagram-style "stories" for ongoing events: a row of rounded-square tiles in the home header.
 * Tapping a tile opens a full-screen viewer where you can Join or skip (Not going).
 * Join state is per-viewer UI state for the demo (localStorage); the real flow will call the RSVP/booking API.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEvents } from "@/lib/events";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp, img } from "@/lib/data";
import { ComingSoon, isSoon } from "./coming-soon";
import { Photo } from "./ui";
import { ICheck, IClock, IPin, IVerified, IX } from "./icons";
import { fromPrice } from "./event-card";

type Choice = "joined" | "skipped";
const STORY_MS = 6000;

// Demo status labels — real data will come from event start/end times
export const STATUS = ["10 Jan", "Live now", "Live now", "Live now", "Tonight", "Tomorrow", "This week"];

export function StoriesRow() {
  // Built-in events, with any changes made in a dashboard
  const stories = useEvents().slice(0, EVENTS.length);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [myParty, setMyParty] = useState<{ title: string; cover: string; href: string } | null>(null);

  useEffect(() => {
    try {
      setChoices(JSON.parse(localStorage.getItem("hh.story.choices") ?? "{}"));
      setSeen(JSON.parse(localStorage.getItem("hh.story.seen") ?? "{}"));
      const p = JSON.parse(localStorage.getItem("bx.myParty") ?? "null");
      if (p?.href?.startsWith("/invite/") && typeof p.cover === "string") setMyParty(p);
    } catch {}
  }, []);

  const choose = (slug: string, c: Choice) => {
    setChoices((prev) => {
      const next = { ...prev, [slug]: c };
      try { localStorage.setItem("hh.story.choices", JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const markSeen = useCallback((slug: string) => {
    setSeen((prev) => {
      if (prev[slug]) return prev;
      const next = { ...prev, [slug]: true };
      try { localStorage.setItem("hh.story.seen", JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  return (
    <section aria-label="Happening now" className="relative">
      <h2 className="mb-3 text-[16px] font-medium tracking-[-0.02em]">Happening <span className="font-normal text-fg-3">now</span></h2>
      <ul className="edge-fade no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
        {/* the party you made on this device leads the row; nothing shows until you make one */}
        {myParty && (
          <li className="shrink-0">
            <Link
              href={myParty.href}
              aria-label={`Your party: ${myParty.title}`}
              className="group relative block h-[132px] w-[96px] overflow-hidden rounded-[22px] text-left transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 sm:h-[150px] sm:w-[108px]"
            >
              <Photo id={myParty.cover} alt="" w={260} h={360} className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105" />
              <span aria-hidden className="absolute inset-0 rounded-[22px] bg-gradient-to-b from-black/10 via-transparent to-black/75 ring-2 ring-inset ring-[#f012b4]" />
              <span className="absolute left-2 top-2 rounded-full bg-[linear-gradient(135deg,#7b2ff7_0%,#f012b4_60%,#ff9a5e_100%)] px-2 py-0.5 text-[10px] font-semibold text-white">Your party</span>
              <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-[12.5px] font-semibold leading-tight text-white">{myParty.title}</span>
            </Link>
          </li>
        )}

        {stories.map((e, i) => {
          const isSeen = seen[e.slug];
          const choice = choices[e.slug];
          const live = STATUS[i]?.startsWith("Live");
          return (
            <li key={e.slug} className="shrink-0">
              <button
                onClick={() => !isSoon(e) && setOpenAt(i)}
                aria-disabled={isSoon(e) || undefined}
                aria-label={`${e.title} story, ${STATUS[i] ?? ""}${choice === "joined" ? ", joined" : ""}`}
                className={clsx(
                  "group relative block h-[132px] w-[96px] overflow-hidden rounded-[22px] text-left transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 sm:h-[150px] sm:w-[108px]",
                  isSeen ? "opacity-80" : "",
                )}
              >
                <Photo id={e.thumb ?? e.cover} alt="" w={260} h={360} className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-black/30" />
                {/* host avatar with ring */}
                <span className={clsx("absolute left-2 top-2 rounded-full p-[2px]", isSeen ? "bg-white/40" : "bg-[image:var(--aurora)]")}>
                  <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-8 w-8 rounded-full ring-2 ring-black" />
                </span>
                {live && (
                  <span className="absolute right-2 top-2 rounded-full bg-flame px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-[0.06em] text-white">Live</span>
                )}
                {choice === "joined" && (
                  <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-track-fg text-white ring-2 ring-black">
                    <ICheck size={12} />
                  </span>
                )}
                <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-[11.5px] font-semibold leading-tight text-white">{e.title}</span>
                {isSoon(e) && <ComingSoon size="sm" title={e.title} image={img(e.thumb ?? e.cover, 260)} />}
              </button>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {openAt !== null && (
          <StoryViewer
            stories={stories.filter((x) => !isSoon(x))}
            start={Math.max(0, stories.filter((x) => !isSoon(x)).indexOf(stories[openAt]))}
            choices={choices}
            onChoose={choose}
            onSeen={markSeen}
            onClose={() => setOpenAt(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

function StoryViewer({
  stories,
  start,
  choices,
  onChoose,
  onSeen,
  onClose,
}: {
  stories: EventItem[];
  start: number;
  choices: Record<string, Choice>;
  onChoose: (slug: string, c: Choice) => void;
  onSeen: (slug: string) => void;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // Phones: a page layer at the current scroll spot that reaches past both screen edges, so iPhone
  // Safari paints the story behind its status bar and address bar too (fixed layers stop at them).
  const [phone] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [scrollY] = useState(() => window.scrollY);
  const reduce = useReducedMotion();
  const raf = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  const e = stories[i];
  const choice = choices[e.slug];

  const next = useCallback(() => {
    if (i < stories.length - 1) { setI(i + 1); setProgress(0); }
    else onClose();
  }, [i, stories.length, onClose]);
  const prev = () => { if (i > 0) { setI(i - 1); setProgress(0); } else setProgress(0); };

  useEffect(() => { onSeen(e.slug); }, [e.slug, onSeen]);

  // Timer (paused on hold, on toast, or with reduced motion)
  useEffect(() => {
    if (paused || reduce) return;
    const tick = (t: number) => {
      if (last.current != null) {
        const dt = t - last.current;
        setProgress((p) => {
          const np = p + dt / STORY_MS;
          if (np >= 1) { queueMicrotask(next); return 1; }
          return np;
        });
      }
      last.current = t;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); last.current = null; };
  }, [paused, reduce, next, i]);

  // Keyboard + scroll lock
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
      if (ev.key === "ArrowRight") next();
      if (ev.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    // Phones: no overflow lock (iPhone Safari then paints a flat strip behind its address bar);
    // the viewer takes all touches instead. Mouse users get the usual lock.
    if (window.matchMedia("(pointer: coarse)").matches) return () => window.removeEventListener("keydown", onKey);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = o; };
  });

  const act = (c: Choice) => {
    onChoose(e.slug, c);
    setToast(c === "joined" ? "You're in 🎉" : "Got it — we'll show you less like this");
    setPaused(true);
    setTimeout(() => { setToast(null); setPaused(false); next(); }, 1100);
  };

  const status = STATUS[i] ?? fmtDate(e.startsAt, { weekday: "short" });
  const from = fromPrice(e);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${e.title} story`}
      className={clsx(
        "z-[60] flex touch-none items-center justify-center overscroll-none",
        phone ? "absolute inset-x-0 bg-black" : "fixed inset-0 bg-black/90",
      )}
      style={phone ? { top: scrollY - 200, height: "calc(100dvh + 360px)", paddingTop: 200, paddingBottom: 160 } : undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        key="frame"
        initial={{ scale: 0.92, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="on-photo relative h-full w-full overflow-hidden bg-black sm:h-[min(860px,94dvh)] sm:w-auto sm:aspect-[9/16] sm:rounded-[22px]"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => !toast && setPaused(false)}
        onPointerLeave={() => !toast && setPaused(false)}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={e.slug} className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Photo id={e.thumb ?? e.cover} alt={`${e.title}`} w={1080} className="h-full w-full" priority />
            <div className="absolute inset-0 bg-black/40" />
          </motion.div>
        </AnimatePresence>

        {/* Progress bars */}
        <div className="absolute inset-x-3 top-3 z-10 flex gap-1" aria-hidden>
          {stories.map((s, k) => (
            <span key={s.slug} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="brand-line block h-full" style={{ width: `${k < i ? 100 : k === i ? progress * 100 : 0}%` }} />
            </span>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-3 top-7 z-10 flex items-center gap-2.5">
          <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-9 w-9 rounded-[18px] ring-2 ring-white/70" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="flex items-center gap-1 truncate text-[13.5px] font-semibold">
              {e.host.name} {e.host.verified && <IVerified size={14} className="text-flame" />}
            </p>
            <p className="flex items-center gap-1.5 text-[11.5px] opacity-80">
              {status.startsWith("Live") && <span className="live-dot h-1.5 w-1.5 rounded-full bg-flame" />} {status} · {e.city}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close stories" className="glass-btn grid h-10 w-10 place-items-center rounded-full">
            <IX size={18} />
          </button>
        </div>

        {/* Tap zones */}
        <button aria-label="Previous story" onClick={prev} className="absolute bottom-48 left-0 top-20 z-[5] w-1/3" />
        <button aria-label="Next story" onClick={next} className="absolute bottom-48 right-0 top-20 z-[5] w-1/3" />

        {/* Body */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-5">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] opacity-80">{e.category} · {e.joined}+ going</p>
          <h3 className="mt-1.5 text-[28px] font-semibold leading-[1.05] tracking-[-0.03em]">
            {e.title} <span className="accent">{e.subtitle}</span>
          </h3>
          <div className="mt-3 flex flex-wrap gap-2 text-[12.5px]">
            <span className="glass-btn flex items-center gap-1.5 rounded-[22px] px-3 py-1.5"><IClock size={14} /> <span className="num">{fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(e.startsAt)}</span></span>
            <span className="glass-btn flex items-center gap-1.5 rounded-[22px] px-3 py-1.5"><IPin size={14} /> {e.venue}</span>
            <span className="glass-btn rounded-[22px] px-3 py-1.5"><span className="num">{from === 0 ? "Free" : `from ${gbp(from)}`}</span></span>
          </div>

          {choice === "joined" ? (
            <div className="mt-4 grid grid-cols-[1fr_auto] gap-2.5">
              <Link href={`/events/${e.slug}`} className="flex h-14 items-center justify-center gap-2 rounded-full bg-track-fg text-[15px] font-semibold text-ink">
                <ICheck size={18} /> Joined · View event
              </Link>
              <button onClick={() => onChoose(e.slug, "skipped")} className="glass-btn h-14 rounded-[22px] px-5 text-[14px] font-medium">Leave</button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button onClick={() => act("skipped")} className={clsx("glass-btn h-14 rounded-full text-[15px] font-semibold", choice === "skipped" && "opacity-60")}>
                {choice === "skipped" ? "Not going ✓" : "Not going"}
              </button>
              <button onClick={() => act("joined")} className="flex h-14 items-center justify-center gap-2 rounded-full bg-flame text-[15px] font-semibold text-white">
                Join event
              </button>
            </div>
          )}
          <p className="mt-2.5 text-center text-[11px] opacity-60">
            {e.tiers.some((t) => t.pricePence > 0) ? "Joining saves your spot — you'll choose tickets on the event page." : "Free entry — joining adds it to your plans."}
          </p>
        </div>

        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center">
              <span className="rounded-[22px] bg-black/70 px-5 py-3 text-[15px] font-semibold " role="status">{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
