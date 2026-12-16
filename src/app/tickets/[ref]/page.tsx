"use client";

import { use, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, fmtDate, fmtTime, gbp, img } from "@/lib/data";
import { useEvent } from "@/lib/events";
import { useBooking } from "@/lib/booking";
import { DotQR } from "@/components/qr";
import { IChevronLeft, IMore, ISend } from "@/components/icons";
import { Photo } from "@/components/ui";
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
  const { tickets } = useBooking();
  // Demo fallback so the design can be previewed directly
  const t =
    tickets.find((x) => x.ref === ref) ?? { ref, eventSlug: EVENTS[0].slug, performance: EVENTS[0].startsAt, seats: ["M14", "M13"], label: "2× Royal Circle", totalPence: 19800, name: "" };
  const found = useEvent(t.eventSlug).event;
  const e = found ?? EVENTS[0];
  const count = Math.max(1, t.seats.length || parseInt(t.label) || 1);
  const [i, setI] = useState(0);
  const startsIn = useStartsIn(t.performance);
  const name = ("name" in t && t.name) || "";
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
          doors: e.doors ?? "—", paid: gbp(Math.round(t.totalPence / count)), photo: img(e.thumb ?? e.cover, 900),
        });
        await saveTicketImage(blob, `brittix-ticket-${t.ref}${count > 1 ? `-${k + 1}` : ""}.png`);
      }
    } catch {
      setSaveError("Couldn't save the ticket. Try again, or take a screenshot.");
    }
    setSaving(false);
  };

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
        <div className="mt-6">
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
            <Photo id={e.thumb ?? e.cover} alt={`${e.title} poster`} w={900} className="block h-auto w-full" />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
            <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
              <span className="flex items-center gap-1.5 rounded-full bg-black/35 py-1 pl-1.5 pr-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white ring-1 ring-white/25 backdrop-blur-md">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-gradient-to-br from-[#ffb08f] via-flame to-[#c2380c] shadow-[0_0_8px_rgb(255_90_36/.7)]">
                  <svg width="9" height="9" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 2.5l2.6 6.3 6.9.6-5.2 4.5 1.6 6.7L12 17l-5.9 3.6 1.6-6.7L2.5 9.4l6.9-.6z" /></svg>
                </span>
                {tierName}
              </span>
              <span className="num rounded-full bg-black/35 px-2.5 py-1 text-[11px] text-white ring-1 ring-white/25 backdrop-blur-md">{String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
            </div>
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

        <div className="mt-5 grid grid-cols-[1.4fr_minmax(0,1fr)] gap-3">
          <button className="flex h-14 items-center justify-center gap-2 rounded-full bg-fg text-[15px] font-semibold text-ink disabled:opacity-60" onClick={save} disabled={saving}>
            <IDownload /> {saving ? "Saving…" : count > 1 ? `Save ${count} tickets` : "Save ticket"}
          </button>
          <button className="soft-btn flex h-14 items-center justify-center gap-2 rounded-full text-[15px] font-semibold">
            <ISend size={18} /> Transfer
          </button>
        </div>
        {saveError && <p role="alert" className="mt-3 text-center text-[13px] font-medium text-white">{saveError}</p>}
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
