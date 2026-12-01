"use client";

/**
 * City picker styled as a departure ticket: a red code stub that flips like a station board,
 * a punched tear line, and a custom list of cities. Manual choice — no location permission.
 */
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CITIES, EVENTS } from "@/lib/data";
import { ITicket } from "./icons";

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
        className="group flex h-[58px] items-stretch overflow-hidden rounded-[18px] border border-[#141312]/10 bg-white text-left shadow-[0_10px_26px_rgb(20_19_18/.07)] transition-transform duration-300 active:scale-[0.98]"
      >
        {/* code stub */}
        <span className="flex w-[70px] items-center justify-center bg-flame text-white [perspective:200px]">
          <span className="flex text-[19px] font-bold tracking-[0.04em]" aria-hidden>
            {code(city).split("").map((ch, i) => (
              <span key={i} className="relative inline-block w-[0.82em] text-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={ch + city}
                    className="inline-block"
                    initial={reduce ? false : { rotateX: -90, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { rotateX: 90, opacity: 0 }}
                    transition={{ duration: 0.28, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {ch}
                  </motion.span>
                </AnimatePresence>
              </span>
            ))}
          </span>
        </span>
        {/* tear line with punched notches */}
        <span aria-hidden className="relative w-0 border-l-2 border-dashed border-[#141312]/15">
          <span className="absolute -left-[7px] -top-[7px] h-3 w-3 rounded-full border border-[#141312]/10 bg-ink" />
          <span className="absolute -bottom-[7px] -left-[7px] h-3 w-3 rounded-full border border-[#141312]/10 bg-ink" />
        </span>
        <span className="flex min-w-[132px] flex-col justify-center pl-4 pr-3">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-fg-3">Events in</span>
          <span className="text-[16px] font-semibold leading-tight tracking-[-0.02em]">{city}</span>
        </span>
        <span className="flex items-center pr-4">
          {/* tilts when the list is open */}
          <ITicket
            size={24}
            bold={open}
            className={clsx("transition-[transform,color] duration-300 ease-[var(--ease-out-soft)]", open ? "rotate-0 text-flame" : "-rotate-12 text-fg group-hover:rotate-0")}
          />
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
            className="absolute left-0 top-[66px] z-50 max-h-[340px] w-[270px] origin-top-left overflow-y-auto rounded-[20px] border border-[#141312]/10 bg-white p-1.5 text-fg shadow-[0_24px_60px_rgb(20_19_18/.18)] outline-none md:left-auto md:right-0 md:origin-top-right"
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
                  className={clsx("flex cursor-pointer items-center gap-3 rounded-[14px] px-2 py-2", cursor === i && "bg-tint")}
                >
                  <span className={clsx("num flex h-9 w-12 shrink-0 items-center justify-center rounded-[10px] text-[12px] font-bold tracking-[0.06em]", on ? "bg-flame text-white" : "bg-tint-2 text-fg")}>
                    {code(c)}
                  </span>
                  <span className={clsx("flex-1 text-[14.5px]", on ? "font-semibold" : "font-medium")}>{c}</span>
                  <span className="num pr-1 text-[11px] text-fg-3">{n ? `${n} ${n === 1 ? "event" : "events"}` : "None yet"}</span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
