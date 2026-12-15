"use client";

import { withTransition } from "@/components/page-transitions";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fmtDate, fmtTime, gbp } from "@/lib/data";
import { useEvent } from "@/lib/events";
import { useBooking } from "@/lib/booking";
import { confirmBooking } from "@/lib/seats-api";
import { track } from "@/components/analytics";
import { IArrowLeft, IShield } from "@/components/icons";
import { MonoPill, Photo, Pill } from "@/components/ui";

const HOLD_SECONDS = 8 * 60; // proposed hold window; configurable server-side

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
  const expired = left === 0;
  const pct = left / HOLD_SECONDS;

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
    addTicket({ ref, eventSlug: event.slug, performance: draft.performance, seats, label, totalPence: total, name: name.trim() });
    setDraft(null);
    withTransition(() => router.push(`/tickets/${ref}`));
  };

  return (
    <div className="mx-auto max-w-[560px] px-5 pt-8">
      <button onClick={() => withTransition(() => router.back(), "back")} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full hover:bg-tint-2"><IArrowLeft /></button>
      <h1 className="font-display mt-4 text-[30px] leading-[1.05]">Checkout</h1>

      {/* Hold timer – Aura "Day 14/30" card */}
      <div className="relative mt-6 overflow-hidden rounded-[22px] card p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="label">Seats held for you</p>
            <p className="num mt-2 text-[34px] leading-none" aria-live="off">{mm}:{ss}</p>
          </div>
          <MonoPill tone={expired ? "dark" : "track"}>{expired ? "Expired" : "On hold"}</MonoPill>
        </div>
        <div className="mt-5 grid grid-cols-12 gap-1.5" aria-hidden>
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="aspect-square rounded-full transition-colors duration-700" style={{ background: i < Math.ceil(pct * 12) ? "var(--color-flame)" : "rgb(255 255 255 / .12)" }} />
          ))}
        </div>
        <p className="mt-4 text-[12.5px] text-fg-3">When the timer ends your seats are released for others. Your seats are reserved for you until then.</p>
      </div>

      {/* Order */}
      <div className="mt-3 overflow-hidden rounded-[22px] card text-fg">
        <div className="flex items-center gap-4 border-b border-hair p-5">
          <Photo id={event.thumb ?? event.cover} alt="" w={200} h={200} className="h-16 w-16 rounded-[22px]" />
          <div className="min-w-0">
            <p className="truncate text-[18px] font-semibold tracking-[-0.02em]">{event.title} {event.subtitle}</p>
            <p className="num text-[12.5px] text-fg-2">{fmtDate(draft.performance, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(draft.performance)} · {event.venue}</p>
          </div>
        </div>
        <ul className="divide-y divide-black/8 px-5">
          {lines.map((l) => (
            <li key={l.name} className="flex items-center justify-between py-4">
              <div>
                <p className="text-[15px] font-medium">{l.qty} × {l.name}</p>
                <p className="num text-[12px] text-fg-3">{l.detail}</p>
              </div>
              <span className="num text-[15px]">{gbp(l.qty * l.unit)}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between bg-tint px-5 py-4">
          <div>
            <p className="label text-fg-3">Total to pay</p>
            <p className="text-[12px] text-fg-3">Includes all mandatory fees and VAT</p>
          </div>
          <MonoPill tone="light" className="h-10 text-[16px]">{gbp(total)}</MonoPill>
        </div>
      </div>

      <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); pay(); }}>
        <label className="block">
          <span className="label">Name on the tickets</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Full name" className="mt-2 h-14 w-full rounded-[22px] border border-hair bg-tint px-5 text-[15px] outline-none placeholder:text-fg-3 focus:border-hair" />
        </label>
        <label className="block">
          <span className="label">Email for your tickets</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.co.uk" className="mt-2 h-14 w-full rounded-[22px] border border-hair bg-tint px-5 text-[15px] outline-none placeholder:text-fg-3 focus:border-hair" />
        </label>
        <label className="flex items-start gap-3 text-[13.5px] text-fg-2">
          <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 accent-[#ff5a24]" />
          <span>I agree to the organiser&apos;s terms: {event.terms}</span>
        </label>
        <Pill type="submit" variant="white" size="lg" className="w-full" disabled={expired || paying || !agree || !email || !name}>
          {paying ? "Confirming…" : <>Pay <span className="num">{gbp(total)}</span></>}
        </Pill>
        <p className="flex items-center justify-center gap-2 text-center text-[12px] text-fg-3">
          <IShield size={14} /> Demo checkout — no payment is taken. Card payments will run through Stripe.
        </p>
        {error && <p role="alert" className="text-center text-[13.5px] text-flame-2">{error}</p>}
        {expired && <Link href={`/events/${event.slug}`} className="block text-center text-[14px] underline">Start again</Link>}
      </form>
    </div>
  );
}
