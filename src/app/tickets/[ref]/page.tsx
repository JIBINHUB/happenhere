"use client";

import { PassSkeleton } from "@/components/skeletons";
import { use, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, fmtDate, fmtTime, gbp, img } from "@/lib/data";
import { useEvent } from "@/lib/events";
import { useBooking } from "@/lib/booking";
import { DotQR } from "@/components/qr";
import { IChevronLeft, IMore, ISend } from "@/components/icons";
import { customerCancelBooking } from "@/lib/seats-api";
import { TicketPrinter } from "@/components/ticket-printer";
import { drawTicket, saveTicketImage } from "@/lib/ticket-image";
import { Barcode } from "@/components/barcode";
import { Wordmark } from "@/components/nav";

function useStartsIn(iso: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return "—";
  const diff = new Date(iso).getTime() - now;
  if (diff <= 0) return "Now";
  const d = Math.floor(diff / 864e5);
  const h = Math.floor((diff / 36e5) % 24);
  return d ? `${d}d ${String(h).padStart(2, "0")}h` : `${h}h ${String(Math.floor((diff / 6e4) % 60)).padStart(2, "0")}m`;
}

export default function PassPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = use(params);
  const { tickets, markCancelled, ready } = useBooking();
  // Sample ticket (BX-TEST-…) so the design can be previewed directly
  const t =
    tickets.find((x) => x.ref === ref) ?? { ref, eventSlug: EVENTS[0].slug, performance: EVENTS[0].startsAt, seats: ["M14", "M13"], label: "2× Royal Circle", totalPence: 19800, name: "" };
  const found = useEvent(t.eventSlug).event;
  const e = found ?? EVENTS[0];
  const count = Math.max(1, t.seats.length || parseInt(t.label) || 1);
  const [i, setI] = useState(0);
  const startsIn = useStartsIn(t.performance);
  const name = ("name" in t && t.name) || "";
  const cancelled = "cancelled" in t && !!t.cancelled;
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelledNow, setCancelledNow] = useState<string | null>(null); // the event title, kept once the ticket is gone
  const [transferNote, setTransferNote] = useState(false);
  const isDemo = !tickets.some((x) => x.ref === ref);
  const tierName = t.label.replace(/^\d+×\s*/, "").split(",")[0];
  const [saving, setSaving] = useState(false);
  // the side notches sit exactly on the dashed tear line, whatever the picture's height
  const shell = useRef<HTMLDivElement>(null);
  const tear = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sh = shell.current, tl = tear.current;
    if (!sh || !tl) return;
    const set = () => sh.style.setProperty("--notch-y", `${tl.offsetTop + tl.offsetHeight / 2}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(sh);
    return () => ro.disconnect();
  }, []);
  const [saveError, setSaveError] = useState("");

  // Save every ticket in the order as a picture (works offline at the door)
  const save = async () => {
    setSaving(true);
    setSaveError("");
    try {
      for (let k = 0; k < count; k++) {
        const blob = await drawTicket({
          ref: t.ref, index: k, count, tier: tierName, title: `${e.title} ${e.subtitle ?? ""}`.trim(), place: `${e.venue} · ${e.city}`,
          date: fmtDate(t.performance, { weekday: "short", day: "numeric", month: "short" }), time: fmtTime(t.performance),
          seatLabel: t.seats.length ? "Seat" : "Zone", seat: t.seats[k] ?? "GA Floor", guest: name || "Ticket holder",
          doors: e.doors ?? "—", paid: gbp(Math.round(t.totalPence / count)), photo: img(e.thumb ?? e.cover, 1200),
        });
        await saveTicketImage(blob, `brittix-ticket-${t.ref}${count > 1 ? `-${k + 1}` : ""}.png`);
      }
    } catch {
      setSaveError("Couldn't save the ticket. Try again, or take a screenshot.");
    }
    setSaving(false);
  };

  // A real booking that isn't on this phone (cancelled, or booked on another device): never show a sample ticket for it
  if (cancelledNow !== null) return <CancelledDone title={cancelledNow} />;
  if (isDemo && !ref.startsWith("BX-TEST")) return ready ? <NotOnDevice ready /> : <PassSkeleton />;

  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      {/* Orange wash */}
      <div className="absolute inset-0 -z-10 bg-flame" />

      <div className="mx-auto max-w-[460px] px-5 pb-10 pt-5">
        <div className="on-photo">
        <div className="flex items-center justify-between">
          <Link data-back="true" href="/tickets" aria-label="Back to my tickets" className="grid h-12 w-12 place-items-center rounded-full bg-white/18 "><IChevronLeft /></Link>
          <h1 className="text-[17px] font-semibold tracking-[-0.02em]">My pass</h1>
          <button aria-label="More options" className="grid h-12 w-12 place-items-center rounded-full bg-white/18 "><IMore /></button>
        </div>

        <div className="mt-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">Confirmed · Order #{t.ref}</p>
            <p className="font-display mt-2 text-[24px] font-bold leading-[1.02] tracking-[-0.03em]">
              You&apos;re in,
              <br />
              <span className="accent !text-white text-[1.12em]">{name ? `${name.split(" ")[0]}.` : "see you there."}</span>
            </p>
          </div>
          <div className="shrink-0 pb-1 text-right">
            <p className="text-[11.5px] text-white/75">Starts in</p>
            <p className="num whitespace-nowrap text-[22px] font-semibold tracking-[-0.02em]">{startsIn}</p>
          </div>
        </div>

        </div>
        <div className={clsx("mt-6 transition-opacity", cancelled && "pointer-events-none opacity-45 grayscale")}>
        <TicketPrinter printKey={`${t.ref}-${i}`}>
        <div
          ref={shell}
          className="ticket-shell relative isolate overflow-hidden rounded-[22px] bg-paper p-2.5 text-black"
          style={{ ["--notch-y" as string]: "67.5%" }}
        >
          {/* Brittix watermark, faint and tilted, behind everything */}
          <div aria-hidden className="pointer-events-none absolute -inset-16 -z-10 flex rotate-[-24deg] flex-col justify-center gap-7 opacity-[0.055]">
            {Array.from({ length: 9 }).map((_, r) => (
              <div key={r} className="flex gap-6 whitespace-nowrap" style={{ marginLeft: r % 2 ? -30 : -80 }}>
                {Array.from({ length: 5 }).map((__, c) => <Wordmark key={c} className="h-[22px] w-auto shrink-0 text-black" />)}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between px-1.5 pb-2.5 pt-1">
            <span className="flex flex-col gap-1.5">
              <Wordmark className="h-[17px] w-auto text-black" />
              <span className="text-[9.5px] font-semibold uppercase leading-none tracking-[0.14em] text-black/60">Admit one</span>
            </span>
            <Barcode value={t.ref} className="h-9 w-[150px]" />
          </div>
          {/* the event picture, full width and whole, with the details on top of it */}
          <div className="relative isolate overflow-hidden rounded-[18px] bg-[#1d1410]">
            <TicketPhoto src={img(e.thumb ?? e.cover, 1200)} alt={`${e.title} poster`} />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
            <p className="absolute inset-x-0 bottom-0 px-4 pb-3.5 text-[21px] font-semibold leading-[1.12] tracking-[-0.03em] text-white [text-shadow:0_1px_8px_rgb(0_0_0/.45)]">{e.title} <span className="text-white/70">{e.subtitle}</span></p>
          </div>

          <div className="px-3.5 pt-3.5">
            <p className="text-[13px] text-black/50">{e.venue} · {e.city}</p>
            <dl className="mt-3 grid grid-cols-3 gap-y-3.5">
              <Cell k="Date" v={fmtDate(t.performance, { weekday: "short", day: "numeric", month: "short" })} />
              <Cell k="Starts" v={fmtTime(t.performance)} center />
              <Cell k={t.seats.length ? "Seat" : "Zone"} v={t.seats[i] ?? "GA Floor"} right />
              <Cell k="Guest" v={name || "Ticket holder"} />
              <Cell k="Doors" v={e.doors ?? "—"} center />
              <Cell k="Paid" v={gbp(Math.round(t.totalPence / count))} right />
            </dl>
          </div>

          <div ref={tear} className="mx-3 my-4 border-t-2 border-dashed border-black/12" aria-hidden />

          <div className="flex items-center gap-4 px-3.5 pb-3.5">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="shrink-0 rounded-[22px] bg-white p-2.5">
                <DotQR value={`hh:t:${t.ref}:${i + 1}`} size={108} color="#0c0908" shape="square" />
              </motion.div>
            </AnimatePresence>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold tracking-[-0.02em]">Scan at the door</p>
              <p className="mt-1 text-[12.5px] leading-snug text-black/55">Turn your brightness up. A screenshot works too.</p>
              {count > 1 && (
                <div className="mt-3 flex items-center gap-2">
                  {Array.from({ length: count }).map((_, k) => (
                    <button key={k} onClick={() => setI(k)} aria-label={`Show ticket ${k + 1}`} aria-pressed={i === k} className={clsx("h-1.5 rounded-full transition-all", i === k ? "brand-line w-5" : "w-1.5 bg-black/20")} />
                  ))}
                  <span className="ml-1 text-[11.5px] text-black/50">Ticket {i + 1} of {count}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        </TicketPrinter>
        </div>

        {cancelled ? (
          <div className="mt-5 rounded-[22px] bg-black/25 p-5 text-center">
            <p className="text-[17px] font-semibold">This booking is cancelled</p>
            <p className="mt-1 text-[13px] text-white/75">The seats are back on sale and these tickets won&apos;t scan at the door.</p>
            <Link href="/discover" className="mt-4 inline-flex h-11 items-center rounded-full bg-white px-6 text-[14px] font-semibold text-[#111]">Find another event</Link>
          </div>
        ) : (<>
        <div className="mt-5 grid grid-cols-[1.4fr_minmax(0,1fr)] gap-3">
          <button className="flex h-14 items-center justify-center gap-2 rounded-full bg-fg text-[15px] font-semibold text-ink disabled:opacity-60" onClick={save} disabled={saving}>
            <IDownload /> {saving ? "Saving…" : count > 1 ? `Save ${count} tickets` : "Save ticket"}
          </button>
          <button type="button" onClick={() => { setTransferNote(true); setTimeout(() => setTransferNote(false), 3000); }} className="soft-btn flex h-14 items-center justify-center gap-2 rounded-full text-[15px] font-semibold">
            <ISend size={18} /> Transfer
          </button>
        </div>
        {transferNote && <p role="status" className="mt-3 text-center text-[13px] font-medium text-white">Sending tickets to a friend is coming soon. For now, share the saved ticket picture.</p>}
        {saveError && <p role="alert" className="mt-3 text-center text-[13px] font-medium text-white">{saveError}</p>}
        {!isDemo && (
          <button type="button" onClick={() => setCancelOpen(true)} className="mx-auto mt-4 block text-[13.5px] font-medium text-white/80 underline decoration-white/40 underline-offset-4 hover:text-white">
            Cancel booking
          </button>
        )}
        </>)}
        {cancelOpen && <CancelSheet bookingRef={t.ref} title={e.title} onClose={() => setCancelOpen(false)} email={("email" in t && t.email) || ""} onDone={() => { setCancelledNow(e.title); markCancelled(t.ref); setCancelOpen(false); }} />}
        <p className="mt-3 text-center text-[11.5px] text-fg-3">The QR code holds an opaque reference only — no personal details. Transfers depend on the organiser&apos;s terms.</p>
      </div>
    </div>
  );
}

function Cell({ k, v, center, right }: { k: string; v: string; center?: boolean; right?: boolean }) {
  return (
    <div className={clsx(center && "text-center", right && "text-right")}>
      <dt className="text-[11.5px] text-black/45">{k}</dt>
      <dd className="num truncate text-[15px] font-medium tracking-[-0.01em]">{v}</dd>
    </div>
  );
}

function IDownload() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" />
    </svg>
  );
}

/** The event picture on the pass: tries again if it doesn't arrive, then shows a neat placeholder. */
function TicketPhoto({ src, alt }: { src: string; alt: string }) {
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<"loading" | "ok" | "failed">("loading");
  const url = tries ? `${src}${src.includes("?") ? "&" : "?"}r=${tries}` : src;
  return state === "failed" ? (
    <div aria-label={alt} role="img" className="grid aspect-[16/10] w-full place-items-center bg-gradient-to-br from-[#2a1a5e] via-[#7b2d8b] to-flame">
      <Wordmark className="h-7 w-auto text-white/35" />
    </div>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={url} src={url} alt={alt} decoding="async"
      onLoad={() => setState("ok")}
      onError={() => (tries < 2 ? setTimeout(() => setTries((n) => n + 1), 600 * (tries + 1)) : setState("failed"))}
      className={clsx("block w-full object-cover", state === "ok" ? "h-auto" : "aspect-[16/10] text-transparent")} />
  );
}

/** "Cancel booking": the customer confirms with the email they booked with. */
function CancelSheet({ bookingRef, title, email: known, onClose, onDone }: { bookingRef: string; title: string; email: string; onClose: () => void; onDone: () => void }) {
  const [email, setEmail] = useState(known);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError("");
    const r = await customerCancelBooking(bookingRef, email);
    setBusy(false);
    if (r.ok) onDone();
    else setError(r.message || (r.error === "network" ? "No connection. Try again." : "Couldn't cancel. Try again."));
  };
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-3 backdrop-blur-md sm:items-center" role="dialog" aria-modal="true" aria-labelledby="cancel-title" onClick={onClose}>
      <form onSubmit={submit} onClick={(ev) => ev.stopPropagation()} className="bx-pop w-full max-w-[400px] [filter:drop-shadow(0_24px_50px_rgb(0_0_0/.55))]">
        <div className="ticket-shell relative overflow-hidden rounded-[24px] bg-paper text-black" style={{ ["--notch-y" as string]: "118px" }}>
          {/* top of the stub: what is being torn up */}
          <div className="relative h-[118px] px-6 pt-5">
            <div className="flex items-center justify-between">
              <Wordmark className="h-[15px] w-auto text-black" />
              <span className="num text-[11px] font-semibold tracking-[0.12em] text-black/45">#{bookingRef}</span>
            </div>
            <p className="mt-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-black/45">Cancelling</p>
            <p className="mt-0.5 truncate pr-24 text-[19px] font-semibold tracking-[-0.02em]">{title}</p>
            <span aria-hidden className="absolute right-5 top-[46px] rotate-[-14deg] rounded-[8px] border-[2.5px] border-[#e5484d] px-2.5 py-0.5 text-[20px] font-black tracking-[0.2em] text-[#e5484d] opacity-85 mix-blend-multiply">VOID</span>
          </div>
          <div className="mx-4 border-t-2 border-dashed border-black/15" />
          {/* bottom of the stub: confirm */}
          <div className="px-6 pb-6 pt-5">
            <p id="cancel-title" className="text-[21px] font-semibold tracking-[-0.03em]">Tear up these tickets?</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-black/60">They stop working at the door and the seats go straight back on sale. This can&apos;t be undone.</p>
            <label className="mt-5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-black/45" htmlFor="cancel-email">Email you booked with</label>
            <input id="cancel-email" type="email" required autoComplete="email" value={email} onChange={(ev) => setEmail(ev.target.value)}
              className="mt-2 h-12 w-full rounded-[14px] border-2 border-black/10 bg-white px-4 text-[15px] text-black outline-none transition-colors placeholder:text-black/30 focus:border-flame" placeholder="you@example.com" />
            {error && <p role="alert" className="mt-2.5 text-[13px] font-medium text-[#d03a3f]">{error}</p>}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={onClose} className="h-12 rounded-full bg-black text-[14.5px] font-semibold text-white">Keep tickets</button>
              <button type="submit" disabled={busy || !email} className="h-12 rounded-full bg-[#e5484d] text-[14.5px] font-semibold text-white shadow-[0_6px_18px_rgb(229_72_77/.35)] disabled:opacity-50">{busy ? "Cancelling…" : "Cancel booking"}</button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Shown for a ticket link that isn't saved on this phone, for example a cancelled booking. */
function NotOnDevice({ ready }: { ready: boolean }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      {ready && (
        <div className="max-w-[340px]">
          <p className="text-[22px] font-semibold tracking-[-0.02em]">This ticket isn&apos;t here</p>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-2">It may have been cancelled, or it was booked on another phone. Open the link from the phone you booked with.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/tickets" className="inline-flex h-11 items-center rounded-full bg-fg px-5 text-[14px] font-semibold text-ink">My tickets</Link>
            <Link href="/discover" className="soft-btn inline-flex h-11 items-center rounded-full px-5 text-[14px] font-semibold">Find events</Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Shown straight after a customer cancels: clear confirmation, then where to go next. */
function CancelledDone({ title }: { title: string }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div className="bx-pop max-w-[340px]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10 text-[26px]" aria-hidden>✓</span>
        <p className="mt-4 text-[22px] font-semibold tracking-[-0.02em]">Booking cancelled</p>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-2">Your tickets for {title} no longer work and the seats are back on sale. It&apos;s been removed from this phone.</p>
        <Link href="/discover" className="mt-6 inline-flex h-11 items-center rounded-full bg-fg px-6 text-[14px] font-semibold text-ink">Find another event</Link>
      </div>
    </div>
  );
}
