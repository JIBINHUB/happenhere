"use client";

/**
 * City picker: a quiet outlined pill (white pin, "Events in", city, flipping city code)
 * with a list where the chosen city is a white pill. Manual choice — no location permission.
 */
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CITIES, EVENTS } from "@/lib/data";
import { IPin } from "./icons";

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
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();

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
        className="group relative flex h-[44px] border border-white/10 bg-[#1c1c1f] hover:border-white/20 items-center gap-2.5 rounded-full pl-[5px] pr-4 text-left transition-transform duration-300 active:scale-[0.97]"
      >
        <span className="grid bg-white h-[34px] w-[34px] shrink-0 place-items-center rounded-full text-[#111]">
          <IPin size={15} />
        </span>
        <span className="flex min-w-[78px] flex-col leading-none">
          <span className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-white/55">Events in</span>
          <span className="mt-[3px] text-[14px] font-semibold tracking-[-0.02em]">{city}</span>
        </span>
        {/* city code, flips like a departure board */}
        <span className="num flex text-[10.5px] font-semibold tracking-[0.08em] text-white/50 [perspective:200px]" aria-hidden>
          {code(city).split("").map((ch, i) => (
            <span key={i} className="relative inline-block w-[0.8em] text-center">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={ch + city}
                  className="inline-block"
                  initial={reduce ? false : { rotateX: -90, opacity: 0 }}
                  animate={{ rotateX: 0, opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { rotateX: 90, opacity: 0 }}
                  transition={{ duration: 0.28, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  {ch}
                </motion.span>
              </AnimatePresence>
            </span>
          ))}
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
            className="absolute left-0 top-[52px] z-50 max-h-[340px] w-[260px] origin-top-left overflow-y-auto rounded-[24px] border border-white/10 bg-[#161619]/95 p-1.5 text-fg shadow-[0_24px_60px_rgb(0_0_0/.6)] backdrop-blur-xl outline-none md:left-auto md:right-0 md:origin-top-right"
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
