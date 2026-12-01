"use client";

/**
 * Capsule tabs with a liquid selector: the leading edge springs ahead, the trailing edge
 * lags so the capsule stretches, and a droplet follows and merges back through a goo filter.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import clsx from "clsx";
import { motion, useReducedMotion } from "motion/react";

export type LiquidTab = { id: string; label: string; count: number };

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function LiquidTabs({ tabs, value, onChange, label }: { tabs: LiquidTab[]; value: string; onChange: (id: string) => void; label: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ left: number; right: number; dir: 1 | -1 } | null>(null);
  const reduce = useReducedMotion();

  useIsoLayoutEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      const el = track?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      if (!track || !el) return;
      const left = el.offsetLeft;
      const right = track.clientWidth - left - el.offsetWidth;
      setBox((p) => ({ left, right, dir: !p || left === p.left ? (p?.dir ?? 1) : left > p.left ? 1 : -1 }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, [value]);

  // Keep the chosen tab visible on narrow screens (horizontal only)
  useEffect(() => {
    const sc = scrollRef.current;
    const el = sc?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
    if (!sc || !el) return;
    sc.scrollTo({ left: el.offsetLeft - (sc.clientWidth - el.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  }, [value, reduce]);

  const fast = { type: "spring" as const, stiffness: 520, damping: 34 };
  const slow = { type: "spring" as const, stiffness: 190, damping: 22 };
  const still = { duration: 0 };

  return (
    <div ref={scrollRef} className="no-scrollbar -mx-5 overflow-x-auto px-5 py-2 md:mx-0 md:px-0">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="hh-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </svg>
      <div ref={trackRef} role="tablist" aria-label={label} className="soft-btn relative flex w-max items-center gap-1 rounded-full p-1.5">
        {box && (
          <span aria-hidden className="pointer-events-none absolute inset-0" style={{ filter: "url(#hh-goo)" }}>
            {/* droplet trailing the capsule */}
            <motion.span
              className="absolute top-1/2 -mt-[11px] h-[22px] w-[22px] rounded-full bg-flame"
              initial={false}
              animate={{ left: box.dir === 1 ? box.left + 8 : `calc(100% - ${box.right + 30}px)` }}
              transition={reduce ? still : { type: "spring", stiffness: 110, damping: 17 }}
            />
            {/* capsule */}
            <motion.span
              key="capsule"
              className="absolute bottom-1.5 top-1.5 rounded-full bg-flame"
              initial={false}
              animate={{ left: box.left, right: box.right }}
              transition={reduce ? still : { left: box.dir === 1 ? slow : fast, right: box.dir === 1 ? fast : slow }}
            />
          </span>
        )}
        {tabs.map((t) => {
          const on = value === t.id;
          return (
            <motion.button
              key={t.id}
              data-tab={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => onChange(t.id)}
              whileTap={reduce ? undefined : { scale: 0.93 }}
              className={clsx(
                "relative z-10 flex h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[15px] font-semibold tracking-[-0.01em] transition-colors duration-300",
                on ? "text-white" : "text-fg-3 hover:text-fg",
              )}
            >
              {t.label}
              {/* count as a tiny ticket stub */}
              <motion.span
                aria-label={`${t.count} events`}
                className={clsx(
                  "ticket-count num ml-2 inline-flex h-[19px] min-w-[27px] items-center justify-center px-1.5 text-[11px] font-bold leading-none transition-colors duration-300",
                  on ? "bg-white text-flame" : "bg-tint-2 text-fg-2",
                )}
                initial={false}
                animate={reduce ? { rotate: on ? -8 : 0 } : { rotate: on ? -8 : 0, scale: on ? [1, 1.28, 1] : 1 }}
                transition={{ rotate: { type: "spring", stiffness: 300, damping: 12 }, scale: { duration: 0.45, delay: on ? 0.18 : 0 } }}
              >
                {String(t.count).padStart(2, "0")}
              </motion.span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
