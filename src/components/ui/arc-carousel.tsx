"use client";

/**
 * Arc Carousel — adapted from "Cue Foundations · Chained Spring Arc Carousel" (cue063).
 *
 * A fanned wheel of cards driven by a continuous position (not discrete steps):
 *  - Drag / swipe follows the pointer 1:1, then glides with momentum and snaps.
 *  - Horizontal trackpad scroll scrubs smoothly; vertical page scroll is never hijacked.
 *  - Each card springs towards its slot with a softer spring the further it is from centre,
 *    so motion ripples outward like a plucked string.
 *  - Cards tilt in 3D toward the centre, images parallax inside, and a blurred glow of the
 *    focused image sits behind the arc.
 *  - Auto-advances gently; pauses on hover, focus, drag, hidden tab or reduced motion.
 * Physics runs in a ref-backed rAF loop; React only re-renders when the focused card changes.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";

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
  gapAngle?: number;
  autoplayMs?: number;
  renderFocus?: (item: ArcItem, index: number) => React.ReactNode;
  className?: string;
  ariaLabel?: string;
};

type Dims = { cardW: number; cardH: number; radius: number; top: number; height: number };

function dimsFor(width: number): Dims {
  if (width < 640) return { cardW: 176, cardH: 248, radius: 720, top: 28, height: 340 };
  if (width < 1024) return { cardW: 206, cardH: 290, radius: 860, top: 32, height: 390 };
  return { cardW: 236, cardH: 330, radius: 1000, top: 36, height: 430 };
}

export function ArcCarousel({ items, initialIndex = 0, gapAngle = 15, autoplayMs = 5200, renderFocus, className, ariaLabel = "Carousel" }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const tiltRef = useRef<Array<HTMLSpanElement | null>>([]);
  const imgRef = useRef<Array<HTMLImageElement | null>>([]);
  const [dims, setDims] = useState<Dims>(() => dimsFor(1200));
  const [focused, setFocused] = useState(initialIndex);
  const [paused, setPaused] = useState(false);

  const n = items.length;
  const s = useRef({
    pos: initialIndex + 2.2, // start off to the side so the arc sweeps in
    vel: 0,
    target: initialIndex,
    cards: items.map(() => ({ a: 0, v: 0 })),
    dragging: false,
    dragStartX: 0,
    dragStartPos: 0,
    lastX: 0,
    lastT: 0,
    dragVel: 0,
    moved: 0,
    wheelTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  });

  const clamp = (v: number) => Math.max(0, Math.min(n - 1, v));
  const pxPerCard = () => (dims.radius * gapAngle * Math.PI) / 180;

  // Reset when the list changes (e.g. city switch)
  useEffect(() => {
    const st = s.current;
    st.target = Math.min(initialIndex, n - 1);
    st.pos = st.target + 2.2;
    st.cards = items.map((_, i) => ({ a: (i - st.pos) * gapAngle, v: 0 }));
    setFocused(st.target);
  }, [items, initialIndex, gapAngle, n]);

  // Responsive sizing
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setDims(dimsFor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Physics loop
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const st = s.current;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(2.2, (now - last) / 16.67); // normalise to 60fps steps
      last = now;

      // Position: soft spring towards target (skipped while dragging)
      if (!st.dragging) {
        if (reduce) {
          st.pos = st.target;
          st.vel = 0;
        } else {
          const k = 0.085, c = 0.74;
          st.vel = (st.vel + (st.target - st.pos) * k * dt) * Math.pow(c, dt);
          st.pos += st.vel * dt;
        }
      }

      let closest = 0, min = Infinity;
      for (let i = 0; i < st.cards.length; i++) {
        const card = st.cards[i];
        const goal = (i - st.pos) * gapAngle;
        if (reduce) {
          card.a = goal;
        } else {
          // Softer spring further from centre → outward ripple
          const dist = Math.min(Math.abs(i - st.pos), 4);
          const k = 0.24 - dist * 0.035;
          const c = 0.62 + dist * 0.03;
          card.v = (card.v + (goal - card.a) * k * dt) * Math.pow(c, dt);
          card.a += card.v * dt;
        }

        const a = card.a;
        const abs = Math.abs(a);
        const t = Math.min(abs / gapAngle, 3);
        const fade = Math.max(0, Math.min(1, 1 - (abs - gapAngle * 1.5) / (gapAngle * 1.6)));
        const scale = 1.04 - Math.min(t, 1) * 0.1 - Math.max(0, t - 1) * 0.03;

        const orbit = orbitRef.current[i];
        if (orbit) {
          orbit.style.transform = `rotate(${a}deg) translateY(${-dims.radius}px) scale(${scale})`;
          orbit.style.opacity = String(fade);
          orbit.style.zIndex = String(1000 - Math.round(abs * 10));
          orbit.style.pointerEvents = fade < 0.2 ? "none" : "auto";
        }
        const tilt = tiltRef.current[i];
        if (tilt) tilt.style.transform = `rotateY(${(-a * 1.1).toFixed(2)}deg)`;
        const im = imgRef.current[i];
        if (im) im.style.transform = `scale(1.18) translateX(${(-a * 1.6).toFixed(2)}px)`;

        if (abs < min) ((min = abs), (closest = i));
      }
      setFocused((p) => (p === closest ? p : closest));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [gapAngle, dims.radius, items]);

  // Autoplay
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || paused || n < 2) return;
    const id = setInterval(() => {
      if (document.hidden || s.current.dragging) return;
      const st = s.current;
      st.target = Math.round(st.target) >= n - 1 ? 0 : Math.round(st.target) + 1;
    }, autoplayMs);
    return () => clearInterval(id);
  }, [paused, n, autoplayMs]);

  // Horizontal trackpad scrub (vertical scroll passes through to the page)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const st = s.current;
      st.target = clamp(st.target + e.deltaX / (pxPerCard() * 1.4));
      if (st.wheelTimer) clearTimeout(st.wheelTimer);
      st.wheelTimer = setTimeout(() => (st.target = Math.round(st.target)), 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  // Drag: follow the pointer, then glide + snap
  const onPointerDown = (e: React.PointerEvent) => {
    const st = s.current;
    st.dragging = true;
    st.dragStartX = st.lastX = e.clientX;
    st.dragStartPos = st.pos;
    st.lastT = performance.now();
    st.dragVel = 0;
    st.moved = 0;
    st.vel = 0;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const st = s.current;
    if (!st.dragging) return;
    const now = performance.now();
    const dx = e.clientX - st.dragStartX;
    st.moved = Math.max(st.moved, Math.abs(dx));
    if (st.moved > 6 && !(e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    let p = st.dragStartPos - dx / pxPerCard();
    if (p < 0) p = p * 0.35; // rubber-band at the ends
    if (p > n - 1) p = n - 1 + (p - (n - 1)) * 0.35;
    st.pos = p;
    const dtMs = Math.max(1, now - st.lastT);
    st.dragVel = -(e.clientX - st.lastX) / pxPerCard() / dtMs; // cards per ms
    st.lastX = e.clientX;
    st.lastT = now;
  };
  const onPointerUp = () => {
    const st = s.current;
    if (!st.dragging) return;
    st.dragging = false;
    st.target = clamp(Math.round(st.pos + st.dragVel * 220));
  };

  const onCardClick = (e: React.MouseEvent, i: number) => {
    if (s.current.moved > 6) return e.preventDefault();
    if (i !== focused) {
      e.preventDefault();
      s.current.target = i;
    }
  };

  const go = (i: number) => (s.current.target = clamp(i));
  const pivotTop = dims.top + dims.cardH / 2 + dims.radius;

  return (
    <div
      className={clsx("relative isolate", className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Blurred glow of the focused image */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 bottom-0 -z-10 overflow-hidden [mask-image:radial-gradient(60%_60%_at_50%_60%,#000,transparent)]">
        {items.map((it, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={it.id}
            src={it.image}
            alt=""
            className="absolute left-1/2 top-1/2 h-[120%] w-[70%] -translate-x-1/2 -translate-y-1/2 object-cover blur-[70px] saturate-150 transition-opacity duration-[1200ms]"
            style={{ opacity: i === focused ? 0.4 : 0 }}
          />
        ))}
      </div>

      {renderFocus && items[focused] && (
        <div aria-live="polite" className="relative min-h-[172px] md:min-h-[188px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={items[focused].id}
              initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderFocus(items[focused], focused)}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      <div
        ref={wrapRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(Math.round(s.current.target) + 1);
          if (e.key === "ArrowLeft") go(Math.round(s.current.target) - 1);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="arc-mask relative w-full cursor-grab touch-pan-y select-none overflow-hidden outline-none active:cursor-grabbing"
        style={{ height: dims.height + 40 }}
      >
        {/* Soft arch glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 z-0 -translate-x-1/2 rounded-[50%_50%_0_0] bg-[radial-gradient(50%_50%_at_50%_0%,rgb(255_106_31/.28),rgb(255_106_31/.05)_60%,transparent_75%)]"
          style={{ top: dims.top + dims.cardH * 0.72, width: dims.radius * 1.9, height: dims.radius }}
        />

        <div className="absolute left-1/2 z-10 h-0 w-0" style={{ top: pivotTop }}>
          {items.map((it, i) => (
            <Link
              key={it.id}
              href={it.href}
              ref={(el) => {
                orbitRef.current[i] = el;
              }}
              onClick={(e) => onCardClick(e, i)}
              draggable={false}
              aria-label={`${it.title}${it.meta ? `, ${it.meta}` : ""}`}
              aria-current={i === focused ? "true" : undefined}
              tabIndex={i === focused ? 0 : -1}
              className="group absolute block will-change-transform [perspective:900px]"
              style={{ width: dims.cardW, height: dims.cardH, left: -dims.cardW / 2, top: -dims.cardH / 2 }}
            >
              <span
                ref={(el) => {
                  tiltRef.current[i] = el;
                }}
                className="absolute inset-0 block [transform-style:preserve-3d]"
              >
                <span
                  className={clsx(
                    "absolute inset-0 overflow-hidden rounded-[28px] bg-ink-3 ring-[3px] ring-white transition-[transform,box-shadow] duration-700 ease-[var(--ease-out-soft)]",
                    i === focused
                      ? "shadow-[0_28px_60px_rgb(120_50_10/.35)] group-hover:-translate-y-2"
                      : "shadow-[0_16px_36px_rgb(120_50_10/.22)]",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={(el) => {
                      imgRef.current[i] = el;
                    }}
                    src={it.image}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover will-change-transform"
                  />
                  <span className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/90" />
                  <span className="absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgb(255_255_255/.10)_50%,transparent_65%)] opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
                  {it.badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur">
                      {it.badge}
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 p-4 text-left text-white">
                    {it.eyebrow && <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">{it.eyebrow}</span>}
                    <span className="mt-0.5 block text-[16px] font-semibold leading-[1.15] tracking-[-0.02em]">{it.title}</span>
                    {it.meta && <span className="num mt-1 block truncate text-[11.5px] text-white/75">{it.meta}</span>}
                  </span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Thumbnail dock — current event grows with an orange countdown ring */}
      <div className="relative z-20 -mt-6 flex justify-center">
        <div className="flex items-center gap-1.5 rounded-full bg-white/70 p-1.5 shadow-[0_12px_30px_rgb(120_50_10/.15)] ring-1 ring-white backdrop-blur-xl" role="tablist" aria-label="Choose event">
          {items.map((it, i) => {
            const on = i === focused;
            return (
              <button
                key={it.id}
                role="tab"
                aria-selected={on}
                aria-label={`Show ${it.title}`}
                onClick={() => go(i)}
                className={clsx(
                  "relative shrink-0 rounded-full transition-[width,height,opacity] duration-500 ease-[var(--ease-out-soft)]",
                  on ? "h-11 w-11" : "h-7 w-7 opacity-60 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image} alt="" draggable={false} className={clsx("absolute rounded-full object-cover transition-all duration-500", on ? "inset-[4px] h-[calc(100%-8px)] w-[calc(100%-8px)]" : "inset-0 h-full w-full")} />
                {on && (
                  <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
                    <circle cx="22" cy="22" r="20" fill="none" stroke="rgb(255 106 31 / .18)" strokeWidth="2.5" />
                    <circle
                      key={`${it.id}-${paused}`}
                      cx="22"
                      cy="22"
                      r="20"
                      fill="none"
                      stroke="var(--color-flame)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray="100"
                      className="arc-ring"
                      style={paused ? { strokeDashoffset: 0 } : { animation: `arc-ring ${autoplayMs}ms linear forwards` }}
                    />
                  </svg>
                )}
              </button>
            );
          })}
          <span className="num pl-1.5 pr-2.5 text-[12.5px] font-semibold text-fg-2">
            {String(focused + 1).padStart(2, "0")}
            <span className="text-fg-3">/{String(n).padStart(2, "0")}</span>
          </span>
        </div>
      </div>

      <style>{`
        @keyframes arc-ring { from { stroke-dashoffset: 100 } to { stroke-dashoffset: 0 } }
        .arc-mask {
          -webkit-mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, #000 62%, transparent 96%);
          -webkit-mask-composite: source-in;
          mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, #000 62%, transparent 96%);
          mask-composite: intersect;
        }
        @media (prefers-reduced-motion: reduce) { .arc-ring { animation: none !important; stroke-dashoffset: 0 !important; } }
      `}</style>
      <p className="sr-only">Drag or swipe the cards, use the left and right arrow keys, or pick an event from the thumbnails. Select the centre card to open it.</p>
    </div>
  );
}

export default ArcCarousel;
