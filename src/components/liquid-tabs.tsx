"use client";

/**
 * Ticket selector: a segmented rail where the active segment is a red ticket capsule with a yellow count stub
 * with a punched perforation before its count. The capsule stretches as it travels
 * (leading edge fast, trailing edge soft) and a faint highlight follows the pointer.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type LiquidTab = { id: string; label: string; count: number };

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Box = { left: number; right: number; dir: 1 | -1 };

export function LiquidTabs({ tabs, value, onChange, label }: { tabs: LiquidTab[]; value: string; onChange: (id: string) => void; label: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const first = useRef(true);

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
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [value]);

  // Keep the chosen tab visible on narrow screens (horizontal only)
  useEffect(() => {
    const sc = scrollRef.current;
    const el = sc?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
    if (!sc || !el) return;
    if (first.current) {
      first.current = false; // leave the rail at its start on first load
      return;
    }
    const delta = el.getBoundingClientRect().left - sc.getBoundingClientRect().left - (sc.clientWidth - el.offsetWidth) / 2;
    sc.scrollTo({ left: sc.scrollLeft + delta, behavior: reduce ? "auto" : "smooth" });
  }, [value, reduce]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === value);
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    onChange(next.id);
    trackRef.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus({ preventScroll: true });
  };

  const fast = { type: "spring" as const, stiffness: 460, damping: 38 };
  const soft = { type: "spring" as const, stiffness: 260, damping: 30 };
  const still = { duration: 0 };

  return (
    <div ref={scrollRef} className="no-scrollbar -mx-5 overflow-x-auto scroll-px-5 px-5 py-2.5 md:mx-0 md:px-0.5">
      <div
        ref={trackRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKey}
        onPointerLeave={() => setHover(null)}
        className="relative flex w-max items-center rounded-full border border-[#141312]/[0.07] bg-white p-1 shadow-[0_1px_2px_rgb(20_19_18/.05),0_10px_28px_rgb(20_19_18/.06)]"
      >
        {box && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute bottom-1 top-1 overflow-hidden rounded-full bg-flame shadow-[0_8px_20px_rgb(224_53_63/.35)]"
            initial={false}
            animate={{ left: box.left, right: box.right }}
            transition={reduce ? still : { left: box.dir === 1 ? soft : fast, right: box.dir === 1 ? fast : soft }}
          >
            {/* yellow count stub */}
            <span className="absolute inset-y-0 right-0 w-[52px] bg-sun" />
          </motion.span>
        )}
        {tabs.map((t) => {
          const on = value === t.id;
          return (
            <button
              key={t.id}
              data-tab={t.id}
              role="tab"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(t.id)}
              className={clsx(
                "relative z-10 flex h-11 shrink-0 items-stretch whitespace-nowrap rounded-full text-[14px] font-medium tracking-[-0.005em] transition-[color,transform] duration-300 active:scale-[0.97]",
                on ? "text-white" : "text-fg-2 hover:text-fg",
              )}
            >
              <AnimatePresence>
                {hover === t.id && !on && (
                  <motion.span
                    layoutId="tab-hover"
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-full bg-tint"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
              </AnimatePresence>
              <span className="flex items-center pl-5 pr-3">{t.label}</span>
              {/* perforation: punched only on the selected ticket */}
              <span aria-hidden className="relative w-px self-stretch">
                <span className={clsx("absolute inset-y-[9px] left-0 border-l border-dashed transition-colors duration-300", on ? "border-transparent" : "border-[#141312]/15")} />
                <span className={clsx("absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white transition-transform duration-300", on ? "scale-100 delay-200" : "scale-0")} />
                <span className={clsx("absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white transition-transform duration-300", on ? "scale-100 delay-200" : "scale-0")} />
              </span>
              <span className="flex w-[52px] items-center justify-center overflow-hidden pr-0.5">
                <motion.span
                  key={on ? "on" : "off"}
                  className={clsx("num text-[12.5px] font-bold", on ? "text-[#8a0f16]" : "text-fg-3")}
                  initial={reduce || !on ? false : { y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 340, damping: 22, delay: 0.12 }}
                >
                  {String(t.count).padStart(2, "0")}
                </motion.span>
                <span className="sr-only"> events</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
