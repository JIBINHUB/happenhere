"use client";

import { goBack, withTransition } from "@/components/page-transitions";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { buildLayout, fmtDate, fmtTime, gbp } from "@/lib/data";
import { useEvent } from "@/lib/events";
import { newHoldToken, useBooking } from "@/lib/booking";
import { HOLD_SECONDS, confirmBooking, releaseHold } from "@/lib/seats-api";
import { track } from "@/components/analytics";
import { IAccess, IArrowLeft, ICheck, IClock, IPhone, IPin, IShield, ITag, ITicket, IUser, IVerified } from "@/components/icons";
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
    addTicket({ ref, eventSlug: event.slug, performance: draft.performance, seats, label, totalPence: total, name: name.trim(), email: email.trim() });
    setDraft(null);
    withTransition(() => router.push(`/tickets/${ref}`));
  };

  const urgent = !expired && seated && left <= 30;
  const ticketCount = lines.reduce((n, l) => n + l.qty, 0);
  const canPay = !expired && !paying && agree && !!email && !!name;
  const days = Math.max(0, Math.ceil((new Date(draft.performance).getTime() - Date.now()) / 86400000));
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue}, ${event.address}`)}`;

  // Where the seats are: the section and row from the venue plan, and that row drawn with your seats lit
  const picked = new Set(draft.seats.map((x) => x.id));
  const layout = seated ? buildLayout(event.seatPlan, event) : [];
  const spots = layout.flatMap((sec) =>
    sec.rows
      .filter((r) => (r.blocks ? r.blocks.flatMap((b) => ("seats" in b ? b.seats : [])) : r.seats).some((x) => x && picked.has(x.id)))
      .map((r) => ({ section: sec.title ?? event.tiers.find((t) => t.id === sec.tierId)?.name ?? "", row: r.row, seats: r.blocks ? r.blocks.flatMap((b) => ("seats" in b ? [...b.seats, null] : [null])) : r.seats })),
  );

  const steps = ["Seats", "Details", "Pay"];

  return (
    <div className="bx-sheet mx-auto max-w-[560px] px-5 pb-44 pt-6">
      {/* Header + progress */}
      <div className="flex items-center gap-3">
        <button onClick={() => goBack(router, seated ? `/events/${event.slug}/seats` : `/events/${event.slug}`)} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full hover:bg-tint-2"><IArrowLeft /></button>
        <h1 className="flex-1 text-[20px] font-semibold tracking-[-0.02em]">Review your booking</h1>
      </div>
      <ol className="mt-4 flex items-center gap-2 px-1" aria-label="Booking steps">
        {(seated ? steps : steps.slice(1)).map((st, i, arr) => {
          const done = seated ? i === 0 : false;
          const now = seated ? i === 1 : i === 0;
          return (
            <li key={st} className="flex flex-1 items-center gap-2" aria-current={now ? "step" : undefined}>
              <span className={clsx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold", done ? "bg-white/15 text-white" : now ? "bg-[linear-gradient(135deg,#f7b32b,#ff5a24_55%,#f012b4)] text-white" : "border border-white/15 text-white/45")}>
                {done ? <ICheck size={13} /> : i + 1}
              </span>
              <span className={clsx("text-[12.5px]", now ? "font-semibold text-white" : "text-white/50")}>{st}</span>
              {i < arr.length - 1 && <span className={clsx("h-px flex-1", done ? "bg-white/40" : "bg-white/12")} />}
            </li>
          );
        })}
      </ol>

      {/* Hold timer: slim banner with a draining bar */}
      {seated && (
        <div data-hold-banner className={clsx("mt-5 overflow-hidden rounded-[18px] border", expired ? "border-white/10 bg-white/[0.04]" : urgent ? "border-flame/60 bg-flame/15" : "border-white/10 bg-white/[0.05]")} role="timer" aria-label={expired ? "Seat hold expired" : `Seats held for ${mm} minutes ${ss} seconds`}>
          <div className="flex items-center gap-3 px-4 py-3">
            <span data-hold-target className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-full", expired ? "bg-white/10" : "bg-[linear-gradient(135deg,#f7b32b,#ff5a24_55%,#f012b4)]")}>
              <IClock size={17} />
            </span>
            <p className="min-w-0 flex-1 text-[13.5px] leading-snug">
              {expired ? <>Time&rsquo;s up. Your seats were released; they may still be free.</> : <>Seats held for you · <span className="num font-semibold">{mm}:{ss}</span></>}
            </p>
            {!expired && <span className="num rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/80">On hold</span>}
          </div>
          <div className="h-1 bg-white/10" aria-hidden>
            <div className="h-full bg-[linear-gradient(90deg,#f7b32b,#ff5a24_50%,#f012b4)] transition-[width] duration-1000 ease-linear" style={{ width: `${pct * 100}%` }} />
          </div>
        </div>
      )}

      {/* The ticket */}
      <section data-ticket-target className="relative mt-4 drop-shadow-[0_24px_48px_rgb(0_0_0/.35)]" aria-label="Your tickets">
        <div className="relative overflow-hidden rounded-t-[22px] bg-[linear-gradient(160deg,#1d1b4f,#14123a_60%,#0f0d2e)] p-5">
          <Photo id={event.thumb ?? event.cover} alt="" w={500} h={300} className="pointer-events-none absolute inset-0 h-full w-full scale-110 opacity-20 blur-2xl" />
          <div className="relative flex gap-4">
            <Photo id={event.thumb ?? event.cover} alt="" w={300} h={420} className="aspect-[5/7] w-[88px] shrink-0 rounded-[14px] border border-white/10" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">{event.category}</p>
                <span className="num rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-semibold text-white/80">{days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`}</span>
              </div>
              <p className="mt-1 text-[18px] font-semibold leading-tight tracking-[-0.02em]">{event.title}{event.subtitle && <span className="text-fg-2"> {event.subtitle}</span>}</p>
              <p className="mt-1 flex items-center gap-1 text-[12.5px] text-fg-3">by {event.host.name}{event.host.verified && <span title="Verified organiser" className="inline-flex"><IVerified size={15} className="text-sky drop-shadow-[0_0_6px_rgb(47_140_255/.55)]" /><span className="sr-only">Verified organiser</span></span>}</p>
            </div>
          </div>

          <dl className="relative mt-4 grid grid-cols-3 gap-2 text-[12.5px]">
            <div className="rounded-[14px] bg-black/20 px-3 py-2.5">
              <dt className="text-[10.5px] uppercase tracking-[0.12em] text-fg-3">Date</dt>
              <dd className="num mt-0.5 font-semibold">{fmtDate(draft.performance, { weekday: "short", day: "numeric", month: "short" })}</dd>
            </div>
            <div className="rounded-[14px] bg-black/20 px-3 py-2.5">
              <dt className="text-[10.5px] uppercase tracking-[0.12em] text-fg-3">Show</dt>
              <dd className="num mt-0.5 font-semibold">{fmtTime(draft.performance)}</dd>
            </div>
            <div className="rounded-[14px] bg-black/20 px-3 py-2.5">
              <dt className="text-[10.5px] uppercase tracking-[0.12em] text-fg-3">{event.doors ? "Doors" : "Tickets"}</dt>
              <dd className="num mt-0.5 font-semibold">{event.doors ?? ticketCount}</dd>
            </div>
          </dl>

          {/* Your seats, drawn in their row with the stage above */}
          {spots.length > 0 && (
            <div className="relative mt-4 rounded-[16px] bg-black/20 px-3 pb-3 pt-2.5">
              <svg viewBox="0 0 300 18" className="mx-auto block h-4 w-[70%]" aria-hidden>
                <defs><linearGradient id="co-stage" x1="0" x2="1"><stop offset="0" stopColor="#7b2ff7" stopOpacity=".2" /><stop offset=".5" stopColor="#f012b4" /><stop offset="1" stopColor="#ff9a5e" stopOpacity=".2" /></linearGradient></defs>
                <path d="M4 4 Q150 22 296 4" fill="none" stroke="url(#co-stage)" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <p className="text-center text-[9.5px] uppercase tracking-[0.4em] text-white/40">Stage</p>
              <ul className="mt-2.5 space-y-2">
                {spots.map((sp) => (
                  <li key={sp.row}>
                    <div className="flex justify-center gap-[3px]" aria-hidden>
                      {sp.seats.map((x, i) =>
                        x && !x.hidden ? (
                          <span key={x.id} className={clsx("h-[9px] w-[9px] rounded-[3px]", picked.has(x.id) ? "bg-[linear-gradient(135deg,#ff5a24,#f012b4)] shadow-[0_0_8px_rgb(240_18_180/.7)]" : "bg-white/15")} />
                        ) : (
                          <span key={`g${i}`} className="w-[6px]" />
                        ),
                      )}
                    </div>
                    <p className="mt-1.5 text-center text-[12px] text-white/75">
                      <span className="font-semibold text-white">{sp.section}</span> · Row {sp.row} · Seat{draft.seats.filter((x) => sp.seats.some((y) => y?.id === x.id)).length > 1 ? "s" : ""}{" "}
                      <span className="num font-semibold text-white">{draft.seats.filter((x) => sp.seats.some((y) => y?.id === x.id)).map((x) => x.id).join(", ")}</span>
                    </p>
                  </li>
                ))}
              </ul>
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
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-3">Price details</p>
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
            <li className="flex items-center justify-between border-t border-white/10 pt-3 text-[13px] text-fg-2">
              <span>Booking fee</span><span className="font-semibold text-white">Free</span>
            </li>
            <li className="flex items-center justify-between text-[13px] text-fg-2">
              <span>VAT</span><span>Included</span>
            </li>
          </ul>
          <div className="mt-4 flex items-end justify-between rounded-[16px] bg-[linear-gradient(100deg,rgb(247_179_43/.16),rgb(255_90_36/.16)_45%,rgb(240_18_180/.16))] px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-2">Amount payable</p>
              <p className="text-[11.5px] text-fg-3">The price you see is the price you pay</p>
            </div>
            <p className="num text-[24px] font-semibold tracking-[-0.02em]">{gbp(total)}</p>
          </div>
        </div>
      </section>

      {/* Offers on this event */}
      {!!event.offers?.length && (
        <section className="mt-6" aria-labelledby="co-offers">
          <h2 id="co-offers" className="flex items-center gap-2 text-[15px] font-semibold"><ITag size={16} className="text-white/60" /> Offers on this event</h2>
          <ul className="no-scrollbar -mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5">
            {event.offers.map((o) => (
              <li key={o.title} className="w-[200px] shrink-0 rounded-[16px] border border-dashed border-white/20 bg-white/[0.04] px-3.5 py-3">
                <p className="text-[13.5px] font-semibold">{o.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-fg-3">{o.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Contact details */}
      <form id="checkout-form" className="mt-6 rounded-[22px] border border-white/10 bg-white/[0.04] p-5" onSubmit={(e) => { e.preventDefault(); if (canPay) pay(); }}>
        <h2 className="text-[15px] font-semibold">Who&rsquo;s going?</h2>
        <p className="text-[12.5px] text-fg-3">Your tickets go to this email and to My tickets.</p>
        <label className="mt-4 block">
          <span className="label">Name on the tickets</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Full name" className="mt-2 h-13 w-full rounded-[16px] border border-hair bg-tint px-4 py-3.5 text-[15px] outline-none placeholder:text-fg-3 focus:border-flame/60" />
        </label>
        <label className="mt-3 block">
          <span className="label">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.co.uk" className="mt-2 h-13 w-full rounded-[16px] border border-hair bg-tint px-4 py-3.5 text-[15px] outline-none placeholder:text-fg-3 focus:border-flame/60" />
        </label>

        {/* How the tickets arrive */}
        <div className="mt-4 flex items-center gap-3 rounded-[16px] bg-black/20 px-3.5 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-white/10"><ITicket size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold">M-ticket · no printing needed</p>
            <p className="text-[11.5px] text-fg-3">Show the QR code on your phone at the door{ticketCount > 1 ? `; one QR code per person (${ticketCount})` : ""}.</p>
          </div>
          <ICheck size={16} className="text-white/70" />
        </div>

        <label className="mt-4 flex items-start gap-3 text-[13px] text-fg-2">
          <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-[#ff5a24]" />
          <span>I agree to the organiser&apos;s terms: {event.terms}</span>
        </label>
      </form>

      {/* Before you go */}
      <section className="mt-6 overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.04]" aria-labelledby="co-know">
        <h2 id="co-know" className="px-5 pt-4 text-[15px] font-semibold">Before you go</h2>
        <ul className="mt-2 divide-y divide-white/8">
          <li className="flex items-start gap-3 px-5 py-3">
            <IPin size={17} className="mt-0.5 shrink-0 text-fg-2" />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium">{event.venue}</p>
              <p className="text-[12px] text-fg-3">{event.address}</p>
            </div>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-[12px] font-medium hover:bg-white/10">Directions</a>
          </li>
          {event.doors && (
            <li className="flex items-center gap-3 px-5 py-3 text-[13px]">
              <IClock size={17} className="shrink-0 text-fg-2" /> Doors open <span className="num font-semibold">{event.doors}</span>, show starts <span className="num font-semibold">{fmtTime(draft.performance)}</span>
            </li>
          )}
          <li className="flex items-center gap-3 px-5 py-3 text-[13px]">
            <IUser size={17} className="shrink-0 text-fg-2" /> {event.ageRule}
          </li>
          {event.accessibility.length > 0 && (
            <li className="flex items-center gap-3 px-5 py-3 text-[13px]">
              <IAccess size={17} className="shrink-0 text-fg-2" /> {event.accessibility.join(" · ")}
            </li>
          )}
          {!!event.contact?.length && (
            <li className="flex items-start gap-3 px-5 py-3 text-[13px]">
              <IPhone size={17} className="mt-0.5 shrink-0 text-fg-2" />
              <div className="min-w-0 flex-1">
                <p>Questions? Call the organiser</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {event.contact.map((c) => (
                    <a key={c} href={`tel:${c.replace(/\s/g, "")}`} className="num rounded-full border border-white/15 px-3 py-1.5 text-[12px] hover:bg-white/10">{c}</a>
                  ))}
                </div>
              </div>
            </li>
          )}
        </ul>
      </section>

      <p className="mt-5 flex items-center justify-center gap-2 text-center text-[12px] text-fg-3">
        <IShield size={14} /> Demo checkout: no payment is taken. Card payments will run through Stripe.
      </p>

      {/* Sticky pay bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0b0b2b]/90 backdrop-blur-md">
        <div className="mx-auto max-w-[560px] px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
          {error && <p role="alert" className="mb-2 text-center text-[13px] text-flame-2">{error}</p>}
          {expired ? (
            <Pill href={`/events/${event.slug}/seats`} variant="flame" size="lg" className="w-full">Choose seats again</Pill>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <div className="shrink-0">
                  <p className="num text-[20px] font-semibold leading-none">{gbp(total)}</p>
                  <p className="mt-1 text-[11.5px] text-fg-3">{ticketCount} {ticketCount === 1 ? "ticket" : "tickets"}{seated && <> · <span className="num">{draft.seats.map((x) => x.id).join(", ")}</span></>}</p>
                </div>
                <button type="submit" form="checkout-form" disabled={!canPay} className="h-13 flex-1 rounded-full bg-[linear-gradient(100deg,#f7b32b,#ff5a24_45%,#f012b4)] py-3.5 text-[15.5px] font-semibold text-white shadow-[0_10px_30px_rgb(255_90_36/.35)] transition-opacity disabled:opacity-40">
                  {paying ? "Confirming…" : "Proceed to pay"}
                </button>
              </div>
              {!canPay && !paying && <p className="mt-2 text-center text-[11.5px] text-fg-3">{!name || !email ? "Add your name and email to continue" : "Tick the organiser’s terms to continue"}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
