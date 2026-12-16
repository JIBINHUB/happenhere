"use client";

/**
 * "Get the Brittix app — soon!": a bold Brittix-blue poster at the end of the home page, just above
 * the footer. Big headline with a tilted dark "soon!" tag, Google Play and App Store pills that say
 * "Coming soon" when tapped, a "Scan to open" QR code with a hand-drawn arrow, and a tilted phone
 * whose home screen shows the Brittix app icon (the same picture as the site's favicon).
 */
import { useMemo, useState } from "react";
import QRCode from "qrcode";
import { Wordmark } from "./nav";

const BLUE = "#2c47c1";

export function GetApp() {
  return (
    <section aria-labelledby="get-app" className="mt-20 md:mt-28">
      <div className="relative isolate overflow-hidden rounded-[32px] px-5 pt-12 text-white md:px-12 md:pt-16" style={{ background: BLUE }}>
        {/* soft light sweep behind the lower half, like a horizon */}
        <div aria-hidden className="pointer-events-none absolute -left-[20%] top-[52%] -z-10 h-[140%] w-[140%] rounded-[50%] bg-white/[0.07]" />
        <div aria-hidden className="pointer-events-none absolute -left-[10%] top-[60%] -z-10 h-[140%] w-[120%] rounded-[50%] bg-white/[0.06]" />

        <div className="relative z-10 text-center">
          <Wordmark className="mx-auto h-7 w-auto text-white md:h-9" />
          <p className="mt-5 text-[14px] text-white/85 md:text-[17px]">Coming to iPhone and Android</p>
          <h2 id="get-app" className="mx-auto mt-3 max-w-[900px] text-[44px] font-bold leading-[1.02] tracking-[-0.04em] md:text-[92px]">
            Get the Brittix app
          </h2>
          <span className="mt-3 inline-block -rotate-[4deg] rounded-[18px] bg-[#0b1230] px-6 pb-3 pt-1.5 text-[42px] font-extrabold leading-none tracking-[-0.03em] shadow-[0_16px_30px_-12px_rgb(0_0_0/.5)] md:rounded-[26px] md:px-9 md:pb-4 md:pt-2.5 md:text-[80px]">
            soon!
          </span>

          <div className="mt-9 flex flex-wrap justify-center gap-3 md:mt-12 md:gap-5">
            <StoreBadge store="google" />
            <StoreBadge store="apple" />
          </div>
        </div>

        {/* lower half: QR on the left, phone on the right */}
        <div className="relative mt-10 h-[330px] md:mt-14 md:h-[430px]">
          <div className="absolute bottom-8 left-1 z-10 md:bottom-12 md:left-8">
            <p className="relative pl-6 text-[15px] font-semibold md:text-[22px]">Scan to open Brittix</p>
            <svg aria-hidden width="92" height="58" viewBox="0 0 92 58" fill="none" className="ml-3 mt-0.5 h-[44px] w-auto md:h-[58px]">
              <path d="M8 2c-4 10-2 22 10 26 12 4 32 6 44-2 10-7-4-18-16-10-10 7-20 18-32 30" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M10 39l3 9 8-4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <SiteQR />
            <p className="mt-4 text-[13px] font-medium text-white/85 md:mt-6 md:text-[16px]">brittix.com</p>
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
      className="flex h-[60px] items-center gap-3 rounded-full border-2 border-white/90 bg-black pl-6 pr-8 text-left transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.98] md:h-[76px] md:gap-4 md:pl-8 md:pr-11">
      {store === "apple" ? <AppleMark /> : <PlayMark />}
      <span className="leading-none">
        <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-white md:text-[12.5px]" aria-live="polite">{asked ? "Opening soon" : "Coming soon to"}</span>
        <span className="mt-1 block text-[21px] font-medium tracking-[-0.01em] text-white md:text-[28px]">{name}</span>
      </span>
    </button>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 384 470" aria-hidden className="h-[28px] w-auto shrink-0 md:h-[36px]">
      <path fill="#fff" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

/** Play triangle drawn as a white outline, like the poster */
function PlayMark() {
  return (
    <svg viewBox="0 0 40 44" aria-hidden className="h-[28px] w-auto shrink-0 md:h-[36px]" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M4 3.5v37a1 1 0 0 0 1.5.9l32-18.5a1 1 0 0 0 0-1.8l-32-18.5A1 1 0 0 0 4 3.5z" />
      <path d="M4.5 3.5L26 25M4.5 40.5L26 19" />
    </svg>
  );
}

/** A real QR code for brittix.com on a white card */
function SiteQR() {
  const cells = useMemo(() => {
    const q = QRCode.create("https://brittix.com", { errorCorrectionLevel: "M" });
    return { n: q.modules.size, on: (r: number, c: number) => q.modules.get(r, c) === 1 };
  }, []);
  const rects: React.ReactNode[] = [];
  for (let r = 0; r < cells.n; r++) for (let c = 0; c < cells.n; c++) if (cells.on(r, c)) rects.push(<rect key={`${r}-${c}`} x={c} y={r} width="1.02" height="1.02" />);
  return (
    <div className="mt-1 w-[128px] rounded-[12px] bg-white p-2.5 shadow-[0_14px_30px_-10px_rgb(0_0_0/.45)] md:w-[176px] md:rounded-[14px] md:p-3">
      <svg viewBox={`0 0 ${cells.n} ${cells.n}`} className="block h-auto w-full" fill="#111" shapeRendering="crispEdges" role="img" aria-label="QR code for brittix.com">{rects}</svg>
    </div>
  );
}

/**
 * The top corner of a tilted phone, drawn to look real: brushed titanium frame with highlights,
 * side buttons and antenna lines, a black glass bezel, Dynamic Island, a status bar, a soft
 * wallpaper and a glare across the glass. Its home screen shows the Brittix app icon.
 */
function Phone() {
  return (
    <div aria-hidden className="pointer-events-none absolute left-[47%] top-[40px] h-[560px] w-[520px] origin-top-left max-md:scale-[0.6] md:left-[36%] md:top-[95px] md:h-[700px] md:w-[780px]">
      <div className="absolute inset-0 origin-top-left -rotate-[12deg]">
        {/* shadow on the poster */}
        <div className="absolute inset-0 translate-x-6 translate-y-10 rounded-[110px] bg-black/45 blur-[40px]" />
        {/* side buttons (action + volume) */}
        <span className="absolute -left-[7px] top-[150px] h-[52px] w-[10px] rounded-l-[4px] bg-gradient-to-r from-[#5d616b] via-[#d4d7dd] to-[#8b8f98] md:top-[190px] md:h-[64px]" />
        <span className="absolute -left-[7px] top-[240px] h-[92px] w-[10px] rounded-l-[4px] bg-gradient-to-r from-[#5d616b] via-[#d4d7dd] to-[#8b8f98] md:top-[290px] md:h-[112px]" />
        <span className="absolute -left-[7px] top-[350px] h-[92px] w-[10px] rounded-l-[4px] bg-gradient-to-r from-[#5d616b] via-[#d4d7dd] to-[#8b8f98] md:top-[420px] md:h-[112px]" />
        {/* titanium frame */}
        <div className="absolute inset-0 rounded-[96px] p-[9px] md:rounded-[118px] md:p-[11px]"
          style={{
            background: "linear-gradient(135deg,#fbfbfd 0%,#c9ccd3 9%,#7c808a 22%,#e6e8ec 34%,#9a9ea8 52%,#cfd2d8 70%,#6e727c 88%,#b9bcc4 100%)",
            boxShadow: "inset 0 2px 2px rgb(255 255 255/.9), inset 0 -2px 3px rgb(0 0 0/.35), inset 2px 0 2px rgb(255 255 255/.5), 0 1px 0 rgb(255 255 255/.25)",
          }}>
          {/* antenna lines in the frame */}
          <span className="absolute left-[150px] top-0 h-[11px] w-[6px] bg-[#4a4d55]/70 md:left-[210px]" />
          <span className="absolute left-0 top-[120px] h-[6px] w-[11px] bg-[#4a4d55]/70 md:top-[150px]" />
          {/* inner polished lip */}
          <div className="h-full w-full rounded-[88px] bg-gradient-to-br from-[#2b2c31] to-[#050506] p-[2px] md:rounded-[108px]">
            {/* black glass bezel */}
            <div className="h-full w-full rounded-[86px] bg-[#050507] p-[13px] md:rounded-[106px] md:p-[17px]">
              {/* screen */}
              <div className="relative h-full w-full overflow-hidden rounded-[74px] md:rounded-[90px]"
                style={{ background: "radial-gradient(120% 90% at 15% 10%,#1c2a7a 0%,transparent 55%),radial-gradient(90% 70% at 85% 35%,#6b2a8f 0%,transparent 60%),radial-gradient(80% 60% at 40% 95%,#ff5a24 0%,transparent 60%),#0b0d1f" }}>
                {/* Dynamic Island */}
                <span className="absolute left-1/2 top-[22px] h-[36px] w-[124px] -translate-x-1/2 rounded-full bg-black md:top-[28px] md:h-[46px] md:w-[160px]">
                  <span className="absolute right-[14px] top-1/2 h-[14px] w-[14px] -translate-y-1/2 rounded-full bg-[#0d1530] ring-2 ring-[#111] md:h-[18px] md:w-[18px]" />
                </span>
                {/* status bar */}
                <p className="absolute left-[64px] top-[28px] text-[22px] font-semibold tracking-[-0.01em] text-white md:left-[86px] md:top-[34px] md:text-[28px]">9:41</p>
                <div className="absolute right-[60px] top-[32px] flex items-end gap-[6px] md:right-[80px] md:top-[40px]">
                  {[8, 12, 16, 20].map((h) => <span key={h} className="w-[5px] rounded-[1px] bg-white" style={{ height: h }} />)}
                  <span className="ml-2 h-[18px] w-[36px] rounded-[6px] border-2 border-white/60 p-[2px]"><span className="block h-full w-[78%] rounded-[3px] bg-white" /></span>
                </div>
                {/* app grid */}
                <div className="absolute left-[60px] top-[120px] grid grid-cols-4 gap-x-[34px] gap-y-[30px] md:left-[86px] md:top-[150px] md:gap-x-[46px] md:gap-y-[40px]">
                  <AppIcon label="Brittix">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/brittix-app-icon.png" alt="" className="h-full w-full object-cover" />
                  </AppIcon>
                  <AppIcon label="Camera">
                    <div className="grid h-full w-full place-items-center bg-gradient-to-b from-[#f2f2f4] to-[#a9a9b0]">
                      <svg viewBox="0 0 48 40" className="w-[58%]"><rect x="2" y="8" width="44" height="30" rx="6" fill="#26272b" /><path d="M15 8l4-6h10l4 6z" fill="#26272b" /><circle cx="24" cy="23" r="10" fill="#e8e8ea" /><circle cx="24" cy="23" r="7" fill="#26272b" /><circle cx="21" cy="20" r="2" fill="#5a6070" /><circle cx="38" cy="14" r="2" fill="#f5c04a" /></svg>
                    </div>
                  </AppIcon>
                  <AppIcon label="Calendar">
                    <div className="flex h-full w-full flex-col items-center justify-center bg-white leading-none text-black">
                      <span className="text-[13px] font-semibold uppercase text-[#ff3b30] md:text-[17px]">Wed</span>
                      <span className="text-[44px] font-light tracking-[-0.04em] md:text-[58px]">16</span>
                    </div>
                  </AppIcon>
                  <AppIcon label="Maps">
                    <div className="relative h-full w-full bg-[#e8f1e4]">
                      <span className="absolute -left-2 top-[40%] h-[14%] w-[130%] -rotate-[28deg] bg-[#f7d36b]" />
                      <span className="absolute left-[30%] -top-2 h-[130%] w-[12%] rotate-[18deg] bg-white" />
                      <span className="absolute left-[52%] top-[30%] h-[30%] w-[30%] rounded-full rounded-bl-none bg-[#ff3b30] ring-[3px] ring-white" />
                    </div>
                  </AppIcon>
                  <AppIcon label="Music">
                    <div className="grid h-full w-full place-items-center bg-gradient-to-b from-[#fd5c7c] to-[#f6243f]">
                      <svg viewBox="0 0 24 24" className="w-[50%]"><path fill="#fff" d="M19 3v12.5a3.5 3.5 0 1 1-2-3.16V7.3l-8 1.6v8.6a3.5 3.5 0 1 1-2-3.16V5.7z" /></svg>
                    </div>
                  </AppIcon>
                  <AppIcon label="Wallet">
                    <div className="relative h-full w-full bg-black">
                      <span className="absolute left-[14%] top-[18%] h-[22%] w-[72%] rounded-[6px] bg-[#2c47c1]" />
                      <span className="absolute left-[14%] top-[32%] h-[22%] w-[72%] rounded-[6px] bg-[#ff5a24]" />
                      <span className="absolute left-[14%] top-[46%] h-[22%] w-[72%] rounded-[6px] bg-[#f7c948]" />
                      <span className="absolute bottom-[12%] left-[10%] h-[34%] w-[80%] rounded-[8px] bg-[#2b2b2e]" />
                    </div>
                  </AppIcon>
                </div>
                {/* glare across the glass */}
                <div className="absolute inset-0" style={{ background: "linear-gradient(115deg,rgb(255 255 255/.16) 0%,rgb(255 255 255/.05) 28%,transparent 29%,transparent 100%)" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppIcon({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <div className="h-[84px] w-[84px] overflow-hidden rounded-[22px] shadow-[0_6px_16px_rgb(0_0_0/.45)] ring-1 ring-white/10 md:h-[112px] md:w-[112px] md:rounded-[28px]">{children}</div>
      <span className="mt-2 text-[15px] font-medium text-white [text-shadow:0_1px_3px_rgb(0_0_0/.5)] md:mt-2.5 md:text-[19px]">{label}</span>
    </div>
  );
}
