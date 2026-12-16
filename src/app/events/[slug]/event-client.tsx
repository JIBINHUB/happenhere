"use client";

import { goBack, useWarm, withTransition } from "@/components/page-transitions";
import { circleOpen } from "@/components/flow-motion";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { EventItem, gbp } from "@/lib/data";
import { useBooking } from "@/lib/booking";
import { track } from "@/components/analytics";
import { IBookmark, IChevronDown, IChevronLeft, IChevronRight, IHeart, IMinus, IPlus, IShare, IX } from "@/components/icons";
import { Photo, Pill } from "@/components/ui";

export function EventActions({ title }: { title: string }) {
  const [liked, setLiked] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href });
      else await navigator.clipboard.writeText(location.href);
    } catch {}
  };
  return (
    <div className="flex items-center gap-2">
      <button onClick={() => setLiked((v) => !v)} aria-pressed={liked} aria-label={liked ? "Remove from favourites" : "Add to favourites"} className="glass-btn grid h-10 w-10 place-items-center rounded-full">
        <motion.span animate={{ scale: liked ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.35 }} className={liked ? "text-flame" : ""}>
          <IHeart filled={liked} />
        </motion.span>
      </button>
      <button onClick={share} aria-label="Share event" className="glass-btn grid h-10 w-10 place-items-center rounded-full">
        <IShare />
      </button>
    </div>
  );
}

