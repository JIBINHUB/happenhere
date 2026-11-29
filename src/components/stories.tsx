"use client";

/**
 * Instagram-style "stories" for ongoing events: a row of rounded-square tiles in the home header.
 * Tapping a tile opens a full-screen viewer where you can Join or skip (Not going).
 * Join state is per-viewer UI state for the demo (localStorage); the real flow will call the RSVP/booking API.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { ICheck, IClock, IPin, IPlus, IVerified, IX } from "./icons";
import { fromPrice } from "./event-card";

type Choice = "joined" | "skipped";
const STORY_MS = 6000;

// Demo status labels — real data will come from event start/end times
const STATUS = ["Live now", "Live now", "Live now", "Tonight", "Tomorrow", "This week"];

export function StoriesRow() {
  const stories = EVENTS;
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [openAt, setOpenAt] = useState<number | null>(null);

  useEffect(() => {
    try {
      setChoices(JSON.parse(localStorage.getItem("hh.story.choices") ?? "{}"));
      setSeen(JSON.parse(localStorage.getItem("hh.story.seen") ?? "{}"));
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
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="live-dot h-2 w-2 rounded-full bg-flame" /> Happening now
        </p>
        <p className="num text-[12px] text-fg-3">{stories.filter((s) => !seen[s.slug]).length} new</p>
      </div>

      <ul className="no-scrollbar -mx-5 flex gap-3.5 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0">
        {/* Your story → host a party */}
        <li className="shrink-0">
          <Link href="/host" className="group flex w-[76px] flex-col items-center gap-1.5" aria-label="Add your party">
            <span className="relative grid h-[76px] w-[76px] place-items-center rounded-[24px] border border-dashed border-line-strong bg-tint transition-colors group-hover:bg-tint-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-flame text-white shadow-[0_6px_16px_rgb(229_53_43/.45)]"><IPlus size={18} /></span>
            </span>
            <span className="w-full truncate text-center text-[11.5px] font-medium text-fg-2">Your party</span>
          </Link>
        </li>

        {stories.map((e, i) => {
          const isSeen = seen[e.slug];
          const choice = choices[e.slug];
          const live = STATUS[i]?.startsWith("Live");
          return (
            <li key={e.slug} className="shrink-0">
              <button onClick={() => setOpenAt(i)} className="group flex w-[76px] flex-col items-center gap-1.5" aria-label={`${e.title} story, ${STATUS[i] ?? ""}${choice === "joined" ? ", joined" : ""}`}>
                <span
                  className={clsx(
                    "relative rounded-[26px] p-[2.5px] transition-transform duration-300 group-hover:scale-[1.04] group-active:scale-95",
                    isSeen ? "bg-white/20" : "bg-[conic-gradient(from_200deg,#ff8a3d,#e5352b,#b3241c,#ff4d6d,#ff8a3d)]",
                  )}
                >
                  <span className="block rounded-[23.5px] bg-ink p-[2.5px]">
                    <Photo id={e.cover} alt="" w={200} h={200} className="h-[66px] w-[66px] rounded-[21px]" />
                  </span>
                  {live && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md bg-flame px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-[0.06em] text-white ring-2 ring-ink">
                      Live
                    </span>
                  )}
                  {choice === "joined" && (
                    <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-track-fg text-ink ring-2 ring-ink">
                      <ICheck size={12} />
                    </span>
                  )}
                </span>
                <span className={clsx("w-full truncate text-center text-[11.5px] font-medium", isSeen ? "text-fg-3" : "text-fg")}>{e.title}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {openAt !== null && (
          <StoryViewer
            stories={stories}
            start={openAt}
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

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${e.title} story`}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md"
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
        className="on-photo relative h-full w-full overflow-hidden bg-black sm:h-[min(860px,94dvh)] sm:w-auto sm:aspect-[9/16] sm:rounded-[34px]"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => !toast && setPaused(false)}
        onPointerLeave={() => !toast && setPaused(false)}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={e.slug} className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Photo id={e.cover} alt={`${e.title}`} w={1080} className="h-full w-full" priority />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90" />
          </motion.div>
        </AnimatePresence>

        {/* Progress bars */}
        <div className="absolute inset-x-3 top-3 z-10 flex gap-1" aria-hidden>
          {stories.map((s, k) => (
            <span key={s.slug} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full bg-white" style={{ width: `${k < i ? 100 : k === i ? progress * 100 : 0}%` }} />
            </span>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-3 top-7 z-10 flex items-center gap-2.5">
          <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-9 w-9 rounded-[12px] ring-2 ring-white/70" />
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
            <span className="glass-btn flex items-center gap-1.5 rounded-full px-3 py-1.5"><IClock size={14} /> <span className="num">{fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(e.startsAt)}</span></span>
            <span className="glass-btn flex items-center gap-1.5 rounded-full px-3 py-1.5"><IPin size={14} /> {e.venue}</span>
            <span className="glass-btn rounded-full px-3 py-1.5"><span className="num">{from === 0 ? "Free" : `from ${gbp(from)}`}</span></span>
          </div>

          {choice === "joined" ? (
            <div className="mt-4 grid grid-cols-[1fr_auto] gap-2.5">
              <Link href={`/events/${e.slug}`} className="flex h-14 items-center justify-center gap-2 rounded-full bg-track-fg text-[15px] font-semibold text-ink">
                <ICheck size={18} /> Joined · View event
              </Link>
              <button onClick={() => onChoose(e.slug, "skipped")} className="glass-btn h-14 rounded-full px-5 text-[14px] font-medium">Leave</button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button onClick={() => act("skipped")} className={clsx("glass-btn h-14 rounded-full text-[15px] font-semibold", choice === "skipped" && "opacity-60")}>
                {choice === "skipped" ? "Not going ✓" : "Not going"}
              </button>
              <button onClick={() => act("joined")} className="flex h-14 items-center justify-center gap-2 rounded-full bg-flame text-[15px] font-semibold text-white shadow-[0_10px_30px_rgb(229_53_43/.5)]">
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
              <span className="rounded-full bg-black/70 px-5 py-3 text-[15px] font-semibold backdrop-blur" role="status">{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
