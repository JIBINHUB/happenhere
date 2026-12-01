"use client";

/**
 * City picker: grey pin, bold city with a chevron and a quiet line beneath, opening a list
 * where the chosen city is a white pill. Manual choice — no location permission.
 */
import { useEffect, useId, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { CITIES, EVENTS } from "@/lib/data";

const CODES: Record<string, string> = {
  London: "LDN",
  Manchester: "MAN",
  Birmingham: "BHM",
  Bristol: "BRS",
  Leeds: "LDS",
  Edinburgh: "EDI",
  Glasgow: "GLA",
  Cardiff: "CDF",
  Belfast: "BFS",
};
const code = (c: string) => CODES[c] ?? c.slice(0, 3).toUpperCase();
const pad = (n: number) => String(n).padStart(2, "0");
const countFor = (c: string) => EVENTS.filter((e) => e.city === c).length;

export function LocationPill() {
  const [city, setCity] = useState("London");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    try {
      const c = localStorage.getItem("hh.city");
      if (c) setCity(c);
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const show = () => {
    setCursor(Math.max(0, CITIES.indexOf(city)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const choose = (c: string) => {
    setCity(c);
    try { localStorage.setItem("hh.city", c); } catch {}
    window.dispatchEvent(new CustomEvent("hh:city", { detail: c }));
    close();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Tab") return close();
    const move = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (move) {
      e.preventDefault();
      setCursor((i) => (i + move + CITIES.length) % CITIES.length);
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(CITIES[cursor]);
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => (open ? close() : show())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Your city: ${city}. Change city`}
        className="group flex items-center gap-2 text-left md:gap-3 transition-opacity duration-200 hover:opacity-85 active:opacity-70"
      >
        {/* pin with a gradient fill and a soft pulse, like a live location marker */}
        <span aria-hidden className="relative grid h-8 w-8 shrink-0 place-items-center md:h-10 md:w-10">
          <span className="bx-pin-pulse absolute inset-1 rounded-full" />
          <svg viewBox="0 0 24 24" className="bx-pin relative h-[26px] w-[26px] md:h-8 md:w-8">
            <defs>
              <linearGradient id={`pin${gid}`} x1="5" y1="22" x2="19" y2="3" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#7b2ff7" />
                <stop offset="0.55" stopColor="#f012b4" />
                <stop offset="1" stopColor="#ff9a5e" />
              </linearGradient>
            </defs>
            <path fill={`url(#pin${gid})`} d="M12 22s7-6.1 7-12.2A7 7 0 0 0 5 9.8C5 15.9 12 22 12 22z" />
            <circle cx="12" cy="9.8" r="2.6" fill="var(--color-ink)" />
          </svg>
        </span>
        <span className="flex flex-col leading-tight">
          <span className="flex items-center gap-1 text-[15px] font-semibold tracking-[-0.02em] md:gap-1.5 md:text-[19px] md:tracking-[-0.025em]">
            {city}
            <svg viewBox="0 0 24 24" aria-hidden className={`h-3.5 w-3.5 text-white/70 md:h-4 md:w-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}>
              <path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="mt-0.5 text-[11.5px] text-white/55 md:text-[13.5px]">
            {countFor(city) ? `${countFor(city)} ${countFor(city) === 1 ? "event" : "events"} near you` : "United Kingdom"}
          </span>
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            role="listbox"
            aria-label="Choose your city"
            aria-activedescendant={`city-${CITIES[cursor]}`}
            tabIndex={-1}
            onKeyDown={onKey}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[56px] z-50 max-h-[340px] w-[260px] origin-top-right overflow-y-auto rounded-[24px] border border-white/10 bg-[#161619]/95 p-1.5 text-fg shadow-[0_24px_60px_rgb(0_0_0/.6)] backdrop-blur-xl outline-none"
          >
            {CITIES.map((c, i) => {
              const on = c === city;
              const n = countFor(c);
              return (
                <li
                  key={c}
                  id={`city-${c}`}
                  role="option"
                  aria-selected={on}
                  onClick={() => choose(c)}
                  onPointerEnter={() => setCursor(i)}
                  className={clsx("flex cursor-pointer items-center gap-3 rounded-full px-4 py-2.5 transition-colors", on ? "bg-white text-[#111]" : cursor === i && "bg-white/[0.07]")}
                >
                  <span className={clsx("num w-8 shrink-0 text-[11px] font-semibold tracking-[0.08em]", on ? "text-black/45" : "text-fg-3")}>{code(c)}</span>
                  <span className={clsx("flex-1 text-[14.5px]", on ? "font-semibold" : "font-medium")}>{c}</span>
                  <span className={clsx("num text-[11px]", on ? "text-black/50" : "text-fg-3")}>{n ? pad(n) : "—"}</span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
