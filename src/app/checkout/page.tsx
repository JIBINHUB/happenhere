"use client";

import { withTransition } from "@/components/page-transitions";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { fmtDate, fmtTime, gbp } from "@/lib/data";
import { useEvent } from "@/lib/events";
import { newHoldToken, useBooking } from "@/lib/booking";
import { HOLD_SECONDS, confirmBooking, releaseHold } from "@/lib/seats-api";
import { track } from "@/components/analytics";
import { IArrowLeft, IShield } from "@/components/icons";
import { Photo, Pill } from "@/components/ui";


export default function Checkout() {
  const router = useRouter();
  const { draft, addTicket, setDraft } = useBooking();
  const [left, setLeft] = useState(HOLD_SECONDS);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  // Count down to the end of the Supabase seat hold
  useEffect(() => {
    const tick = () => setLeft(draft?.heldUntil ? Math.max(0, Math.round((draft.heldUntil - Date.now()) / 1000)) : (s) => Math.max(0, s - 1));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [draft?.heldUntil]);

  // Time's up: let the seats go straight away so others (or this visitor) can pick them again
  const seated = !!draft?.seats.length;
  useEffect(() => {
    if (left === 0 && seated && draft?.holdToken) releaseHold(draft.holdToken).catch(() => {});
  }, [left, seated, draft?.holdToken]);

  const { event, ready } = useEvent(draft?.eventSlug);
  const lines = useMemo(() => {
    if (!draft || !event) return [];
    if (draft.seats.length) {
      const byTier = new Map<string, string[]>();
      draft.seats.forEach((s) => byTier.set(s.tierId, [...(byTier.get(s.tierId) ?? []), s.id]));
      return [...byTier].map(([tierId, ids]) => {
        const t = event.tiers.find((x) => x.id === tierId)!;
        return { name: t.name, detail: ids.join(", "), qty: ids.length, unit: t.pricePence };
      });
    }
    return (draft.gaQty ?? []).map((g) => {
      const t = event.tiers.find((x) => x.id === g.tierId)!;
      return { name: t.name, detail: "General admission", qty: g.qty, unit: t.pricePence };
    });
  }, [draft, event]);

  // Google Analytics: checkout opened (once per basket)
  const gaItems = event ? lines.map((l) => ({ item_id: event.slug, item_name: event.title, item_variant: l.name, price: l.unit / 100, quantity: l.qty })) : [];
  const gaValue = lines.reduce((s, l) => s + l.qty * l.unit, 0) / 100;
  const gaKey = event && lines.length ? `${event.slug}|${draft?.performance}|${gaValue}` : "";
  useEffect(() => {
    if (gaKey) track("begin_checkout", { currency: "GBP", value: gaValue, items: gaItems });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gaKey]);

  if (draft && !event && !ready) return <div className="py-32 text-center text-fg-3">Loading…</div>;
  if (!draft || !event) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-32 text-center">
        <p className="font-display text-[24px]">Nothing in your basket.</p>
        <Pill href="/discover" className="mt-6">Find an event</Pill>
      </div>
    );
  }

  const total = lines.reduce((s, l) => s + l.qty * l.unit, 0);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const expired = seated && left === 0;
  const pct = Math.min(1, left / HOLD_SECONDS);

  const pay = async () => {
    setPaying(true);
    setError("");
    const ref = `BX-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1e6)).padStart(6, "0")}`;
    const label = lines.map((l) => `${l.qty}× ${l.name}`).join(", ");
    const seats = draft.seats.map((s) => s.id);
    try {
      await confirmBooking({
        ref, slug: event.slug, performance: draft.performance, seats, quantity: lines.reduce((n, l) => n + l.qty, 0),
        label, totalPence: total, name: name.trim(), email: email.trim(), token: draft.holdToken,
      });
    } catch (e) {
      setError(/expired/i.test(String((e as { message?: string })?.message)) ? "Your seat hold has run out. Please choose your seats again." : "We couldn't confirm your booking. Please try again.");
      setPaying(false);
      return;
    }
    track("purchase", { transaction_id: ref, currency: "GBP", value: total / 100, items: lines.map((l) => ({ item_id: event.slug, item_name: event.title, item_variant: l.name, price: l.unit / 100, quantity: l.qty })) });
    newHoldToken();
    addTicket({ ref, eventSlug: event.slug, performance: draft.performance, seats, label, totalPence: total, name: name.trim() });
    setDraft(null);
    withTransition(() => router.push(`/tickets/${ref}`));
  };

  const urgent = !expired && seated && left <= 30;
  const ticketCount = lines.reduce((n, l) => n + l.qty, 0);
  const canPay = !expired && !paying && agree && !!email && !!name;

  return (
    <div className="mx-auto max-w-[560px] px-5 pb-40 pt-6">
      <div className="flex items-center gap-3">
        <button onClick={() => withTransition(() => router.back(), "back")} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full hover:bg-tint-2"><IArrowLeft /></button>
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">Booking summary</h1>
          <p className="text-[12.5px] text-fg-3">Step 2 of 2 · Your details</p>
        </div>
      </div>

      {/* Hold timer: slim banner with a draining bar */}
      {seated && (
        <div className={clsx("mt-5 overflow-hidden rounded-[18px] border", expired ? "border-white/10 bg-white/[0.04]" : urgent ? "border-flame/60 bg-flame/15" : "border-white/10 bg-white/[0.05]")} role="timer" aria-label={expired ? "Seat hold expired" : `Seats held for ${mm} minutes ${ss} seconds`}>
          <div className="flex items-center gap-3 px-4 py-3">
            <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-full", expired ? "bg-white/10" : "bg-[linear-gradient(135deg,#f7b32b,#ff5a24_55%,#f012b4)]")}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9.5 2.5h5" /></svg>
            </span>
            <p className="min-w-0 flex-1 text-[13.5px] leading-snug">
              {expired ? <>Time&rsquo;s up. Your seats were released; they may still be free.</> : <>Complete your booking in <span className={clsx("num font-semibold", urgent && "text-flame-2")}>{mm}:{ss}</span></>}
            </p>
            {!expired && <span className="num rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-track-fg">On hold</span>}
          </div>
          <div className="h-1 bg-white/10" aria-hidden>
            <div className="h-full bg-[linear-gradient(90deg,#f7b32b,#ff5a24_50%,#f012b4)] transition-[width] duration-1000 ease-linear" style={{ width: `${pct * 100}%` }} />
          </div>
        </div>
      )}

      {/* The ticket */}
      <section className="relative mt-4 drop-shadow-[0_24px_48px_rgb(0_0_0/.35)]" aria-label="Your tickets">
        <div className="overflow-hidden rounded-t-[22px] bg-[linear-gradient(160deg,#1d1b4f,#14123a_60%,#0f0d2e)] p-5">
          <div className="flex gap-4">
            <Photo id={event.poster ?? event.thumb ?? event.cover} alt="" w={300} h={420} className="aspect-[5/7] w-[84px] shrink-0 rounded-[14px] border border-white/10" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-flame-2">{event.category ?? "Live event"}</p>
              <p className="mt-1 text-[18px] font-semibold leading-tight tracking-[-0.02em]">{event.title}{event.subtitle && <span className="text-fg-2"> {event.subtitle}</span>}</p>
              <p className="num mt-2 text-[13px] text-fg-2">{fmtDate(draft.performance, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {fmtTime(draft.performance)}</p>
              <p className="mt-0.5 truncate text-[13px] text-fg-3">{event.venue}, {event.city}</p>
            </div>
          </div>
          {draft.seats.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-3">{ticketCount} {ticketCount === 1 ? "seat" : "seats"}</span>
              {draft.seats.map((s) => (
                <span key={s.id} className="num rounded-[8px] border border-white/15 bg-white/[0.07] px-2 py-0.5 text-[12.5px] font-semibold">{s.id}</span>
              ))}
            </div>
          )}
        </div>

        {/* Perforation */}
        <div className="relative h-6 bg-[#120f34]" aria-hidden>
          <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0b0b2b]" />
          <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0b0b2b]" />
          <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-white/15" />
        </div>

        <div className="rounded-b-[22px] bg-[linear-gradient(180deg,#120f34,#17154a)] px-5 pb-5 pt-1">
          <ul className="space-y-3">
            {lines.map((l) => (
              <li key={l.name} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[14.5px] font-medium">{l.name} <span className="num text-fg-3">× {l.qty}</span></p>
                  <p className="num text-[12px] text-fg-3">{l.detail} · {gbp(l.unit)} each</p>
                </div>
                <span className="num text-[14.5px]">{gbp(l.qty * l.unit)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between text-[13px] text-fg-3">
              <span>Booking fee</span><span className="num text-track-fg">Free</span>
            </li>
          </ul>
          <div className="mt-4 flex items-end justify-between rounded-[16px] bg-[linear-gradient(100deg,rgb(247_179_43/.16),rgb(255_90_36/.16)_45%,rgb(240_18_180/.16))] px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-2">Amount payable</p>
              <p className="text-[11.5px] text-fg-3">Includes all fees and VAT</p>
            </div>
            <p className="num text-[24px] font-semibold tracking-[-0.02em]">{gbp(total)}</p>
          </div>
        </div>
      </section>

      {/* Contact details */}
      <form id="checkout-form" className="mt-6 rounded-[22px] border border-white/10 bg-white/[0.04] p-5" onSubmit={(e) => { e.preventDefault(); if (canPay) pay(); }}>
        <h2 className="text-[15px] font-semibold">Send my tickets to</h2>
        <p className="text-[12.5px] text-fg-3">Your e-tickets and QR codes go to this email.</p>
        <label className="mt-4 block">
          <span className="label">Name on the tickets</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Full name" className="mt-2 h-13 w-full rounded-[16px] border border-hair bg-tint px-4 py-3.5 text-[15px] outline-none placeholder:text-fg-3 focus:border-flame/60" />
        </label>
        <label className="mt-3 block">
          <span className="label">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.co.uk" className="mt-2 h-13 w-full rounded-[16px] border border-hair bg-tint px-4 py-3.5 text-[15px] outline-none placeholder:text-fg-3 focus:border-flame/60" />
        </label>
        <label className="mt-4 flex items-start gap-3 text-[13px] text-fg-2">
          <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-[#ff5a24]" />
          <span>I agree to the organiser&apos;s terms: {event.terms}</span>
        </label>
      </form>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-[12px] text-fg-3">
        <IShield size={14} /> Demo checkout: no payment is taken. Card payments will run through Stripe.
      </p>

      {/* Sticky pay bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0b0b2b]/90 backdrop-blur-md">
        <div className="mx-auto max-w-[560px] px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
          {error && <p role="alert" className="mb-2 text-center text-[13px] text-flame-2">{error}</p>}
          {expired ? (
            <Pill href={`/events/${event.slug}/seats`} variant="flame" size="lg" className="w-full">Choose seats again</Pill>
          ) : (
            <div className="flex items-center gap-4">
              <div className="shrink-0">
                <p className="num text-[20px] font-semibold leading-none">{gbp(total)}</p>
                <p className="mt-1 text-[11.5px] text-fg-3">{ticketCount} {ticketCount === 1 ? "ticket" : "tickets"}</p>
              </div>
              <button type="submit" form="checkout-form" disabled={!canPay} className="h-13 flex-1 rounded-full bg-[linear-gradient(100deg,#f7b32b,#ff5a24_45%,#f012b4)] py-3.5 text-[15.5px] font-semibold text-white shadow-[0_10px_30px_rgb(255_90_36/.35)] transition-opacity disabled:opacity-40">
                {paying ? "Confirming…" : "Proceed to pay"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
