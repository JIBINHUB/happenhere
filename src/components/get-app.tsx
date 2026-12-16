"use client";

/**
 * "Brittix in your pocket": the apps are coming soon. A phone (drawn in CSS, no pictures) shows a pass
 * with a QR code, with small notes floating around it, beside App Store and Google Play badges that
 * say "Coming soon" when tapped. Sits at the end of the home page, just above the footer.
 */
import { useState } from "react";
import clsx from "clsx";
import { Wordmark } from "./nav";

export function GetApp() {
  return (
    <section aria-labelledby="get-app" className="relative mt-20 md:mt-28">
      <div className="relative isolate overflow-hidden rounded-[32px] border border-white/10 bg-[#0d0a1f]/70 px-6 py-10 backdrop-blur-sm md:px-14 md:py-14">
        {/* soft brand light behind */}
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-32 -z-10 h-[420px] w-[420px] rounded-full bg-flame/35 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 h-[360px] w-[360px] rounded-full bg-[#5b3cff]/30 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[0.06] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="grid items-center gap-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div>
            <p className="leading-none">
              <span className="block text-[11px] font-medium uppercase tracking-[0.5em] text-white/55">Coming</span>
              <span className="mt-1 block text-[44px] font-light tracking-[-0.04em] text-white md:text-[56px]">soon<span className="text-[#ff5ac0]">.</span></span>
            </p>
            <h2 id="get-app" className="font-display mt-6 text-[32px] leading-[1.02] md:text-[46px]">
              Brittix, in your <span className="text-flame">pocket.</span>
            </h2>
            <p className="mt-4 max-w-[440px] text-[15.5px] leading-relaxed text-fg-2">
              Your tickets offline at the door, party invites in one tap, and a heads-up when the events you love go on sale. The Brittix app is on its way to iPhone and Android.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <StoreBadge store="apple" />
              <StoreBadge store="google" />
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-fg-3">
              {["Tickets that work offline", "Scan in at the door", "Free for everyone"].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-flame" />{t}</li>
              ))}
            </ul>
          </div>

          <Phone />
        </div>
      </div>
    </section>
  );
}

function StoreBadge({ store }: { store: "apple" | "google" }) {
  const [asked, setAsked] = useState(false);
  const name = store === "apple" ? "App Store" : "Google Play";
  return (
    <button type="button" onClick={() => { setAsked(true); setTimeout(() => setAsked(false), 2400); }}
      aria-label={`${name}: coming soon`}
      className="group relative flex h-[58px] items-center gap-3 rounded-[16px] border border-white/20 bg-black pl-4 pr-5 text-left transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-white/40 active:scale-[0.98]">
      {store === "apple" ? <AppleMark /> : <PlayMark />}
      <span className="leading-none">
        <span className="block text-[10.5px] text-white/65" aria-live="polite">{asked ? "Opening soon" : store === "apple" ? "Coming soon on the" : "Coming soon on"}</span>
        <span className="mt-1 block text-[19px] font-semibold tracking-[-0.02em] text-white">{name}</span>
      </span>
      <span className="absolute -right-2 -top-2 rounded-full bg-gradient-to-r from-[#ff5ac0] to-flame px-2 py-[3px] text-[9px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_4px_12px_rgb(255_90_36/.45)]">Soon</span>
    </button>
  );
}

