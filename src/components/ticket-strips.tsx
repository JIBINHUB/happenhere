"use client";

/**
 * Expanding ticket strips: events sit as slim ticket spines; one opens wide to show
 * its photo and details. Side by side on desktop, stacked on phones.
 * Advances on its own; pauses on hover/focus and under reduced motion.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { Barcode } from "./barcode";
import { fromPrice } from "./event-card";
import { IArrowRight } from "./icons";

const STEP_MS = 6000;
const dayMonth = (iso: string) => `${fmtDate(iso, { day: "2-digit", month: "2-digit" }).replace("/", ".")}.`;

export function TicketStrips({ events, label }: { events: EventItem[]; label: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (paused || reduce || events.length < 2) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % events.length), STEP_MS);
    return () => clearTimeout(t);
  }, [active, paused, reduce, events.length]);

  return (
    <ul
      aria-label={label}
      className="flex flex-col gap-2 md:h-[480px] md:flex-row"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {events.map((e, i) => {
        const on = i === active;
        const from = fromPrice(e);
        const title = `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`;
        return (
          <li
            key={e.slug}
            className={clsx(
              "relative overflow-hidden rounded-[10px] border border-[#141312]/10 bg-white",
              "transition-[height,flex-grow] duration-700 ease-[var(--ease-out-soft)] md:h-auto md:min-w-0 md:basis-0",
              on ? "h-[420px] md:grow-[7]" : "h-[68px] md:grow",
            )}
          >
            <AnimatePresence initial={false}>
              {on ? (
                <motion.div key="open" className="absolute inset-0 flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                  <div className="relative min-h-0 flex-1 overflow-hidden">
                    <motion.div className="absolute inset-0" initial={{ scale: reduce ? 1 : 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}>
                      <Photo id={e.cover} alt={title} w={1100} className="h-full w-full" />
                    </motion.div>
                    <span className="absolute left-3 top-4 rounded-[4px] bg-[#141312] px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white">
                      {e.category}
                    </span>
                    {/* progress line */}
                    <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]">
                      <motion.span
                        key={`${active}-${paused}`}
                        className="block h-full origin-left bg-flame"
                        initial={{ scaleX: paused || reduce ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: paused || reduce ? 0 : STEP_MS / 1000, ease: "linear" }}
                      />
                    </span>
                  </div>
                  <div className="relative border-t-2 border-dashed border-[#141312]/20">
                    <motion.div
                      className="flex w-full items-end gap-4 p-4 md:min-w-[420px] md:p-5"
                      initial={{ y: reduce ? 0 : 18, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="num text-[34px] font-normal leading-none tracking-[-0.04em] md:text-[42px]">{dayMonth(e.startsAt)}</p>
                        <h3 className="mt-1.5 line-clamp-2 text-[18px] font-semibold leading-[1.15] md:text-[22px]">{title}</h3>
                        <p className="num mt-1 truncate text-[12.5px] text-fg-3">
                          {fmtTime(e.startsAt)} · {e.venue}, {e.city}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <Barcode value={e.slug} className="hidden h-8 w-[110px] md:block" />
                        <Link href={`/events/${e.slug}`} className="group flex h-11 items-center gap-2 rounded-full bg-flame pl-4 pr-1.5 text-[13.5px] font-semibold text-white">
                          <span className="num">{from === 0 ? "Free" : gbp(from)}</span>
                          <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-black transition-transform duration-300 group-hover:translate-x-0.5">
                            <IArrowRight size={15} />
                          </span>
                          <span className="sr-only">View {title}</span>
                        </Link>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key="closed"
                  type="button"
                  onClick={() => setActive(i)}
                  aria-expanded={false}
                  aria-label={`Show ${title}, ${fmtDate(e.startsAt, { day: "numeric", month: "long" })}`}
                  className="group absolute inset-0 flex items-center gap-3 px-3 text-left md:flex-col md:justify-between md:px-0 md:py-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  <span className="num shrink-0 text-[17px] leading-none tracking-[-0.03em] md:text-[19px]">{dayMonth(e.startsAt)}</span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium md:flex md:min-h-0 md:items-center md:overflow-hidden md:[writing-mode:vertical-rl] md:rotate-180">
                    {title}
                  </span>
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full grayscale transition-[filter,transform] duration-500 group-hover:scale-110 group-hover:grayscale-0">
                    <Photo id={e.cover} alt="" w={120} h={120} className="h-full w-full" />
                  </span>
                </motion.button>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
