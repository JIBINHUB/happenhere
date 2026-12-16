"use client";

/**
 * Door scanner, one per event. Pick the event, open the camera and point it at a ticket's QR code
 * (on a phone screen or a saved picture). Supabase checks the ticket and records it as "in" once:
 * a second scan shows when it was first scanned, and a ticket for another event is refused.
 * Works in the organiser dashboard and the owner dashboard (each passes its own scan calls).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import type { EventItem } from "@/lib/data";
import { fmtDate, fmtTime } from "@/lib/data";
import type { Res, ScanResult, ScanStats } from "@/lib/admin-api";
import { errorText } from "./dashboard";

export type ScanApi = {
  scan: (slug: string, code: string) => Promise<Res<ScanResult>>;
  stats: (slug: string) => Promise<Res<ScanStats>>;
};

export function Scanner({ api, events }: { api: ScanApi; events: EventItem[] }) {
  const [slug, setSlug] = useState<string | null>(null);
  const ev = events.find((e) => e.slug === slug);
  if (ev) return <EventScanner key={ev.slug} api={api} ev={ev} onBack={() => setSlug(null)} />;

  const soon = [...events].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  return (
    <section>
      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Scan tickets</h2>
      <p className="mt-1 text-[14px] text-fg-2">Choose the event at the door. Each event has its own scanner, so a ticket for another event is turned away.</p>
      {soon.length === 0 ? (
        <p className="mt-6 text-[14px] text-fg-3">No events you can scan yet.</p>
      ) : (
        <ul className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]">
          {soon.map((e) => (
            <li key={e.slug}>
              <button type="button" onClick={() => setSlug(e.slug)} className="flex w-full items-center gap-3.5 py-3.5 text-left transition-colors hover:bg-white/[0.03]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.thumb ?? e.cover} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" onError={(x) => { x.currentTarget.style.visibility = "hidden"; }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{e.title}{e.subtitle ? ` ${e.subtitle}` : ""}</span>
                  <span className="block text-[13px] text-fg-3">{fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(e.startsAt)} · {e.venue}</span>
                </span>
                <span className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-semibold text-[#111]"><IScan /> Scan</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type Shown = { r: ScanResult; code: string } | { error: string };

function EventScanner({ api, ev, onBack }: { api: ScanApi; ev: EventItem; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const busy = useRef(false);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const [camera, setCamera] = useState<"off" | "starting" | "on" | "denied" | "none">("off");
  const [shown, setShown] = useState<Shown | null>(null);
  const [stats, setStats] = useState<ScanStats | null>(null);
  const [typed, setTyped] = useState("");

  const loadStats = useCallback(async () => {
    const r = await api.stats(ev.slug);
    if (r.ok) setStats(r.data);
  }, [api, ev.slug]);
  useEffect(() => { loadStats(); const t = setInterval(loadStats, 15000); return () => clearInterval(t); }, [loadStats]);

  const check = useCallback(async (code: string) => {
    if (busy.current) return;
    busy.current = true;
    const r = await api.scan(ev.slug, code);
    const s: Shown = r.ok ? { r: r.data, code } : { error: errorText(r.error, r.message) };
    setShown(s);
    feedback("r" in s && s.r.result === "ok" ? "ok" : "bad");
    loadStats();
    // ready for the next ticket after a moment
    setTimeout(() => { busy.current = false; }, 1800);
  }, [api, ev.slug, loadStats]);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamera("off");
  }, []);
  useEffect(() => stop, [stop]);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setCamera("none");
    setCamera("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      stream.current = s;
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      setCamera("on");
    } catch (e) {
      setCamera((e as Error).name === "NotAllowedError" ? "denied" : "none");
    }
  };

  // read frames while the camera is on
  useEffect(() => {
    if (camera !== "on") return;
    const cv = document.createElement("canvas");
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    let raf = 0;
    let lastRun = 0;
    // the QR reader loads only when the camera opens, so it never weighs on other pages
    let jsQR: typeof import("jsqr").default | null = null;
    import("jsqr").then((m) => { jsQR = m.default; });
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const v = video.current;
      if (!jsQR || !v || v.readyState < 2 || now - lastRun < 140 || busy.current) return;
      lastRun = now;
      const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
      cv.width = Math.round(v.videoWidth * scale);
      cv.height = Math.round(v.videoHeight * scale);
      cx.drawImage(v, 0, 0, cv.width, cv.height);
      const found = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: "dontInvert" });
      if (!found?.data) return;
      // the same ticket held in front of the camera only counts once every few seconds
      if (found.data === last.current.code && Date.now() - last.current.at < 4000) return;
      last.current = { code: found.data, at: Date.now() };
      check(found.data);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [camera, check]);

  const pct = stats && stats.sold ? Math.round((stats.in / stats.sold) * 100) : 0;

  return (
    <section>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => { stop(); onBack(); }} aria-label="Back to events" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[0.08] hover:bg-white/[0.14]">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" d="M14.5 6l-6 6 6 6" /></svg>
        </button>
        <div className="min-w-0">
          <p className="text-[12px] uppercase tracking-[0.14em] text-fg-3">Scanner</p>
          <h2 className="truncate text-[19px] font-semibold tracking-[-0.02em]">{ev.title}{ev.subtitle ? ` ${ev.subtitle}` : ""}</h2>
        </div>
      </div>

      {/* door count */}
      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="num text-[40px] font-semibold leading-none tracking-[-0.03em]">{stats?.in ?? "—"}<span className="text-[20px] text-fg-3"> / {stats?.sold ?? "—"}</span></p>
          <p className="mt-1.5 text-[13px] text-fg-3">tickets in</p>
        </div>
        <p className="text-[13px] text-fg-3">{fmtDate(ev.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(ev.startsAt)}</p>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          {/* camera */}
          <div className="relative aspect-square w-full max-w-[480px] overflow-hidden rounded-[24px] bg-black">
            <video ref={video} playsInline muted className={clsx("h-full w-full object-cover", camera !== "on" && "invisible")} />
            {camera === "on" && (
              <div className="pointer-events-none absolute inset-[18%]">
                {["left-0 top-0 border-l-[3px] border-t-[3px] rounded-tl-[18px]", "right-0 top-0 border-r-[3px] border-t-[3px] rounded-tr-[18px]", "bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-[18px]", "bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-[18px]"].map((c) => (
                  <span key={c} className={clsx("absolute h-9 w-9 border-white", c)} />
                ))}
                <span className="bx-scanline absolute inset-x-2 h-[2px] rounded-full bg-flame shadow-[0_0_12px_#ff5a24]" />
              </div>
            )}
            {camera !== "on" && (
              <div className="absolute inset-0 grid place-items-center p-6 text-center">
                <div>
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10"><IScan size={26} /></span>
                  <p className="mt-4 text-[15px] font-medium">
                    {camera === "denied" ? "Camera is blocked" : camera === "none" ? "No camera here" : "Point the camera at a ticket"}
                  </p>
                  <p className="mt-1 text-[13px] text-fg-3">
                    {camera === "denied" ? "Allow the camera for brittix.com in your browser settings, then try again." : camera === "none" ? "Type the order number below instead." : "The QR code on the pass or the saved picture."}
                  </p>
                  {camera !== "none" && (
                    <button type="button" onClick={start} disabled={camera === "starting"} className="mt-5 h-11 rounded-full bg-white px-6 text-[14px] font-semibold text-[#111] disabled:opacity-50">
                      {camera === "starting" ? "Starting…" : "Start camera"}
                    </button>
                  )}
                </div>
              </div>
            )}
            {camera === "on" && (
              <button type="button" onClick={stop} className="absolute bottom-3 right-3 h-9 rounded-full bg-black/55 px-4 text-[13px] font-medium text-white backdrop-blur">Stop</button>
            )}
          </div>

          {/* typed order number, for a ticket that won't scan */}
          <form className="mt-4 flex max-w-[480px] gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { busy.current = false; check(typed.trim()); setTyped(""); } }}>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type the order number, e.g. BX-2026-123456:2" autoCapitalize="characters" aria-label="Order number"
              className="h-11 min-w-0 flex-1 rounded-full border border-white/15 bg-white/[0.04] px-4 text-[14px] outline-none placeholder:text-fg-3 focus:border-white/50" />
            <button type="submit" className="h-11 shrink-0 rounded-full bg-white/[0.1] px-5 text-[14px] font-semibold hover:bg-white/[0.16]">Check</button>
          </form>
        </div>

        <div>
          <Result shown={shown} />
          <h3 className="mt-6 text-[13px] font-medium uppercase tracking-[0.14em] text-fg-3">Latest in</h3>
          {stats?.recent.length ? (
            <ul className="mt-2 divide-y divide-white/[0.07]">
              {stats.recent.map((x) => (
                <li key={`${x.ref}-${x.ticket_no}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                  <span className="min-w-0 truncate">{x.name}{x.seat ? <span className="text-fg-3"> · {x.seat}</span> : null}</span>
                  <span className="num shrink-0 text-[12.5px] text-fg-3">{new Date(x.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[13.5px] text-fg-3">No one scanned in yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Result({ shown }: { shown: Shown | null }) {
  if (!shown) return <div className="rounded-[20px] border border-dashed border-white/15 p-5 text-[14px] text-fg-3">The result of each scan shows here.</div>;
  if ("error" in shown) return <Card tone="bad" title="Couldn't check" text={shown.error} />;
  const r = shown.r;
  const who = [r.name, r.seat ? `Seat ${r.seat}` : r.label].filter(Boolean).join(" · ");
  const n = r.quantity && r.quantity > 1 ? `Ticket ${r.ticket_no} of ${r.quantity}` : "";
  const time = r.at ? new Date(r.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
  switch (r.result) {
    case "ok": return <Card tone="ok" title="Welcome in" text={who} sub={[n, `Order ${r.ref}`].filter(Boolean).join(" · ")} key={`${r.ref}${r.ticket_no}${r.at}`} />;
    case "already": return <Card tone="warn" title="Already scanned" text={`${who}`} sub={`First scanned at ${time}${n ? ` · ${n}` : ""}`} key={`a${r.ref}${r.ticket_no}${Date.now()}`} />;
    case "other_event": return <Card tone="bad" title="Wrong event" text={`This ticket is for ${r.event ?? "another event"}.`} key={`o${Date.now()}`} />;
    case "cancelled": return <Card tone="bad" title="Cancelled ticket" text={`Order ${r.ref} was cancelled.`} key={`c${Date.now()}`} />;
    default: return <Card tone="bad" title="Not a valid ticket" text="This code isn't a Brittix ticket for this event." key={`u${Date.now()}`} />;
  }
}

function Card({ tone, title, text, sub }: { tone: "ok" | "warn" | "bad"; title: string; text: string; sub?: string }) {
  return (
    <div role="status" className={clsx("bx-pop rounded-[20px] p-5",
      tone === "ok" && "bg-[#1f9d55] text-white", tone === "warn" && "bg-[#f5b400] text-[#1a1200]", tone === "bad" && "bg-[#d93025] text-white")}>
      <p className="flex items-center gap-2 text-[20px] font-semibold tracking-[-0.02em]">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white/25 text-[15px]">{tone === "ok" ? "✓" : tone === "warn" ? "!" : "✕"}</span>
        {title}
      </p>
      {text && <p className="mt-2 text-[15px] font-medium">{text}</p>}
      {sub && <p className="mt-1 text-[13px] opacity-80">{sub}</p>}
    </div>
  );
}

function IScan({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2M7 12h10" />
    </svg>
  );
}

/** A short beep and buzz: high for "in", low for a problem */
let actx: AudioContext | null = null;
function feedback(kind: "ok" | "bad") {
  try { navigator.vibrate?.(kind === "ok" ? 60 : [80, 60, 80]); } catch {}
  try {
    actx ??= new AudioContext();
    const t = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.frequency.value = kind === "ok" ? 1320 : 220;
    o.type = kind === "ok" ? "sine" : "square";
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "ok" ? 0.16 : 0.35));
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + 0.4);
  } catch {}
}
