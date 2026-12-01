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
/** Punched hole on a ticket edge (the strip clips it to a half circle). */
function Notch({ className }: { className: string }) {
  return <span aria-hidden className={clsx("absolute z-10 h-4 w-4 rounded-full border border-white/10 bg-ink", className)} />;
}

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
              "relative overflow-hidden rounded-[24px] border border-white/10",
              !on && i % 2 ? "bg-flame text-white" : "bg-[#18181c] text-white",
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
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.3)_0%,transparent_35%,rgb(0_0_0/.7)_100%)]" />
                    <div className="absolute inset-x-3 top-4 flex max-w-[300px] items-center gap-2.5 rounded-full border border-white/15 bg-black/30 p-1.5 pr-3 text-white backdrop-blur-xl">
                      <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-8 w-8 shrink-0 rounded-full" />
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-[13px] font-medium">{e.host.name}</span>
                        <span className="num block text-[9.5px] uppercase tracking-[0.06em] text-white/60">{e.joined} going</span>
                      </span>
                      <span className="text-[11.5px] font-medium text-sun">{e.category}</span>
                    </div>
                    <h3 className="poster absolute inset-x-4 bottom-4 line-clamp-2 text-[30px] text-white md:bottom-5 md:left-5 md:text-[44px]">{title}</h3>
                    {/* progress line */}
                    <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]">
                      <motion.span
                        key={`${active}-${paused}`}
                        className="block h-full origin-left bg-[image:var(--aurora)]"
                        initial={{ scaleX: paused || reduce ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: paused || reduce ? 0 : STEP_MS / 1000, ease: "linear" }}
                      />
                    </span>
                  </div>
                  <div className="relative border-t-2 border-dashed border-white/20">
                    <Notch className="-left-2 -top-[9px]" />
                    <Notch className="-right-2 -top-[9px]" />
                    <motion.div
                      className="flex w-full items-end gap-4 p-4 md:min-w-[420px] md:p-5"
                      initial={{ y: reduce ? 0 : 18, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="num inline-flex rounded-full bg-sky px-3 py-1 text-[14px] font-semibold">{fmtDate(e.startsAt, { day: "numeric", month: "short" })}</span>
                                                <p className="num mt-2 truncate text-[12.5px] text-fg-3">
                          {fmtTime(e.startsAt)} · {e.venue}, {e.city}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <Barcode value={e.slug} className="hidden h-8 w-[110px] md:block" />
                        <Link href={`/events/${e.slug}`} className="group flex h-11 items-center gap-2 rounded-full bg-flame pl-4 pr-1.5 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_rgb(255_90_36/.35)]">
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
                  className="group absolute inset-0 flex items-stretch text-left md:flex-col"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  {/* stub */}
                  <span className="flex w-[80px] shrink-0 flex-col items-center justify-center gap-1 md:h-[86px] md:w-full">
                    <span className="num text-[18px] leading-none tracking-[-0.03em] md:text-[20px]">{dayMonth(e.startsAt)}</span>
                    <span className="text-[8px] font-semibold uppercase tracking-[0.2em] opacity-60">Admit one</span>
                  </span>
                  {/* tear line */}
                  <span aria-hidden className="relative shrink-0 border-l-2 border-dashed border-current opacity-100 md:border-l-0 md:border-t-2 [border-color:color-mix(in_srgb,currentColor_35%,transparent)]">
                    <Notch className="-left-[9px] -top-2 md:-left-2 md:-top-[9px]" />
                    <Notch className="-bottom-2 -left-[9px] md:-right-2 md:bottom-auto md:left-auto md:-top-[9px]" />
                  </span>
                  {/* body */}
                  <span className="flex min-w-0 flex-1 items-center px-3 md:min-h-0 md:justify-center md:overflow-hidden md:px-0 md:py-4">
                    <span className="truncate text-[14px] font-semibold md:max-h-full md:rotate-180 md:text-[15px] md:[writing-mode:vertical-rl]">{title}</span>
                  </span>
                  <span aria-hidden className="relative shrink-0 border-l-2 border-dashed md:border-l-0 md:border-t-2 [border-color:color-mix(in_srgb,currentColor_35%,transparent)]">
                    <Notch className="-left-[9px] -top-2 md:-left-2 md:-top-[9px]" />
                    <Notch className="-bottom-2 -left-[9px] md:-right-2 md:bottom-auto md:left-auto md:-top-[9px]" />
                  </span>
                  <span className="flex w-[62px] shrink-0 flex-col items-center justify-center px-2 md:h-[76px] md:w-full">
                    <Barcode value={e.slug} className="h-8 w-full transition-transform duration-500 group-hover:scale-y-125 md:h-9 md:max-w-[84px]" />
                    <span className="num mt-1 hidden text-[10px] uppercase md:block">{fromPrice(e) === 0 ? "Free" : gbp(fromPrice(e))}</span>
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
