"use client";

/**
 * District-style 2D seat selection.
 * Sold seats come from the venue plan plus live Supabase bookings and holds; "Pay" holds the
 * chosen seats in Supabase for 3 minutes before checkout (one hold per visitor).
 */
import { DrawIcon } from "@/components/sky-icon";
import { withTransition } from "@/components/page-transitions";
import { printTicket, seatTicketSvg } from "@/components/flow-motion";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { EventItem, Seat, SeatSection, buildLayout, fmtDate, fmtTime, gbp, img, performancesFor } from "@/lib/data";
import { holdToken, useBooking } from "@/lib/booking";
import { fetchOverrides, holdSeats } from "@/lib/seats-api";
import { IAccess, IArrowLeft, IZoomIn, IZoomOut, IWheelchair } from "@/components/icons";
import { Photo, Pill } from "@/components/ui";

type Picked = { id: string; tierId: string; pricePence: number; section: string };

// Vehicles that draw themselves (same pen animation as the home greeting), minimal side views that
// grow with the group: scooter, car, SUV, van, bus.
const QTY_ICONS: { id: string; strokes: string[] }[] = [
  { id: "scooter", strokes: ["M4 17c0-3 1.9-5 4.8-5H12l1 5h3", "M18 17l-2.6-10h-2", "M7 9.5h3.5", "M6 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z", "M18 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z"] },
  { id: "car", strokes: ["M5 17H3.5a1 1 0 0 1-1-1v-2.2a1.5 1.5 0 0 1 1.2-1.5L7 11.6l2.6-3.1a2 2 0 0 1 1.5-.7h3.6a2 2 0 0 1 1.5.7l2.9 3.4 1.7.5a1.5 1.5 0 0 1 1.1 1.4V16a1 1 0 0 1-1 1H19", "M9 17h6", "M7 11.6h12", "M7 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z", "M17 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z"] },
  { id: "suv", strokes: ["M5 17H3.5a1 1 0 0 1-1-1v-3.5a1.5 1.5 0 0 1 1.2-1.5l1.8-.4 2-3.6a1 1 0 0 1 .9-.5h8.3a1 1 0 0 1 .8.4l2.8 3.7 1 .3a1.5 1.5 0 0 1 1.2 1.5V16a1 1 0 0 1-1 1H19", "M9 17h6", "M5.5 10.6h14.3", "M7 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z", "M17 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z"] },
  { id: "van", strokes: ["M5 17H3.5a1 1 0 0 1-1-1V7.5a1.5 1.5 0 0 1 1.5-1.5h11.2a1 1 0 0 1 .8.4l3.8 4.8 1.4.5a1.5 1.5 0 0 1 1 1.4V16a1 1 0 0 1-1 1H19", "M9 17h6", "M2.5 10.7h17.3", "M7 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z", "M17 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z"] },
  { id: "bus", strokes: ["M5 17H3.5a1 1 0 0 1-1-1V6.5A1.5 1.5 0 0 1 4 5h15.3a1.5 1.5 0 0 1 1.4 1l1.2 4.2c.1.3.1.5.1.8V16a1 1 0 0 1-1 1H19", "M9 17h6", "M2.5 10.5h19.2", "M7.5 5v5.5", "M12.5 5v5.5", "M17.5 5v5.5", "M7 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z", "M17 15a2 2 0 1 1 0 4 2 2 0 1 1 0-4z"] },
];
const qtyIcon = (n: number) => QTY_ICONS[Math.max(0, Math.min(QTY_ICONS.length - 1, Math.floor((n - 1) / 2)))];