function AppleMark() {
  return (
    <svg width="26" height="30" viewBox="0 0 384 470" aria-hidden className="shrink-0">
      <path fill="#fff" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

function PlayMark() {
  return (
    <svg width="26" height="28" viewBox="0 0 512 545" aria-hidden className="shrink-0">
      <path fill="#00d7fe" d="M17 12C8 21 3 36 3 55v435c0 19 5 34 14 43l2 2 244-244v-6L19 10z" />
      <path fill="#ffce00" d="M344 373l-81-81v-6l81-81 2 1 96 55c28 16 28 41 0 57l-96 55z" />
      <path fill="#ff3a44" d="M346 372l-83-83L17 535c9 10 24 11 41 1z" />
      <path fill="#00f076" d="M346 206L58 43c-17-10-32-9-41 1l246 245z" />
    </svg>
  );
}

/** A phone in CSS showing a Brittix pass, gently floating, with notes around it */
function Phone() {
  return (
    <div className="relative mx-auto h-[430px] w-[260px] md:h-[470px] md:w-[280px]" aria-hidden>
      <div className="bx-float absolute inset-0 rounded-[46px] bg-gradient-to-b from-[#3a3550] to-[#16131f] p-[10px] shadow-[0_40px_80px_-20px_rgb(0_0_0/.7),inset_0_1px_1px_rgb(255_255_255/.25)] ring-1 ring-white/10">
        <div className="relative h-full w-full overflow-hidden rounded-[37px] bg-flame">
          {/* dynamic island */}
          <div className="absolute left-1/2 top-2.5 z-10 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
          <div className="px-4 pt-11 text-white">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/75">My pass</p>
            <p className="mt-1 text-[19px] font-bold leading-[1.05] tracking-[-0.03em]">You&apos;re in.</p>
          </div>
          <div className="mx-3.5 mt-4 rounded-[18px] bg-white p-3 text-black shadow-[0_10px_24px_rgb(80_20_0/.3)]">
            <div className="flex items-center justify-between">
              <Wordmark className="h-[12px] w-auto text-black" />
              <span className="flex h-5 gap-[1.5px]">{Array.from({ length: 18 }).map((_, i) => <span key={i} className="bg-black" style={{ width: [1, 2, 1, 3][i % 4] }} />)}</span>
            </div>
            <div className="mt-2.5 h-[84px] rounded-[12px] bg-gradient-to-br from-[#2a1a5e] via-[#7b2d8b] to-flame p-2.5">
              <span className="rounded-full bg-black/30 px-2 py-0.5 text-[7.5px] font-semibold uppercase tracking-[0.14em] text-white ring-1 ring-white/25">VIP</span>
              <p className="mt-8 text-[11px] font-semibold text-white">Your next night out</p>
            </div>
            <div className="mt-2.5 grid grid-cols-3 text-[7.5px] text-black/45">
              <span>Date<b className="block text-[9.5px] font-semibold text-black">Sat 19</b></span>
              <span className="text-center">Starts<b className="block text-[9.5px] font-semibold text-black">7:00 PM</b></span>
              <span className="text-right">Seat<b className="block text-[9.5px] font-semibold text-black">M14</b></span>
            </div>
            <div className="my-2.5 border-t border-dashed border-black/15" />
            <div className="flex items-center gap-2.5">
              <MiniQR />
              <p className="text-[10px] font-semibold leading-tight">Scan at<br />the door</p>
            </div>
          </div>
        </div>
      </div>
      {/* floating notes */}
      <Note className="bx-float-2 -left-5 top-20 md:-left-20">🎟️ Works offline</Note>
      <Note className="bx-float-3 -right-5 top-48 md:-right-16">🔔 On sale now</Note>
      <Note className="bx-float-2 -left-4 bottom-16 md:-left-14">🎉 Party invite</Note>
    </div>
  );
}

function Note({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={clsx("absolute whitespace-nowrap rounded-full bg-white/95 px-3.5 py-2 text-[12px] font-semibold text-[#111] shadow-[0_12px_30px_-8px_rgb(0_0_0/.55)]", className)}>{children}</span>;
}

/** A small decorative QR-like grid (not a real code) */
function MiniQR() {
  const cells = "1110111100101011101110100111010100111011011010011100101101".split("");
  return (
    <span className="grid h-[46px] w-[46px] shrink-0 grid-cols-7 gap-[1.5px] rounded-[6px] bg-white p-[3px] ring-1 ring-black/10">
      {Array.from({ length: 49 }).map((_, i) => {
        const r = Math.floor(i / 7), c = i % 7;
        const finder = (r < 3 && c < 3) || (r < 3 && c > 3) || (r > 3 && c < 3);
        const on = finder || cells[i] === "1";
        return <span key={i} className={clsx("rounded-[1px]", on ? "bg-black" : "bg-transparent")} />;
      })}
    </span>
  );
}
