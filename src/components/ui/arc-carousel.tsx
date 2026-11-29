"use client";

/**
 * Arc Carousel — adapted from "Cue Foundations · Chained Spring Arc Carousel" (cue063).
 *
 * A fanned wheel of cards with a 2-phase spring (entrance fan-out + chained ripple on navigation).
 * Physics runs in a ref-backed rAF loop; React only re-renders when the focused card changes.
 *
 * Changes from the original for use inside a page:
 *  - Contained (no 100vw/100vh, no fixed label) and sized from its container.
 *  - Does NOT hijack vertical page scroll: navigate with buttons, swipe/drag, arrow keys,
 *    clicking a side card, or horizontal trackpad scroll while hovering.
 *  - Cards are links: clicking the focused card opens `href`.
 *  - Cards carry image + faded gradient + text; outer cards fade out.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";

export type ArcItem = {
  id: string;
  href: string;
  image: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
};

type Props = {
  items: ArcItem[];
  initialIndex?: number;
  gapAngle?: number; // degrees between cards
  stiffness?: number;
  damping?: number;
  /** Renders the details panel for the focused card. */
  renderFocus?: (item: ArcItem, index: number) => React.ReactNode;
  className?: string;
  ariaLabel?: string;
};

type Dims = { cardW: number; cardH: number; radius: number; top: number; height: number };

function dimsFor(width: number): Dims {
  if (width < 640) return { cardW: 168, cardH: 236, radius: 720, top: 24, height: 330 };
  if (width < 1024) return { cardW: 200, cardH: 280, radius: 860, top: 28, height: 380 };
  return { cardW: 230, cardH: 320, radius: 1000, top: 32, height: 420 };
}