export function SeatPicker({ event }: { event: EventItem }) {
  const router = useRouter();
  const { setDraft } = useBooking();
  // The Quad and designed layouts are shown from the stage end: stage at the top, front row first
  const stageTop = event.seatPlan === "quad" || event.seatPlan === "custom";
  const baseLayout = useMemo(() => {
    const l = buildLayout(event.seatPlan, event);
    return stageTop ? [...l].reverse().map((sec) => ({ ...sec, rows: [...sec.rows].reverse() })) : l;
  }, [event, stageTop]);
  const ages = !!event.agePricing;
  const tierById = Object.fromEntries(event.tiers.map((t) => [t.id, t]));

  // Demo performances: the event night plus two more
  const performances = useMemo(() => performancesFor(event), [event]);
  const days = Array.from(new Set(performances.map((p) => p.slice(0, 10))));

  const [perf, setPerf] = useState(performances[0]);
  // Seats sold or held by other people (Supabase), refreshed every 10 seconds; this visitor's own hold shows as free
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [opened, setOpened] = useState<Set<string>>(new Set()); // seats the owner made available again
  useEffect(() => {
    let live = true;
    const load = () => fetchOverrides(event.slug, perf, holdToken()).then((o) => { if (live) { setTaken(o.sold); setOpened(o.open); } }).catch(() => {});
    load();
    const id = setInterval(load, 10000);
    return () => { live = false; clearInterval(id); };
  }, [event.slug, perf]);
  const layout = useMemo(() => {
    if (!taken.size && !opened.size) return baseLayout;
    const mark = (s: Seat): Seat => (s && taken.has(s.id) ? { ...s, state: "sold" } : s && opened.has(s.id) ? { ...s, state: "available" } : s);
    return baseLayout.map((sec) => ({
      ...sec,
      rows: sec.rows.map((r) => ({ ...r, seats: r.seats.map(mark), blocks: r.blocks?.map((b) => ("seats" in b ? { ...b, seats: b.seats.map(mark) } : b)) })),
    }));
  }, [baseLayout, taken, opened]);
  const [holding, setHolding] = useState(false);
  // BookMyShow-style: choose how many seats first, then pick them anywhere on the map (each section has its own price)
  const [qty, setQty] = useState(2);
  // Age-priced events: stalls seats are adult price unless marked as children after picking
  const [kids, setKids] = useState(0);
  // Arriving through the "Get tickets" circle: let the stage and rows play in first, then ask how many
  const [askQty, setAskQty] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setAskQty(true), document.documentElement.dataset.flow === "seats" || document.querySelector("[data-flow-cover]") ? 1500 : 0);
    return () => window.clearTimeout(t);
  }, []);
  const [zoom, setZoom] = useState(1);
  // The map opens fitted to the screen width; zoom multiplies that fit. The sizer takes the scaled size,
  // so the scroll area always matches what's drawn and every seat stays reachable.
  const scrollRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number; fit: number } | null>(null);
  const [ready, setReady] = useState(false); // no zoom animation for the opening size
  useLayoutEffect(() => {
    const scroller = scrollRef.current, map = mapRef.current;
    if (!scroller || !map) return;
    const measure = () => {
      const w = map.offsetWidth, h = map.offsetHeight;
      const room = scroller.clientWidth - 32;
      setBox({ w, h, fit: Math.min(1, room / w) });
    };
    measure();
    // Open at a size that's easy to tap (never smaller than 0.62), centred on the middle seats
    const w = map.offsetWidth, room = scroller.clientWidth - 32;
    const fit = Math.min(1, room / w);
    if (fit < 0.62) {
      setZoom(+(0.62 / fit).toFixed(2));
      requestAnimationFrame(() => { scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2; });
    }
    requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    const ro = new ResizeObserver(measure);
    ro.observe(scroller);
    ro.observe(map);
    return () => ro.disconnect();
  }, []);
  const scale = (box?.fit ?? 1) * zoom;
  // Keep the middle of the view in place when zooming
  const prevScale = useRef(scale);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const ratio = scale / prevScale.current;
    prevScale.current = scale;
    if (!el || ratio === 1) return;
    el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) * ratio - el.clientWidth / 2;
    el.scrollTop = (el.scrollTop + el.clientHeight / 2) * ratio - el.clientHeight / 2;
  }, [scale]);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [announce, setAnnounce] = useState("");

  const pickedIds = new Set(picked.map((p) => p.id));
  // Stalls seats are adult price; the last ones picked become child tickets when marked as children
  const stalls = ages ? picked.filter((p) => p.section === "adult").length : 0;
  const children = Math.min(kids, stalls);
  const priced: Picked[] = (() => {
    if (!ages || !tierById.child) return picked;
    let adults = stalls - children;
    return picked.map((p) => {
      if (p.section !== "adult") return p;
      const tierId = adults-- > 0 ? "adult" : "child";
      return { ...p, tierId, pricePence: tierById[tierId].pricePence };
    });
  })();
  const total = priced.reduce((s, p) => s + p.pricePence, 0);

  const onSeat = (section: SeatSection, rowSeats: Seat[], index: number) => {
    const tierId = section.tierId;
    const price = tierById[tierId].pricePence;
    const quota = qty;
    const seat = rowSeats[index];
    if (!seat || seat.state !== "available") return;

    // Toggle off a seat that's already chosen
    if (pickedIds.has(seat.id)) {
      setPicked(picked.filter((p) => p.id !== seat.id));
      setAnnounce(`${seat.id} removed`);
      return;
    }

    const mine = picked;
    const others: Picked[] = [];
    const start = mine.length >= quota ? [] : mine;
    const need = quota - start.length;
    const block: Picked[] = [];
    for (let i = index; i < rowSeats.length && block.length < need; i++) {
      const s = rowSeats[i];
      if (!s || s.state !== "available" || pickedIds.has(s.id)) break;
      block.push({ id: s.id, tierId, pricePence: price, section: tierId });
    }
    const next = [...others, ...start, ...block];
    setPicked(next);
    setAnnounce(`${block.map((b) => b.id).join(", ")} selected. ${next.length} of ${qty} seats chosen.`);
  };

  const proceed = async () => {
    if (holding) return;
    setHolding(true);
    const token = holdToken();
    let heldUntil = 0;
    try {
      const { taken: gone, heldUntil: until } = await holdSeats(event.slug, perf, priced.map((p) => p.id), token);
      heldUntil = until;
      if (gone.length) {
        // Someone else got there first: show those seats as sold and let the visitor pick again
        setTaken((t) => new Set([...t, ...gone]));
        setPicked((p) => p.filter((x) => !gone.includes(x.id)));
        setAnnounce(`Sorry, ${gone.join(", ")} ${gone.length > 1 ? "were" : "was"} just taken. Please choose again.`);
        setHoldError(`Sorry, ${gone.join(", ")} ${gone.length > 1 ? "were" : "was"} just taken. Please choose again.`);
        setHolding(false);
        return;
      }
    } catch {
      setHoldError("We couldn't hold your seats. Check your connection and try again.");
      setHolding(false);
      return;
    }
    setDraft({ eventSlug: event.slug, performance: perf, seats: priced.map(({ id, tierId, pricePence }) => ({ id, tierId, pricePence })), holdToken: token, heldUntil });
    // Your ticket prints out, gets stamped "Seats held" and flies into the Review page
    printTicket(
      {
        image: img(event.thumb ?? event.cover, 300),
        title: `${event.title}${event.subtitle ? ` ${event.subtitle}` : ""}`,
        when: `${fmtDate(perf, { weekday: "short", day: "numeric", month: "short" })} · ${fmtTime(perf)}`,
        venue: `${event.venue}, ${event.city}`,
        seats: priced.map((p) => p.id),
        total: gbp(total),
      },
      () => router.push("/checkout"),
    );
  };
  const [holdError, setHoldError] = useState("");
  const rowIndex = useRef(0);
  useEffect(() => { if (picked.length) setHoldError(""); }, [picked.length]);

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[1100px] flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-hair bg-ink/85 ">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link
            href={`/events/${event.slug}`}
            data-back="true"
            aria-label="Back to event"
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-tint-2"
          >
            <IArrowLeft />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[16px] font-semibold tracking-[-0.02em]">{event.title} {event.subtitle}</h1>
            <p className="truncate text-[12.5px] text-fg-3">{event.venue}, {event.city}</p>
          </div>
          <button onClick={() => setAskQty(true)} className="num flex h-9 items-center gap-1.5 rounded-[22px] border border-hair px-3.5 text-[13px]">
            {qty} {qty === 1 ? "ticket" : "tickets"}
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M1 3l4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5" /></svg>
          </button>
        </div>

        {/* Date + time chips like District */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
          {days.map((d) => {
            const firstPerf = performances.find((p) => p.startsWith(d))!;
            const active = perf.startsWith(d);
            return (
              <button
                key={d}
                onClick={() => { setPerf(firstPerf); setPicked([]); }}
                aria-pressed={active}
                className={clsx("flex w-[60px] shrink-0 flex-col items-center rounded-[22px] border py-2 transition-colors", active ? "border-fg bg-fg text-ink" : "border-hair text-fg-2 hover:border-hair")}
              >
                <span className="label text-[10px]" style={{ color: "inherit", opacity: 0.7 }}>{fmtDate(firstPerf, { weekday: "short" })}</span>
                <span className="num text-[18px] leading-tight">{fmtDate(firstPerf, { day: "numeric" })}</span>
                <span className="text-[10.5px]">{fmtDate(firstPerf, { month: "short" })}</span>
              </button>
            );
          })}
          <span className="mx-1 w-px shrink-0 self-stretch bg-tint-2" />
          {performances.filter((p) => p.slice(0, 10) === perf.slice(0, 10)).map((p) => (
            <button
              key={p}
              onClick={() => { setPerf(p); setPicked([]); }}
              aria-pressed={p === perf}
              className={clsx("num shrink-0 self-center rounded-[22px] border px-4 py-2.5 text-[13px] transition-colors", p === perf ? "border-white/60 bg-white/[0.06] text-white" : "border-hair text-fg-2 hover:border-hair")}
            >
              {fmtTime(p)}
            </button>
          ))}
        </div>
      </header>

      {/* Seat map */}
      <div className="relative flex-1">
        <div className="absolute right-4 top-4 z-20 flex flex-col overflow-hidden rounded-full border border-hair bg-ink-2/90 ">
          <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(box ? Math.max(2.4, 1.3 / box.fit) : 2.4, +(z + (z >= 1.6 ? 0.4 : 0.2)).toFixed(1)))} className="grid h-10 w-10 place-items-center hover:bg-tint-2"><IZoomIn size={18} /></button>
          <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(box && box.fit < 1 ? 1 : 0.6, +(z - (z > 1.6 ? 0.4 : 0.2)).toFixed(1)))} className="grid h-10 w-10 place-items-center border-t border-hair hover:bg-tint-2"><IZoomOut size={18} /></button>
        </div>

        <div ref={scrollRef} data-seat-map className="no-scrollbar overflow-auto overscroll-x-contain px-4 pb-44 pt-8" style={{ touchAction: "pan-x pan-y" }}>
          <div className={clsx("mx-auto", !box && "invisible")} style={box ? { width: box.w * scale, height: box.h * scale } : undefined}>
          <div ref={mapRef} className={clsx("w-max origin-top-left", ready && "transition-transform duration-300 ease-[var(--ease-out-soft)]")} style={{ transform: `scale(${scale})` }}>
            {stageTop && (
              <div className="bx-stage relative mx-7 mb-12" role="img" aria-label="Stage. Seats face this way">
                {/* Opening shot: the event poster fills the screen area, then folds down into the stage */}
                <div className="bx-screen pointer-events-none absolute inset-x-[6%] top-[-12px] z-10 hidden h-[150px] overflow-hidden rounded-[14px]" aria-hidden>
                  <Photo id={event.cover} alt="" w={900} h={400} className="h-full w-full" />
                </div>
                {/* Premium stage: a glassy raised platform with a lit, brand-coloured front lip,
                    two soft spotlights from above and a warm wash spilling onto the front rows */}
                <svg viewBox="0 0 1000 130" preserveAspectRatio="none" className="block h-[130px] w-full overflow-visible" aria-hidden>
                  <defs>
                    <linearGradient id="st-top" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#fff" stopOpacity="0.02" />
                      <stop offset="1" stopColor="#fff" stopOpacity="0.11" />
                    </linearGradient>
                    <linearGradient id="st-edge" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#7b2ff7" stopOpacity="0.15" />
                      <stop offset="0.2" stopColor="#7b2ff7" />
                      <stop offset="0.5" stopColor="#f012b4" />
                      <stop offset="0.8" stopColor="#ff9a5e" />
                      <stop offset="1" stopColor="#ff9a5e" stopOpacity="0.15" />
                    </linearGradient>
                    <linearGradient id="st-face" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#f012b4" stopOpacity="0.45" />
                      <stop offset="1" stopColor="#7b2ff7" stopOpacity="0.05" />
                    </linearGradient>
                    <linearGradient id="st-beam" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
                      <stop offset="1" stopColor="#fff" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient id="st-wash" cx="0.5" cy="0" r="0.5">
                      <stop offset="0" stopColor="#f012b4" stopOpacity="0.32" />
                      <stop offset="0.6" stopColor="#7b2ff7" stopOpacity="0.1" />
                      <stop offset="1" stopColor="#7b2ff7" stopOpacity="0" />
                    </radialGradient>
                    <filter id="st-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8" /></filter>
                    <filter id="st-blur" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="5" /></filter>
                  </defs>
                  {/* warm light spilling onto the audience */}
                  <ellipse cx="500" cy="96" rx="440" ry="40" fill="url(#st-wash)" />
                  {/* spotlights */}
                  <g filter="url(#st-soft)" opacity="0.7">
                    <path d="M300 6L330 6L540 86L400 86Z" fill="url(#st-beam)" />
                    <path d="M670 6L700 6L600 86L460 86Z" fill="url(#st-beam)" />
                  </g>
                  {/* platform */}
                  <path d="M70 6H930L980 62Q500 116 20 62Z" fill="url(#st-top)" />
                  <path d="M70 6H930" stroke="#fff" strokeOpacity="0.14" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  <path d="M70 6L20 62M930 6L980 62" stroke="#fff" strokeOpacity="0.08" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  {/* front lip */}
                  <path d="M20 62Q500 116 980 62L980 70Q500 124 20 70Z" fill="url(#st-face)" />
                  <path d="M20 62Q500 116 980 62" fill="none" stroke="url(#st-edge)" strokeWidth="6" filter="url(#st-blur)" opacity="0.8" />
                  <path d="M20 62Q500 116 980 62" fill="none" stroke="url(#st-edge)" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  {/* footlights tucked along the lip */}
                  {Array.from({ length: 29 }, (_, k) => {
                    const t = (k + 1) / 30, u = 1 - t;
                    const x = 20 * u * u + 1000 * t * u + 980 * t * t;
                    const y = 62 * u * u + 232 * t * u + 62 * t * t - 6;
                    return <ellipse key={k} cx={x} cy={y} rx="1.6" ry="1.4" fill="#fff" fillOpacity={0.35 + 0.6 * (1 - Math.abs(t - 0.5) * 2)} />;
                  })}
                </svg>
                <div className="absolute inset-x-0 top-[22px] flex flex-col items-center">
                  <div className="flex items-center gap-3">
                    <span className="h-px w-10 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/.5))]" />
                    <p className="text-[13px] font-medium uppercase tracking-[0.75em] text-white [margin-right:-0.75em]">Stage</p>
                    <span className="h-px w-10 bg-[linear-gradient(90deg,rgb(255_255_255/.5),transparent)]" />
                  </div>
                  <p className="mt-1.5 text-[10.5px] uppercase tracking-[0.2em] text-white/45">All seats face this way</p>
                </div>
              </div>
            )}
            {(() => { rowIndex.current = 0; return null; })()}
            {layout.map((section) => {
              const tier = tierById[section.tierId];
              const heading = ages && section.tierId !== "vip"
                ? `${gbp(tierById.adult.pricePence)} adult · ${gbp(tierById.child.pricePence)} child · ${section.title ?? tier.name}`
                : `${gbp(tier.pricePence)} · ${section.title ?? tier.name}`;
              return (
                <section key={section.title ?? section.tierId} className="mb-8" aria-label={heading}>
                  <div className="mb-3 flex items-center gap-3 pl-7">
                    <p className="num text-[12px] uppercase tracking-[0.12em] text-fg-2">{heading}</p>
                    <span className="h-px flex-1 bg-tint-2" />
                  </div>
                  <div className="space-y-2">
                    {section.rows.map(({ row, seats, blocks }) => (
                      <div key={row} className="bx-row flex items-center justify-center gap-2" style={{ "--i": rowIndex.current++ } as React.CSSProperties} role="group" aria-label={`Row ${row}`}>
                        <span className="num w-5 text-center text-[11px] text-fg-3" aria-hidden>{row}</span>
                        {blocks ? (
                          <div className="flex gap-6 [--pitch:32px] md:[--pitch:36px]">
                            {blocks.map((b, bi) =>
                              "label" in b ? (
                                <span key={bi} className="grid place-items-center text-[11px] uppercase tracking-[0.12em] text-fg-3" style={{ width: `calc(${b.cols} * var(--pitch))` }}>{b.label}</span>
                              ) : (
                                <div key={bi} className={clsx("flex gap-[6px]", b.align === "end" ? "justify-end" : b.align === "center" ? "justify-center" : "justify-start")} style={{ width: `calc(${b.cols} * var(--pitch))` }}>
                                  {b.seats.map((s, i) =>
                                    s === null ? (
                                      <span key={`gap-${i}`} className="w-2" aria-hidden />
                                    ) : s.hidden ? (
                                      <span key={s.id} className="h-[26px] w-[26px] shrink-0 md:h-[30px] md:w-[30px]" aria-hidden />
                                    ) : (
                                      <SeatButton
                                        key={s.id}
                                        seat={s}
                                        selected={pickedIds.has(s.id)}
                                        label={`Row ${s.row}, seat ${s.id.slice(s.row.length)}, ${section.title ?? tier.name}${s.accessible ? ", wheelchair accessible" : ""}${s.state === "sold" ? ", sold" : ""}`}
                                        onClick={() => onSeat(section, b.seats, i)}
                                      />
                                    ),
                                  )}
                                </div>
                              ),
                            )}
                          </div>
                        ) : (
                        <div className="flex gap-[6px]">
                          {seats.map((s, i) =>
                            s === null ? (
                              <span key={`gap-${i}`} className="w-4" aria-hidden />
                            ) : s.hidden ? (
                              <span key={s.id} className="h-[26px] w-[26px] shrink-0 md:h-[30px] md:w-[30px]" aria-hidden />
                            ) : (
                              <SeatButton
                                key={s.id}
                                seat={s}
                                selected={pickedIds.has(s.id)}
                                label={`Row ${s.row}, seat ${s.number}, ${tier.name}, ${gbp(tier.pricePence)}${s.accessible ? ", wheelchair accessible" : ""}${s.state === "sold" ? ", sold" : ""}`}
                                onClick={() => onSeat(section, seats, i)}
                              />
                            ),
                          )}
                        </div>
                        )}
                        <span className="num w-5 text-center text-[11px] text-fg-3" aria-hidden>{row}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}

            {/* Stage: one quiet band as wide as the seating, lit along its front edge */}
            {!stageTop && <div className="bx-stage mx-7 mt-12 overflow-hidden rounded-b-[18px] rounded-t-[6px] bg-white/[0.06]" role="img" aria-label="Stage">
              <div className="brand-line h-[3px]" />
              <p className="py-3 text-center text-[11px] font-semibold uppercase tracking-[0.5em] text-fg-2">Stage</p>
            </div>}
          </div>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{announce}</p>

      {/* Pay pressed: the screen goes dark with a spinning brand ring while the seats are held */}
      <AnimatePresence>
        {holding && (
          <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-[#0b0b2b]/90" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} role="status" aria-live="polite">
            <div className="bx-float absolute left-1/2 top-1/2 -ml-[90px] -mt-[132px] h-[180px] w-[180px] [&>svg]:block" dangerouslySetInnerHTML={{ __html: seatTicketSvg("h") }} />
            <p className="absolute inset-x-0 top-1/2 mt-[78px] text-center text-[13px] tracking-[0.08em] text-white/70">Holding your seats…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hair bg-ink/90 ">
        <div className="mx-auto max-w-[1100px] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
          <ul className="no-scrollbar mb-3 flex justify-center gap-5 overflow-x-auto text-[12px] text-fg-2">
            <Legend kind="available">Available</Legend>
            <Legend kind="selected">Selected</Legend>
            <Legend kind="sold">Sold</Legend>
            <Legend kind="accessible">Accessible</Legend>
          </ul>
          {holdError && <p role="alert" className="mb-3 text-center text-[13px] text-flame-2">{holdError}</p>}
          <AnimatePresence initial={false}>
            {picked.length > 0 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                {ages && tierById.child && stalls > 0 && (
                  <div className="mb-3 flex items-center justify-center gap-3 text-[13.5px]">
                    <span className="text-fg-2">Children ({tierById.child.note ?? "child"}) · <span className="num">{gbp(tierById.child.pricePence)}</span></span>
                    <button type="button" aria-label="One less child" disabled={!children} onClick={() => setKids(children - 1)} className="grid h-8 w-8 place-items-center rounded-full border border-hair disabled:opacity-30">−</button>
                    <span className="num w-4 text-center" aria-live="polite">{children}</span>
                    <button type="button" aria-label="One more child" disabled={children >= stalls} onClick={() => setKids(children + 1)} className="grid h-8 w-8 place-items-center rounded-full border border-hair disabled:opacity-30">+</button>
                  </div>
                )}
                <Pill onClick={proceed} variant="flame" size="lg" disabled={picked.length !== qty || holding} className="w-full">
                  {holding ? "Holding your seats…" : picked.length === qty ? (
                    <>Pay <span className="num">{gbp(total)}</span></>
                  ) : (
                    <>Select <span className="num">{qty - picked.length}</span> more</>
                  )}
                </Pill>
                <p className="num mt-2 text-center text-[12px] text-fg-3">
                  {picked.map((p) => p.id).join(", ")} · {fmtDate(perf, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(perf)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* How many tickets? */}
      <AnimatePresence>
        {askQty && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65  md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="qty-title"
              className="relative w-full max-w-[460px] overflow-hidden rounded-t-[22px] border border-white/10 bg-[linear-gradient(180deg,#09090b_0%,#11112f_28%,#181b5c_50%,#212f96_74%,#2c40b4_100%)] bg-origin-border p-7 text-center md:rounded-[22px]"
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
            >
                            <div className="relative">
                <h2 id="qty-title" className="text-[20px] font-semibold tracking-[-0.02em]">How many tickets?</h2>
                <motion.div
                  key={qtyIcon(qty).id}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", damping: 18, stiffness: 260 }}
                  className="mx-auto my-5 grid w-fit place-items-center text-white"
                  aria-hidden
                >
                  <DrawIcon id={qtyIcon(qty).id} strokes={qtyIcon(qty).strokes} size={84} weight={1.3} />
                </motion.div>
                <div className="mx-auto grid max-w-[300px] grid-cols-5 justify-items-center gap-2">
                  {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
                    <button
                      key={n}
                      onClick={() => setQty(n)}
                      aria-pressed={qty === n}
                      aria-label={`${n} ${n === 1 ? "seat" : "seats"}`}
                      className={clsx("num grid h-10 w-10 place-items-center rounded-full text-[15px] transition-colors", qty === n ? "bg-flame text-white" : "hover:bg-tint-2")}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {/* Sections and prices, for information (like BookMyShow) */}
                <div className={clsx("mt-6 grid gap-2 border-t border-hair pt-5", event.tiers.length >= 3 ? "grid-cols-3" : "grid-cols-2")}>
                  {event.tiers.map((t) => (
                    <div key={t.id}>
                      <p className="label text-[10px]">{t.name}</p>
                      <p className="num mt-1 text-[14px]">{gbp(t.pricePence)}</p>
                      {t.note && <p className="mt-0.5 text-[10.5px] leading-tight text-fg-3">{t.note}</p>}
                      <p className={clsx("mt-0.5 text-[11px]", t.remaining <= 0 ? "text-fg-3" : t.remaining < 30 ? "text-flame-2" : "text-track-fg")}>{t.remaining <= 0 ? "Sold out" : t.remaining < 30 ? "Filling fast" : "Available"}</p>
                    </div>
                  ))}
                </div>
                <Pill onClick={() => { setAskQty(false); setPicked((p) => p.slice(0, qty)); }} disabled={qty === 0} variant="flame" size="lg" className="mt-6 w-full">
                  Select seats
                </Pill>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SeatButton({ seat, selected, label, onClick }: { seat: NonNullable<Seat>; selected: boolean; label: string; onClick: () => void }) {
  const sold = seat.state !== "available";
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      disabled={sold}
      onClick={onClick}
      className={clsx(
        "num relative grid h-[26px] w-[26px] place-items-center rounded-[8px] text-[9.5px] transition-[transform,background-color,border-color] duration-200 md:h-[30px] md:w-[30px] md:text-[10.5px]",
        sold && "cursor-not-allowed bg-seat-sold text-transparent",
        !sold && !selected && "border border-seat-free text-fg-2 hover:border-fg hover:text-fg",
        selected && "scale-[1.08] bg-flame text-white",
        seat.accessible && !sold && !selected && "border-tickets text-tickets",
      )}
    >
      {seat.accessible && !selected ? <IWheelchair size={14} /> : sold ? <span className="block h-[2px] w-2.5 rotate-45 bg-tint-2" aria-hidden /> : seat.number}
    </button>
  );
}

function Legend({ kind, children }: { kind: "available" | "selected" | "sold" | "accessible"; children: React.ReactNode }) {
  return (
    <li className="flex shrink-0 items-center gap-2">
      <span
        className={clsx(
          "grid h-4 w-4 place-items-center rounded-[8px]",
          kind === "available" && "border border-seat-free",
          kind === "selected" && "bg-flame",
          kind === "sold" && "bg-seat-sold",
          kind === "accessible" && "border border-tickets text-tickets",
        )}
        aria-hidden
      >
        {kind === "sold" && <span className="block h-[1.5px] w-2 rotate-45 bg-tint-2" />}
        {kind === "accessible" && <IAccess size={10} />}
      </span>
      {children}
    </li>
  );
}