export function TicketCta({ event, fromPence, scarce }: { event: EventItem; fromPence: number; scarce?: string }) {
  const router = useRouter();
  const { setDraft } = useBooking();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  // Seated events: load the seat map in the background so "Get tickets" opens it straight away
  const warm = useWarm();
  useEffect(() => {
    if (event.seating !== "reserved") return;
    const t = window.setTimeout(() => warm(`/events/${event.slug}/seats`), 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.slug, event.seating]);
  const total = event.tiers.reduce((s, t) => s + (qty[t.id] ?? 0) * t.pricePence, 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  // Google Analytics: someone looked at this event
  useEffect(() => {
    track("view_item", { currency: "GBP", value: fromPence / 100, items: [{ item_id: event.slug, item_name: event.title, item_category: event.category, price: fromPence / 100 }] });
  }, [event.slug, event.title, event.category, fromPence]);

  const go = (ev?: React.MouseEvent<HTMLElement>) => {
    // Seated events: the button grows into a dark circle that opens the seat map
    if (event.seating === "reserved") return ev?.currentTarget ? circleOpen(ev.currentTarget, () => withTransition(() => router.push(`/events/${event.slug}/seats`))) : withTransition(() => router.push(`/events/${event.slug}/seats`));
    setOpen(true);
  };

  const checkout = () => {
    setDraft({
      eventSlug: event.slug,
      performance: event.startsAt,
      seats: [],
      gaQty: event.tiers.filter((t) => qty[t.id]).map((t) => ({ tierId: t.id, qty: qty[t.id], pricePence: t.pricePence })),
    });
    withTransition(() => router.push("/checkout"));
  };

  return (
    <>
      <div className="bx-cta fixed inset-x-0 bottom-0 z-40 lg:left-auto lg:right-8 lg:bottom-6 lg:w-[calc(50%-52px)] lg:max-w-[580px]">
        {/* Google-style buy bar (like Google Play's install bar): solid surface, rounded top on phones, filled pill button */}
        <div className="bx-gbar flex items-center justify-between gap-4 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-4 lg:py-3.5 lg:pl-6 lg:pr-3.5">
          <div className="min-w-0">
            <p className="num whitespace-nowrap text-[20px] font-medium leading-[26px] text-[#e3e3e3]">
              {fromPence === 0 ? "Free" : <><span className="text-[14px] font-normal tracking-[0.25px] text-[#c4c7c5]">From </span>{gbp(fromPence)}</>}
            </p>
            <p className="mt-0.5 truncate text-[13px] leading-[18px] tracking-[0.25px] text-[#c4c7c5]">
              {fromPence > 0 && "per person"}{fromPence > 0 && scarce && " · "}{scarce && <span className="font-medium text-[#ffb59b]">{scarce}</span>}
            </p>
          </div>
          <button type="button" onClick={go} className="bx-gbtn">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z" /><path stroke="currentColor" strokeWidth="2" strokeDasharray="2 2.2" d="M14 7v10" /></svg>
            Get tickets
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60  md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Choose tickets"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[520px] rounded-t-[22px] border border-hair bg-ink-2 p-6 md:rounded-[22px]"
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Choose tickets</h2>
                <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-tint"><IX size={18} /></button>
              </div>
              <ul className="mt-5 space-y-2">
                {event.tiers.map((t) => {
                  const n = qty[t.id] ?? 0;
                  const soldOut = t.remaining === 0;
                  return (
                    <li key={t.id} className="flex items-center justify-between rounded-[22px] bg-tint p-4">
                      <div>
                        <p className="text-[15px]">{t.name}</p>
                        <p className="num mt-1 text-[13px] text-fg-2">{soldOut ? "Sold out" : gbp(t.pricePence)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button aria-label={`Remove one ${t.name}`} disabled={!n} onClick={() => setQty({ ...qty, [t.id]: n - 1 })} className="grid h-9 w-9 place-items-center rounded-full border border-hair disabled:opacity-30"><IMinus size={16} /></button>
                        <span className="num w-5 text-center" aria-live="polite">{n}</span>
                        <button aria-label={`Add one ${t.name}`} disabled={soldOut || n >= Math.min(10, t.remaining)} onClick={() => setQty({ ...qty, [t.id]: n + 1 })} className="grid h-9 w-9 place-items-center rounded-full bg-fg text-ink disabled:opacity-30"><IPlus size={16} /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 flex items-center justify-between">
                <p className="text-fg-2"><span className="num text-fg">{count}</span> tickets</p>
                <p className="num text-[20px]">{gbp(total) === "Free" && count ? "Free" : gbp(total)}</p>
              </div>
              <Pill onClick={checkout} disabled={!count} variant="flame" size="lg" className="mt-5 w-full">Continue</Pill>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Phone-only top bar that slides in once the poster has scrolled away, carrying the title and actions. */
export function StickyBar({ title }: { title: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const end = document.getElementById("event-hero-end");
    if (!end) return;
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "-72px 0px 0px 0px" });
    io.observe(end);
    return () => io.disconnect();
  }, []);
  return (
    <div
      className={clsx(
        "fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-[rgb(12_11_22/.82)] backdrop-blur-xl transition-[transform,opacity] duration-300 ease-[var(--ease-out-soft)] lg:hidden",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-full opacity-0",
      )}
      aria-hidden={!shown}
    >
      <div className="flex items-center gap-2 px-3 pb-2.5 pt-[max(10px,env(safe-area-inset-top))]">
        <BackButton tabIndex={shown ? 0 : -1} className="grid h-10 w-10 shrink-0 place-items-center rounded-full">
          <IChevronLeft size={22} />
        </BackButton>
        <p className="min-w-0 flex-1 truncate text-[15.5px] font-semibold tracking-[-0.01em]">{title}</p>
        <div className="scale-[0.84] origin-right"><EventActions title={title} /></div>
      </div>
    </div>
  );
}

/** Long text clamped to a few lines with a quiet Read more / Read less toggle. */
export function ReadMore({ children, lines = 4 }: { children: React.ReactNode; lines?: number }) {
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setLong(el.scrollHeight > el.clientHeight + 2);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div>
      <div ref={ref} className={clsx("text-[15px] leading-relaxed text-fg-2", !open && "overflow-hidden", !open && long && "[mask-image:linear-gradient(#000_55%,transparent)]")} style={open ? undefined : { maxHeight: `${lines * 1.625}em` }}>
        {children}
      </div>
      {(long || open) && <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-2 inline-flex items-center gap-1 text-[13.5px] font-semibold text-fg">
        {open ? "Read less" : "Read more"}
        <IChevronDown size={16} className={clsx("transition-transform", open && "rotate-180")} />
      </button>}
    </div>
  );
}

/** Goes back to the page the visitor came from; opened directly, it goes to the home page. */
export function BackButton({ className, tabIndex, children }: { className?: string; tabIndex?: number; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Back"
      tabIndex={tabIndex}
      className={className}
      onClick={() => goBack(router, "/")}
    >
      {children}
    </button>
  );
}

type Artist = { name: string; photo?: string; role?: string };
const LETTER_BG = ["#4285F4", "#EA4335", "#34A853", "#FBBC05"];

/**
 * Lineup slider: one big card in the middle, its neighbours smaller and peeking in at the sides.
 * Cards snap to the centre and grow or shrink as they move.
 */
export function LineupCarousel({ artists }: { artists: Artist[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [all, setAll] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cards = [...el.children] as HTMLElement[];
    let raf = 0;
    const paint = () => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const c of cards) {
        const d = Math.min(1, Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth);
        const inner = c.firstElementChild as HTMLElement;
        inner.style.transform = `scale(${1 - d * 0.14})`;
        inner.style.opacity = String(1 - d * 0.35);
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    // open on the first artist, centred
    const start = cards[0];
    if (start) el.scrollLeft = start.offsetLeft + start.offsetWidth / 2 - el.clientWidth / 2;
    paint();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div>
      <ul
        ref={ref}
        className="no-scrollbar -mx-5 mt-3.5 flex snap-x snap-mandatory overflow-x-auto px-[calc(50vw-31vw)] py-1 [mask-image:linear-gradient(90deg,transparent,#000_16%,#000_84%,transparent)] lg:mx-0 lg:px-[calc(50%-130px)] lg:[mask-image:linear-gradient(90deg,transparent,#000_22%,#000_78%,transparent)]"
        aria-label="Artists"
      >
        {artists.map((a, i) => (
          <li key={a.name} className="w-[62vw] shrink-0 snap-center px-1.5 lg:w-[260px]">
            <div className="card origin-center overflow-hidden rounded-[20px] p-1.5 transition-[transform,opacity] duration-150 ease-out will-change-transform">
              {a.photo ? (
                <Photo id={a.photo} alt={a.name} w={440} h={550} className="aspect-[4/5] w-full rounded-[15px]" />
              ) : (
                <span className="grid aspect-[4/5] w-full place-items-center rounded-[15px] text-[56px] font-semibold text-white" style={{ background: LETTER_BG[i % 4] }} aria-hidden>{a.name[0]}</span>
              )}
              <div className="flex items-center gap-2 px-2 pb-1.5 pt-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold leading-tight">{a.name}</p>
                  {a.role && <p className="mt-0.5 truncate text-[12.5px] text-fg-3">{a.role}</p>}
                </div>
                <button
                  onClick={() => setSaved((s) => ({ ...s, [a.name]: !s[a.name] }))}
                  aria-pressed={!!saved[a.name]}
                  aria-label={saved[a.name] ? `Stop following ${a.name}` : `Follow ${a.name}`}
                  className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-[11px] border border-white/[0.12] transition-colors", saved[a.name] ? "bg-white text-[#14112b]" : "text-fg-2 hover:bg-white/10")}
                >
                  <IBookmark size={17} bold={!!saved[a.name]} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex justify-center">
        <button onClick={() => setAll((v) => !v)} aria-expanded={all} className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-4 py-2 text-[13.5px] font-medium transition-colors hover:bg-white/15">
          {all ? "Show less" : "Explore full lineup"}
          <IChevronRight size={16} className={clsx("transition-transform", all && "rotate-90")} />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {all && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            {artists.map((a, i) => (
              <li key={a.name} className="flex items-center gap-3 border-b border-white/[0.07] py-3 first:mt-3 last:border-b-0">
                {a.photo ? (
                  <Photo id={a.photo} alt="" w={96} h={96} className="h-11 w-11 shrink-0 rounded-full" />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[17px] font-semibold text-white" style={{ background: LETTER_BG[i % 4] }} aria-hidden>{a.name[0]}</span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-medium">{a.name}</span>
                  {a.role && <span className="block truncate text-[13px] text-fg-3">{a.role}</span>}
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
