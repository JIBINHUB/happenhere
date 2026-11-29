"use client";

/**
 * District-style 2D seat selection.
 * UI only: availability here is demo data. In production the seat map snapshot and
 * holds come from the server, and every selection is confirmed by an atomic hold.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { EventItem, Seat, buildLayout, fmtDate, fmtTime, gbp } from "@/lib/data";
import { useBooking } from "@/lib/booking";
import { IAccess, IArrowLeft, IZoomIn, IZoomOut } from "@/components/icons";
import { Pill } from "@/components/ui";

type Picked = { id: string; tierId: string; pricePence: number };

const QTY_ICONS = ["🛵", "🚗", "🚙", "🚐", "🚌"];

export function SeatPicker({ event }: { event: EventItem }) {
  const router = useRouter();
  const { setDraft } = useBooking();
  const layout = useMemo(() => buildLayout(), []);
  const tierById = Object.fromEntries(event.tiers.map((t) => [t.id, t]));

  // Demo performances: the event night plus two more
  const performances = useMemo(() => {
    const base = new Date(event.startsAt).getTime();
    return [0, 1, 2].flatMap((d) => [0, 3].map((h) => new Date(base + d * 864e5 + h * 36e5).toISOString())).slice(0, 5);
  }, [event.startsAt]);
  const days = Array.from(new Set(performances.map((p) => p.slice(0, 10))));

  const [perf, setPerf] = useState(performances[0]);
  const [qty, setQty] = useState(2);
  const [askQty, setAskQty] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [announce, setAnnounce] = useState("");

  const pickedIds = new Set(picked.map((p) => p.id));
  const total = picked.reduce((s, p) => s + p.pricePence, 0);

  const onSeat = (tierId: string, rowSeats: Seat[], index: number) => {
    const price = tierById[tierId].pricePence;
    const seat = rowSeats[index];
    if (!seat || seat.state !== "available") return;

    // Toggle off a seat that's already chosen
    if (pickedIds.has(seat.id)) {
      setPicked(picked.filter((p) => p.id !== seat.id));
      setAnnounce(`${seat.id} removed`);
      return;
    }

    const start = picked.length >= qty ? [] : picked;
    const need = qty - start.length;
    const block: Picked[] = [];
    for (let i = index; i < rowSeats.length && block.length < need; i++) {
      const s = rowSeats[i];
      if (!s || s.state !== "available" || pickedIds.has(s.id)) break;
      block.push({ id: s.id, tierId, pricePence: price });
    }
    const next = [...start, ...block];
    setPicked(next);
    setAnnounce(`${block.map((b) => b.id).join(", ")} selected. ${next.length} of ${qty} seats chosen.`);
  };

  const proceed = () => {
    setDraft({ eventSlug: event.slug, performance: perf, seats: picked });
    router.push("/checkout");
  };

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[1100px] flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-ink/85 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link href={`/events/${event.slug}`} aria-label="Back to event" className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/[0.07]">
            <IArrowLeft />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[16px] font-semibold tracking-[-0.02em]">{event.title} {event.subtitle}</h1>
            <p className="truncate text-[12.5px] text-fg-3">{event.venue}, {event.city}</p>
          </div>
          <button onClick={() => setAskQty(true)} className="num flex h-9 items-center gap-1.5 rounded-full border border-black/[0.08] px-3.5 text-[13px]">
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
                className={clsx("flex w-[60px] shrink-0 flex-col items-center rounded-[16px] border py-2 transition-colors", active ? "border-fg bg-fg text-white" : "border-black/[0.08] text-fg-2 hover:border-black/[0.08]")}
              >
                <span className="label text-[10px]" style={{ color: "inherit", opacity: 0.7 }}>{fmtDate(firstPerf, { weekday: "short" })}</span>
                <span className="num text-[18px] leading-tight">{fmtDate(firstPerf, { day: "numeric" })}</span>
                <span className="text-[10.5px]">{fmtDate(firstPerf, { month: "short" })}</span>
              </button>
            );
          })}
          <span className="mx-1 w-px shrink-0 self-stretch bg-black/[0.07]" />
          {performances.filter((p) => p.slice(0, 10) === perf.slice(0, 10)).map((p) => (
            <button
              key={p}
              onClick={() => { setPerf(p); setPicked([]); }}
              aria-pressed={p === perf}
              className={clsx("num shrink-0 self-center rounded-[14px] border px-4 py-2.5 text-[13px] transition-colors", p === perf ? "border-flame bg-flame/15 text-white" : "border-black/[0.08] text-fg-2 hover:border-black/[0.08]")}
            >
              {fmtTime(p)}
            </button>
          ))}
        </div>
      </header>

      {/* Seat map */}
      <div className="relative flex-1">
        <div className="absolute right-4 top-4 z-20 flex flex-col overflow-hidden rounded-full border border-black/[0.08] bg-ink-2/90 backdrop-blur">
          <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.2).toFixed(1)))} className="grid h-10 w-10 place-items-center hover:bg-black/[0.07]"><IZoomIn size={18} /></button>
          <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} className="grid h-10 w-10 place-items-center border-t border-black/[0.08] hover:bg-black/[0.07]"><IZoomOut size={18} /></button>
        </div>

        <div className="no-scrollbar overflow-auto px-4 pb-44 pt-8" style={{ touchAction: "pan-x pan-y" }}>
          <div className="mx-auto w-max origin-top transition-transform duration-300 ease-[var(--ease-out-soft)]" style={{ transform: `scale(${zoom})` }}>
            {layout.map((section) => {
              const tier = tierById[section.tierId];
              return (
                <section key={section.tierId} className="mb-8" aria-label={`${tier.name}, ${gbp(tier.pricePence)}`}>
                  <div className="mb-3 flex items-center gap-3 pl-7">
                    <p className="num text-[12px] uppercase tracking-[0.12em] text-fg-2">
                      {gbp(tier.pricePence)} <span className="text-fg-3">·</span> {tier.name}
                    </p>
                    <span className="h-px flex-1 bg-black/[0.07]" />
                  </div>
                  <div className="space-y-2">
                    {section.rows.map(({ row, seats }) => (
                      <div key={row} className="flex items-center gap-2" role="group" aria-label={`Row ${row}`}>
                        <span className="num w-5 text-center text-[11px] text-fg-3" aria-hidden>{row}</span>
                        <div className="flex gap-[6px]">
                          {seats.map((s, i) =>
                            s === null ? (
                              <span key={`gap-${i}`} className="w-4" aria-hidden />
                            ) : (
                              <SeatButton
                                key={s.id}
                                seat={s}
                                selected={pickedIds.has(s.id)}
                                label={`Row ${s.row}, seat ${s.number}, ${tier.name}, ${gbp(tier.pricePence)}${s.accessible ? ", wheelchair accessible" : ""}${s.state === "sold" ? ", sold" : ""}`}
                                onClick={() => onSeat(section.tierId, seats, i)}
                              />
                            ),
                          )}
                        </div>
                        <span className="num w-5 text-center text-[11px] text-fg-3" aria-hidden>{row}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}

            {/* Stage – District puts the screen at the bottom */}
            <div className="mt-10 flex flex-col items-center">
              <svg viewBox="0 0 400 40" className="w-[min(560px,90%)]" aria-hidden>
                <defs>
                  <linearGradient id="stageGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ff5a1f" stopOpacity=".55" />
                    <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M10 30 Q200 0 390 30 L370 40 Q200 14 30 40 Z" fill="url(#stageGlow)" />
                <path d="M10 30 Q200 0 390 30" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" />
              </svg>
              <p className="label mt-2">Stage this way</p>
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{announce}</p>

      {/* Bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-ink/90 backdrop-blur-xl">
        <div className="mx-auto max-w-[1100px] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
          <ul className="no-scrollbar mb-3 flex justify-center gap-5 overflow-x-auto text-[12px] text-fg-2">
            <Legend kind="available">Available</Legend>
            <Legend kind="selected">Selected</Legend>
            <Legend kind="sold">Sold</Legend>
            <Legend kind="accessible">Accessible</Legend>
          </ul>
          <AnimatePresence initial={false}>
            {picked.length > 0 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <Pill onClick={proceed} variant="flame" size="lg" disabled={picked.length !== qty} className="w-full">
                  {picked.length === qty ? (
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
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="qty-title"
              className="relative w-full max-w-[460px] overflow-hidden rounded-t-[40px] border border-black/[0.08] bg-ink-2 p-7 text-center md:rounded-[40px]"
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
            >
              <div className="blob blob-flame -z-0 opacity-30" aria-hidden />
              <div className="relative">
                <h2 id="qty-title" className="text-[20px] font-semibold tracking-[-0.02em]">How many tickets?</h2>
                <motion.p key={qty} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="my-6 text-[64px] leading-none" aria-hidden>
                  {QTY_ICONS[Math.min(QTY_ICONS.length - 1, Math.floor((qty - 1) / 2))]}
                </motion.p>
                <div className="mx-auto grid max-w-[300px] grid-cols-5 justify-items-center gap-2">
                  {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
                    <button
                      key={n}
                      onClick={() => setQty(n)}
                      aria-pressed={qty === n}
                      className={clsx("num grid h-10 w-10 place-items-center rounded-full text-[15px] transition-colors", qty === n ? "bg-flame text-white" : "hover:bg-black/[0.07]")}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2 border-t border-black/[0.08] pt-5">
                  {event.tiers.map((t) => (
                    <div key={t.id}>
                      <p className="label text-[10px]">{t.name}</p>
                      <p className="num mt-1 text-[14px]">{gbp(t.pricePence)}</p>
                      <p className={clsx("mt-0.5 text-[11px]", t.remaining < 30 ? "text-flame-2" : "text-track-fg")}>{t.remaining < 30 ? "Filling fast" : "Available"}</p>
                    </div>
                  ))}
                </div>
                <Pill onClick={() => { setAskQty(false); setPicked((p) => p.slice(0, qty)); }} variant="flame" size="lg" className="mt-6 w-full">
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
        "num relative grid h-[26px] w-[26px] place-items-center rounded-[7px] text-[9.5px] transition-[transform,background-color,border-color] duration-200 md:h-[30px] md:w-[30px] md:text-[10.5px]",
        sold && "cursor-not-allowed bg-seat-sold text-transparent",
        !sold && !selected && "border border-seat-free text-fg-2 hover:border-fg hover:text-fg",
        selected && "scale-[1.08] bg-flame text-white shadow-[0_0_14px_rgb(255_90_31/.6)]",
        seat.accessible && !sold && !selected && "border-tickets text-tickets",
      )}
    >
      {seat.accessible && !selected ? <IAccess size={13} /> : sold ? <span className="block h-[2px] w-2.5 rotate-45 bg-black/[0.07]" aria-hidden /> : seat.number}
    </button>
  );
}

function Legend({ kind, children }: { kind: "available" | "selected" | "sold" | "accessible"; children: React.ReactNode }) {
  return (
    <li className="flex shrink-0 items-center gap-2">
      <span
        className={clsx(
          "grid h-4 w-4 place-items-center rounded-[4px]",
          kind === "available" && "border border-seat-free",
          kind === "selected" && "bg-flame",
          kind === "sold" && "bg-seat-sold",
          kind === "accessible" && "border border-tickets text-tickets",
        )}
        aria-hidden
      >
        {kind === "sold" && <span className="block h-[1.5px] w-2 rotate-45 bg-black/[0.07]" />}
        {kind === "accessible" && <IAccess size={10} />}
      </span>
      {children}
    </li>
  );
}