export function ArcCarousel({
  items,
  initialIndex = 0,
  gapAngle = 15,
  stiffness = 0.2,
  damping = 0.4,
  renderFocus,
  className,
  ariaLabel = "Carousel",
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const rafRef = useRef<number | null>(null);
  const [dims, setDims] = useState<Dims>(() => dimsFor(1200));
  const [focused, setFocused] = useState(initialIndex);
  const [ready, setReady] = useState(false);

  const st = useRef({
    active: initialIndex,
    cards: items.map(() => ({ angle: 0, velocity: 0 })),
    intro: true,
    fanning: false,
    lock: false,
  });

  // Keep physics state in sync if the list changes (e.g. city switch)
  useEffect(() => {
    const s = st.current;
    const start = Math.min(initialIndex, items.length - 1);
    s.active = start;
    s.cards = items.map((_, i) => ({ angle: (i - start) * gapAngle * 0.2, velocity: 0 }));
    setFocused(start);
  }, [items, initialIndex, gapAngle]);

  // Responsive sizing
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setDims(dimsFor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = (to: number) => {
    const s = st.current;
    if (s.intro) return;
    s.active = Math.max(0, Math.min(items.length - 1, to));
  };
  const step = (dir: 1 | -1) => {
    const s = st.current;
    if (s.lock) return;
    go(s.active + dir);
    s.lock = true;
    setTimeout(() => (s.lock = false), 280);
  };

  // Physics loop
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const s = st.current;
    let fanTimer: ReturnType<typeof setTimeout> | undefined;

    if (reduce) {
      s.cards.forEach((c, i) => ((c.angle = (i - s.active) * gapAngle), (c.velocity = 0)));
      s.intro = false;
      setReady(true);
    } else {
      fanTimer = setTimeout(() => (s.fanning = true), 700);
    }

    const tick = () => {
      const n = s.cards.length;
      if (s.intro) {
        if (s.fanning) {
          let settled = true;
          for (let i = 0; i < n; i++) {
            const target = (i - s.active) * gapAngle;
            s.cards[i].velocity = (s.cards[i].velocity + (target - s.cards[i].angle) * 0.012) * 0.86;
            s.cards[i].angle += s.cards[i].velocity;
            if (Math.abs(target - s.cards[i].angle) > 0.4 || Math.abs(s.cards[i].velocity) > 0.4) settled = false;
          }
          if (settled) {
            s.intro = false;
            setReady(true);
          }
        }
      } else if (n) {
        // Chained spring — leader is the last card, the rest follow like a plucked string
        const L = n - 1;
        const leader = s.cards[L];
        leader.velocity = (leader.velocity + ((L - s.active) * gapAngle - leader.angle) * stiffness) * damping;
        leader.angle += leader.velocity;
        for (let i = L - 1; i >= 0; i--) {
          const cur = s.cards[i];
          cur.velocity = (cur.velocity + (s.cards[i + 1].angle - gapAngle - cur.angle) * stiffness) * damping;
          cur.angle += cur.velocity;
        }
      }

      let closest = 0;
      let min = Infinity;
      s.cards.forEach((c, i) => {
        const el = cardsRef.current[i];
        const a = Math.abs(c.angle);
        if (el) {
          const fade = Math.max(0, Math.min(1, 1 - (a - gapAngle * 1.6) / (gapAngle * 1.6)));
          const scale = 1 - Math.min(a / gapAngle, 1) * 0.08;
          el.style.transform = `rotate(${c.angle}deg) translateY(${-dims.radius}px) scale(${scale})`;
          el.style.opacity = String(fade);
          el.style.zIndex = String(100 - Math.round(a));
          el.style.pointerEvents = fade < 0.15 ? "none" : "auto";
        }
        if (a < min) ((min = a), (closest = i));
      });
      if (!s.intro) setFocused((p) => (p === closest ? p : closest));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (fanTimer) clearTimeout(fanTimer);
    };
  }, [gapAngle, stiffness, damping, dims.radius, items]);

  // Horizontal trackpad scroll only (never hijacks vertical page scroll)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
      e.preventDefault();
      step(e.deltaX > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  // Swipe / drag
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => (drag.current = { x: e.clientX, moved: false });
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 48) {
      step(dx < 0 ? 1 : -1);
      d.x = e.clientX;
      d.moved = true;
    }
  };
  const onPointerUp = () => setTimeout(() => (drag.current = null), 0);

  const onCardClick = (e: React.MouseEvent, i: number) => {
    if (drag.current?.moved) return e.preventDefault();
    if (i !== focused) {
      e.preventDefault();
      go(i);
    }
  };

  const pivotTop = dims.top + dims.cardH / 2 + dims.radius;

  return (
    <div className={clsx("relative", className)} role="region" aria-roledescription="carousel" aria-label={ariaLabel}>
      {renderFocus && items[focused] && (
        <div aria-live="polite" className={clsx("transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}>
          {renderFocus(items[focused], focused)}
        </div>
      )}

      <div
        ref={wrapRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative w-full touch-pan-y select-none overflow-hidden outline-none [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)]"
        style={{ height: dims.height }}
      >
        {/* Arch glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 z-0 -translate-x-1/2 rounded-[50%_50%_0_0] bg-[radial-gradient(55%_55%_at_50%_0%,rgb(229_53_43/.30),rgb(229_53_43/.06)_60%,transparent_75%)]"
          style={{ top: dims.top + dims.cardH * 0.7, width: dims.radius * 1.9, height: dims.radius }}
        />
        <div className="arc-pivot absolute left-1/2 z-10 h-0 w-0" style={{ top: pivotTop }}>
          {items.map((it, i) => (
            <Link
              key={it.id}
              href={it.href}
              ref={(el) => {
                cardsRef.current[i] = el;
              }}
              onClick={(e) => onCardClick(e, i)}
              draggable={false}
              aria-label={`${it.title}${it.meta ? `, ${it.meta}` : ""}`}
              aria-current={i === focused ? "true" : undefined}
              tabIndex={i === focused ? 0 : -1}
              className="group absolute block will-change-transform"
              style={{ width: dims.cardW, height: dims.cardH, left: -dims.cardW / 2, top: -dims.cardH / 2 }}
            >
              <span
                className={clsx(
                  "absolute inset-0 overflow-hidden rounded-[26px] bg-ink-3 shadow-[0_20px_50px_rgb(0_0_0/.5)] ring-1 ring-white/10 transition-[transform,box-shadow] duration-500 ease-[var(--ease-out-soft)]",
                  i === focused && "group-hover:-translate-y-3 group-hover:shadow-[0_30px_70px_rgb(229_53_43/.35)]",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/90" />
                {it.badge && (
                  <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur">
                    {it.badge}
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 p-3.5 text-left text-white">
                  {it.eyebrow && <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">{it.eyebrow}</span>}
                  <span className="mt-0.5 block text-[16px] font-semibold leading-[1.15] tracking-[-0.02em]">{it.title}</span>
                  {it.meta && <span className="num mt-1 block truncate text-[11.5px] text-white/75">{it.meta}</span>}
                </span>
              </span>
            </Link>
          ))}
        </div>

        {/* Arrows */}
        <button
          type="button"
          aria-label="Previous event"
          onClick={() => step(-1)}
          disabled={focused === 0}
          className="glass-btn absolute left-3 top-1/2 z-[200] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full transition-opacity disabled:opacity-0 md:left-[12%]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14.5 6l-6 6 6 6" /></svg>
        </button>
        <button
          type="button"
          aria-label="Next event"
          onClick={() => step(1)}
          disabled={focused === items.length - 1}
          className="glass-btn absolute right-3 top-1/2 z-[200] grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full transition-opacity disabled:opacity-0 md:right-[12%]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9.5 6l6 6-6 6" /></svg>
        </button>
      </div>

      <style>{`
        .arc-pivot { animation: arc-rise 1.1s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @keyframes arc-rise { from { transform: translateY(60%); opacity: 0; } to { transform: none; opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .arc-pivot { animation: none; } }
      `}</style>
      <p className="sr-only">Use the arrow buttons, swipe, or the left and right arrow keys to browse. Select the centre card to open it.</p>
    </div>
  );
}

export default ArcCarousel;
