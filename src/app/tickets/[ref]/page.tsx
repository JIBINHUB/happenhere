"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { EVENTS, fmtDate, fmtTime, gbp, getEvent } from "@/lib/data";
import { useBooking } from "@/lib/booking";
import { DotQR } from "@/components/qr";
import { IChevronLeft, IMore, ISend, IWallet } from "@/components/icons";
import { Photo } from "@/components/ui";
import { Barcode } from "@/components/barcode";
import { shineProps, tiltProps } from "@/lib/shine";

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
  const e = getEvent(t.eventSlug)!;
  const count = Math.max(1, t.seats.length || parseInt(t.label) || 1);
  const [i, setI] = useState(0);
  const startsIn = useStartsIn(t.performance);
  const name = ("name" in t && t.name) || "";
  const tierName = t.label.replace(/^\d+×\s*/, "").split(",")[0];

  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      {/* Orange wash */}
      <div className="absolute inset-0 -z-10 bg-flame" />

      <div className="mx-auto max-w-[460px] px-5 pb-10 pt-5">
        <div className="on-photo">
        <div className="flex items-center justify-between">
          <Link href="/tickets" aria-label="Back to my tickets" className="grid h-12 w-12 place-items-center rounded-full bg-white/18 "><IChevronLeft /></Link>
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
        <div className="[perspective:1100px]" {...tiltProps}>
        <div className="transition-transform duration-200 ease-out hover:[transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]">
        <motion.div
          {...shineProps}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="ticket-shell metal-silver metal-shine mt-6 rounded-[22px] p-2.5"
          style={{ ["--notch-y" as string]: "67.5%" }}
        >
          <div className="flex items-center justify-between px-1.5 pb-2.5 pt-1">
            <span className="text-[10px] font-semibold uppercase leading-tight tracking-[0.08em]">Happen Here<br />Admit one</span>
            <Barcode value={t.ref} className="h-9 w-[150px]" />
          </div>
          <div className="relative isolate h-[132px] overflow-hidden rounded-[22px]">
            <Photo id={e.cover} alt="" w={900} h={300} className="absolute inset-0 -z-10 h-full w-full" />
            <div className="absolute inset-0 -z-10 bg-black/40" />
            <div className="flex items-start justify-between p-3">
              <span className="rounded-[22px] bg-flame px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white">{tierName}</span>
              <span className="num rounded-[22px] bg-black/40 px-2.5 py-1 text-[11px] text-white ">{String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
            </div>
            <p className="absolute bottom-3 left-4 right-4 truncate text-[21px] font-semibold tracking-[-0.03em] text-white">{e.title} {e.subtitle}</p>
          </div>

          <div className="px-3.5 pt-3.5">
            <p className="text-[13px] text-black/70">{e.venue} · {e.city}</p>
            <dl className="mt-3 grid grid-cols-3 gap-y-3.5">
              <Cell k="Date" v={fmtDate(t.performance, { weekday: "short", day: "numeric", month: "short" })} />
              <Cell k="Starts" v={fmtTime(t.performance)} center />
              <Cell k={t.seats.length ? "Seat" : "Zone"} v={t.seats[i] ?? "GA Floor"} right />
              <Cell k="Guest" v={name || "Ticket holder"} />
              <Cell k="Doors" v={e.doors ?? "—"} center />
              <Cell k="Paid" v={gbp(Math.round(t.totalPence / count))} right />
            </dl>
          </div>

          <div className="mx-3 my-4 border-t-2 border-dashed border-black/12" aria-hidden />

          <div className="flex items-center gap-4 px-3.5 pb-3.5">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="relative z-30 shrink-0 rounded-[22px] bg-white p-2.5">
                <DotQR value={`hh:t:${t.ref}:${i + 1}`} size={108} color="#0c0908" shape="square" />
              </motion.div>
            </AnimatePresence>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold tracking-[-0.02em]">Scan at the door</p>
              <p className="mt-1 text-[12.5px] leading-snug text-black/70">Turn your brightness up. A screenshot works too.</p>
              {count > 1 && (
                <div className="mt-3 flex items-center gap-2">
                  {Array.from({ length: count }).map((_, k) => (
                    <button key={k} onClick={() => setI(k)} aria-label={`Show ticket ${k + 1}`} aria-pressed={i === k} className={clsx("h-1.5 rounded-full transition-all", i === k ? "w-5 bg-flame" : "w-1.5 bg-black/20")} />
                  ))}
                  <span className="ml-1 text-[11.5px] text-black/70">Ticket {i + 1} of {count}</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
        </div>
        </div>

        <div className="mt-5 grid grid-cols-[1.4fr_minmax(0,1fr)] gap-3">
          <button className="flex h-14 items-center justify-center gap-2 rounded-full bg-fg text-[15px] font-semibold text-ink" onClick={() => window.print()}>
            <IWallet size={19} /> Add to Wallet
          </button>
          <button className="soft-btn flex h-14 items-center justify-center gap-2 rounded-full text-[15px] font-semibold">
            <ISend size={18} /> Transfer
          </button>
        </div>
        <p className="mt-3 text-center text-[11.5px] text-fg-3">The QR code holds an opaque reference only — no personal details. Transfers depend on the organiser&apos;s terms.</p>
      </div>
    </div>
  );
}

function Cell({ k, v, center, right }: { k: string; v: string; center?: boolean; right?: boolean }) {
  return (
    <div className={clsx(center && "text-center", right && "text-right")}>
      <dt className="text-[11.5px] text-black/70">{k}</dt>
      <dd className="num truncate text-[15px] font-medium tracking-[-0.01em]">{v}</dd>
    </div>
  );
}
