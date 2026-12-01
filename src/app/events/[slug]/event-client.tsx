"use client";

import { withTransition } from "@/components/page-transitions";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { EventItem, gbp } from "@/lib/data";
import { useBooking } from "@/lib/booking";
import { IHeart, IMinus, IPlus, IShare, IX } from "@/components/icons";
import { Pill } from "@/components/ui";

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
      <button onClick={() => setLiked((v) => !v)} aria-pressed={liked} aria-label={liked ? "Remove from favourites" : "Add to favourites"} className="glass-btn grid h-12 w-12 place-items-center rounded-full">
        <motion.span animate={{ scale: liked ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.35 }} className={liked ? "text-flame" : ""}>
          <IHeart filled={liked} />
        </motion.span>
      </button>
      <button onClick={share} aria-label="Share event" className="glass-btn grid h-12 w-12 place-items-center rounded-full">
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
  const total = event.tiers.reduce((s, t) => s + (qty[t.id] ?? 0) * t.pricePence, 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);

  const go = () => {
    if (event.seating === "reserved") return withTransition(() => router.push(`/events/${event.slug}/seats`));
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
      <div className="fixed inset-x-0 bottom-0 z-40 lg:left-auto lg:right-8 lg:bottom-6 lg:w-[calc(50%-52px)] lg:max-w-[580px]">
        <div className="flex items-center justify-between gap-4 nav-raised border-t border-line px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5 lg:rounded-[22px] lg:border lg:p-3 lg:pl-6">
          <div>
            <p className="text-[11.5px] text-fg-3">from</p>
            <p className="num text-[26px] font-semibold leading-none tracking-[-0.03em]">
              {fromPence === 0 ? "Free" : gbp(fromPence)} {fromPence > 0 && <span className="text-[13px] font-normal text-fg-3">/ person</span>}
            </p>
            {scarce && <p className="mt-1 flex items-center gap-1.5 text-[12px] text-flame"><span className="h-1.5 w-1.5 rounded-full bg-flame" /> {scarce}</p>}
          </div>
          <Pill onClick={go} variant="flame" size="lg" arrow>Get tickets</Pill>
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
