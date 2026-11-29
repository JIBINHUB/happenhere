"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, fmtDate, fmtTime } from "@/lib/data";
import { NearCard } from "@/components/event-card";
import { ICalendar, IChevronDown } from "@/components/icons";

const SEGMENTS = [
  { id: "all", label: "All" },
  { id: "music", label: "Music", match: ["Concerts", "Festivals", "Nightlife"] },
  { id: "laughs", label: "Laughs", match: ["Comedy", "Cinema", "Theatre"] },
  { id: "free", label: "Free" },
] as const;

const dayKey = (iso: string) => fmtDate(iso, { year: "numeric", month: "2-digit", day: "2-digit" });

export function HomeFeed() {
  const [seg, setSeg] = useState<(typeof SEGMENTS)[number]["id"]>("all");
  const [day, setDay] = useState<string | null>(null);

  const days = useMemo(() => {
    const map = new Map<string, string>();
    [...EVENTS].sort((a, b) => a.startsAt.localeCompare(b.startsAt)).forEach((e) => map.set(dayKey(e.startsAt), e.startsAt));
    return [...map.entries()];
  }, []);

  const list = EVENTS.filter((e) => {
    const s = SEGMENTS.find((x) => x.id === seg)!;
    const segOk = seg === "all" ? true : seg === "free" ? e.tiers.some((t) => t.pricePence === 0) : "match" in s && (s.match as readonly string[]).includes(e.category);
    return segOk && (!day || dayKey(e.startsAt) === day);
  }).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <section className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-10" aria-labelledby="whats-on">
      <div>
        <h2 id="whats-on" className="text-[20px] font-bold tracking-[-0.03em] md:text-[26px]">What&apos;s on</h2>

        {/* Segmented control */}
        <div className="soft-btn mt-4 grid grid-cols-4 rounded-full p-1.5" role="tablist" aria-label="Filter">
          {SEGMENTS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={seg === s.id}
              onClick={() => setSeg(s.id)}
              className={clsx("relative h-11 rounded-full text-[14.5px] font-semibold transition-colors", seg === s.id ? "text-ink" : "text-fg-2 hover:text-fg")}
            >
              {seg === s.id && <motion.span layoutId="seg" className="absolute inset-0 rounded-full bg-fg" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Date pills */}
        <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {days.map(([k, iso]) => {
            const on = day === k;
            return (
              <button
                key={k}
                onClick={() => setDay(on ? null : k)}
                aria-pressed={on}
                aria-label={fmtDate(iso, { weekday: "long", day: "numeric", month: "long" })}
                className={clsx(
                  "flex h-[76px] w-[52px] shrink-0 flex-col items-center justify-center gap-1 rounded-full transition-colors",
                  on ? "bg-fg text-ink shadow-lg" : "soft-btn text-fg",
                )}
              >
                <span className="num text-[21px] font-bold leading-none">{fmtDate(iso, { day: "numeric" })}</span>
                <span className={clsx("text-[11.5px] font-medium", on ? "text-ink/70" : "text-fg-2")}>{fmtDate(iso, { weekday: "short" })}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between text-[14px] font-semibold">
          <span className="flex items-center gap-2"><ICalendar size={18} /> {day ? fmtDate(days.find((d) => d[0] === day)![1], { weekday: "long", day: "numeric", month: "long" }) : "All upcoming"} <IChevronDown size={16} className="text-fg-3" /></span>
          {day && <button onClick={() => setDay(null)} className="text-fg-3 hover:text-fg">Clear</button>}
        </div>
      </div>

      {/* Timeline */}
      <ol className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((e) => (
            <motion.li key={e.slug} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-2.5 sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-3 border-t border-line py-3 first:border-t-0">
              <div className="leading-tight">
                <p className="num text-[17px] font-bold tracking-[-0.02em] sm:text-[20px]">{fmtTime(e.startsAt).replace(/\s?[AP]M/, "")}</p>
                <p className="num text-[11.5px] text-fg-2">{fmtTime(e.startsAt).slice(-2).toLowerCase()} · {fmtDate(e.startsAt, { day: "numeric", month: "short" })}</p>
              </div>
              <NearCard e={e} />
            </motion.li>
          ))}
        </AnimatePresence>
        {list.length === 0 && (
          <li className="rounded-[24px] border border-dashed border-line-strong p-8 text-center text-[14px] text-fg-3">
            Nothing here yet — try another day, or request it on Make It Happen.
          </li>
        )}
      </ol>
    </section>
  );
}
