"use client";

/**
 * "Get the Brittix app — soon!": a bold Brittix-blue poster at the end of the home page, just above
 * the footer. Big headline with a tilted dark "soon!" tag, Google Play and App Store pills that say
 * "Coming soon" when tapped, a "Scan to open" QR code with a hand-drawn arrow, and a tilted phone
 * whose home screen shows the Brittix app icon (the same picture as the site's favicon).
 */
import { useEffect, useState } from "react";
import { Wordmark } from "./nav";

const BLUE = "#2c47c1";

export function GetApp() {
  return (
    <section aria-labelledby="get-app" className="mt-20 md:mt-28">
      <div className="relative isolate overflow-hidden rounded-[32px] px-5 pt-12 text-white md:px-12 md:pt-16" style={{ background: BLUE }}>

        <div className="relative z-10 text-center">
          <Wordmark className="mx-auto h-7 w-auto text-white md:h-9" />
          <p className="mt-5 text-[14px] text-white/85 md:text-[17px]">Coming to iPhone and Android</p>
          <h2 id="get-app" className="mx-auto mt-3 max-w-[900px] text-[38px] font-bold leading-[1.04] tracking-[-0.04em] sm:text-[52px] md:text-[72px] lg:text-[92px]">
            Get the Brittix app
          </h2>
          <span className="mt-3 inline-block -rotate-[4deg] rounded-[18px] bg-[#0b1230] px-5 pb-2.5 pt-1 text-[34px] font-extrabold leading-none tracking-[-0.03em] shadow-[0_16px_30px_-12px_rgb(0_0_0/.5)] sm:text-[44px] md:rounded-[22px] md:px-8 md:pb-3.5 md:pt-2 md:text-[62px] lg:rounded-[26px] lg:px-9 lg:text-[80px]">
            soon!
          </span>

          <div className="mx-auto mt-8 flex max-w-[250px] flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center md:mt-10 md:gap-5">
            <StoreBadge store="google" />
            <StoreBadge store="apple" />
          </div>
        </div>

        {/* lower half: QR on the left, phone on the right */}
        <div className="relative z-10 mt-4 h-[250px] sm:h-[330px] md:mt-8 md:h-[420px] lg:mt-14 lg:h-[540px]">
          <div className="absolute bottom-12 left-8 z-10 hidden lg:block">
            <p className="relative pl-6 text-[15px] font-semibold md:text-[22px]">Scan to open Brittix</p>
            <svg aria-hidden width="92" height="58" viewBox="0 0 92 58" fill="none" className="ml-3 mt-0.5 h-[44px] w-auto md:h-[58px]">
              <path d="M8 2c-4 10-2 22 10 26 12 4 32 6 44-2 10-7-4-18-16-10-10 7-20 18-32 30" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M10 39l3 9 8-4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <SiteQR />
            <p className="mt-4 text-[13px] font-medium text-white/85 md:mt-6 md:text-[16px]">brittix.com</p>
          </div>
        </div>
        <Phone />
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
      className="flex h-[56px] items-center justify-center gap-3 rounded-full border-2 border-white/90 bg-black px-6 text-left transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.98] sm:justify-start sm:pr-8 lg:h-[76px] lg:gap-4 lg:pl-8 lg:pr-11">
      {store === "apple" ? <AppleMark /> : <PlayMark />}
      <span className="leading-none">
        <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-white lg:text-[12.5px]" aria-live="polite">{asked ? "Opening soon" : "Coming soon to"}</span>
        <span className="mt-1 block text-[20px] font-medium tracking-[-0.01em] text-white lg:text-[28px]">{name}</span>
      </span>
    </button>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 384 470" aria-hidden className="h-[26px] w-auto shrink-0 lg:h-[36px]">
      <path fill="#fff" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

/** Play triangle drawn as a white outline, like the poster */
function PlayMark() {
  return (
    <svg viewBox="0 0 40 44" aria-hidden className="h-[26px] w-auto shrink-0 lg:h-[36px]" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M4 3.5v37a1 1 0 0 0 1.5.9l32-18.5a1 1 0 0 0 0-1.8l-32-18.5A1 1 0 0 0 4 3.5z" />
      <path d="M4.5 3.5L26 25M4.5 40.5L26 19" />
    </svg>
  );
}

/** A real QR code for brittix.com on a white card */
function SiteQR() {
  const [cells, setCells] = useState<{ n: number; on: (r: number, c: number) => boolean } | null>(null);
  useEffect(() => {
    let live = true;
    import("qrcode").then(({ default: QRCode }) => {
      const q = QRCode.create("https://brittix.com", { errorCorrectionLevel: "M" });
      if (live) setCells({ n: q.modules.size, on: (r, c) => q.modules.get(r, c) === 1 });
    });
    return () => { live = false; };
  }, []);
  const rects: React.ReactNode[] = [];
  if (cells) for (let r = 0; r < cells.n; r++) for (let c = 0; c < cells.n; c++) if (cells.on(r, c)) rects.push(<rect key={`${r}-${c}`} x={c} y={r} width="1.02" height="1.02" />);
  return (
    <div className="mt-1 w-[128px] rounded-[12px] bg-white p-2.5 shadow-[0_14px_30px_-10px_rgb(0_0_0/.45)] md:w-[176px] md:rounded-[14px] md:p-3">
      <svg viewBox={`0 0 ${cells?.n ?? 29} ${cells?.n ?? 29}`} className="block aspect-square h-auto w-full" fill="#111" shapeRendering="crispEdges" role="img" aria-label="QR code for brittix.com">{rects}</svg>
    </div>
  );
}

/**
 * A real phone photo (made with Gemini, on the same Brittix blue) sitting in the card's corner.
 * Its screen is empty in the photo; the home screen below is laid onto the glass in perspective
 * (matrix3d maps a flat 1000 × 2418 screen onto the photo's screen corners), so the Brittix app
 * and the other apps look like they're really on the phone.
 */
const SCREEN = "matrix3d(0.46361503,-0.24532482,0,0.00001693,0.29593519,0.29578219,0,-0.00005688,0,0,1,0,234,406,0,1)";

function Phone() {
  return (
    <div aria-hidden className="pointer-events-none absolute bottom-0 right-0 h-[863px] w-[1151px] origin-bottom-right scale-[0.37] sm:scale-[0.5] md:scale-[0.64] lg:scale-[0.82]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brittix-phone.webp" alt="" width={1151} height={863} className="absolute inset-0 h-full w-full" />
      <div className="absolute left-0 top-0 h-[2418px] w-[1000px] origin-top-left" style={{ transform: SCREEN }}>
        <div className="absolute inset-[26px] overflow-hidden rounded-[118px]">
          {/* status bar either side of the Dynamic Island */}
          <p className="absolute left-[96px] top-[52px] text-[50px] font-semibold tracking-[-0.01em] text-white">9:41</p>
          <div className="absolute right-[92px] top-[62px] flex items-end gap-[8px]">
            {[14, 20, 27, 34].map((h) => <span key={h} className="w-[9px] rounded-[2px] bg-white" style={{ height: h }} />)}
            <span className="ml-3 h-[32px] w-[62px] rounded-[10px] border-[3px] border-white/60 p-[3px]"><span className="block h-full w-[80%] rounded-[5px] bg-white" /></span>
          </div>
          {/* home screen */}
          <div className="absolute left-[64px] right-[64px] top-[210px] grid grid-cols-4 gap-x-[52px] gap-y-[62px]">
            {APPS.map((a) => (
              <div key={a.name} className="flex flex-col items-center">
                <div className="h-[172px] w-[172px] overflow-hidden rounded-[42px] shadow-[0_10px_24px_rgb(0_0_0/.5)]">{a.icon}</div>
                <span className="mt-4 text-[32px] font-medium text-white">{a.name}</span>
              </div>
            ))}
          </div>
          {/* the glass catches the light over the icons too */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(118deg,rgb(255 255 255/.07) 0%,rgb(255 255 255/.02) 34%,transparent 35%)" }} />
        </div>
      </div>
    </div>
  );
}

const fill = (bg: string, child?: React.ReactNode) => <div className="grid h-full w-full place-items-center" style={{ background: bg }}>{child}</div>;
const glyph = (d: string, color = "#fff") => <svg viewBox="0 0 24 24" className="w-[54%]"><path fill={color} d={d} /></svg>;

const APPS: { name: string; icon: React.ReactNode }[] = [
  // eslint-disable-next-line @next/next/no-img-element
  { name: "Brittix", icon: <img src="/brittix-app-icon.png" alt="" className="h-full w-full object-cover" /> },
  { name: "Camera", icon: fill("linear-gradient(#f2f2f4,#a9a9b0)", <svg viewBox="0 0 48 40" className="w-[58%]"><rect x="2" y="8" width="44" height="30" rx="6" fill="#26272b" /><path d="M15 8l4-6h10l4 6z" fill="#26272b" /><circle cx="24" cy="23" r="10" fill="#e8e8ea" /><circle cx="24" cy="23" r="7" fill="#26272b" /><circle cx="38" cy="14" r="2" fill="#f5c04a" /></svg>) },
  { name: "Calendar", icon: <div className="flex h-full w-full flex-col items-center justify-center bg-white leading-none text-black"><span className="text-[28px] font-semibold uppercase text-[#ff3b30]">Wed</span><span className="text-[96px] font-light tracking-[-0.04em]">16</span></div> },
  { name: "Maps", icon: <div className="relative h-full w-full bg-[#e8f1e4]"><span className="absolute -left-4 top-[40%] h-[14%] w-[130%] -rotate-[28deg] bg-[#f7d36b]" /><span className="absolute -top-4 left-[30%] h-[130%] w-[12%] rotate-[18deg] bg-white" /><span className="absolute left-[50%] top-[26%] h-[32%] w-[32%] rounded-full rounded-bl-none bg-[#ff3b30] ring-[6px] ring-white" /></div> },
  { name: "Photos", icon: fill("#fff", <svg viewBox="0 0 40 40" className="w-[74%]">{["#ff9500", "#ffcc00", "#34c759", "#30b0c7", "#007aff", "#af52de", "#ff2d55", "#ff3b30"].map((c, k) => <ellipse key={c} cx="20" cy="11" rx="5.5" ry="9" fill={c} opacity=".85" transform={`rotate(${k * 45} 20 20)`} />)}</svg>) },
  { name: "Messages", icon: fill("linear-gradient(#67f07f,#1fc33f)", glyph("M12 3C6.5 3 2 6.6 2 11c0 2.5 1.4 4.7 3.6 6.2-.2 1.4-.9 2.7-2 3.6 2 0 3.8-.7 5.1-1.8 1 .3 2.1.4 3.3.4 5.5 0 10-3.6 10-8.4S17.5 3 12 3z")) },
  { name: "Music", icon: fill("linear-gradient(#fd5c7c,#f6243f)", glyph("M19 3v12.5a3.5 3.5 0 1 1-2-3.16V7.3l-8 1.6v8.6a3.5 3.5 0 1 1-2-3.16V5.7z")) },
  { name: "Wallet", icon: <div className="relative h-full w-full bg-black"><span className="absolute left-[14%] top-[16%] h-[22%] w-[72%] rounded-[10px] bg-[#2c47c1]" /><span className="absolute left-[14%] top-[30%] h-[22%] w-[72%] rounded-[10px] bg-[#ff5a24]" /><span className="absolute left-[14%] top-[44%] h-[22%] w-[72%] rounded-[10px] bg-[#f7c948]" /><span className="absolute bottom-[12%] left-[10%] h-[34%] w-[80%] rounded-[14px] bg-[#2b2b2e]" /></div> },
  { name: "Clock", icon: fill("#000", <svg viewBox="0 0 40 40" className="w-[86%]"><circle cx="20" cy="20" r="18" fill="#fff" /><path d="M20 8v12l7 5" stroke="#000" strokeWidth="2.4" fill="none" strokeLinecap="round" /><path d="M20 20l-9 4" stroke="#ff9500" strokeWidth="1.4" /><circle cx="20" cy="20" r="1.6" fill="#ff9500" /></svg>) },
  { name: "Weather", icon: fill("linear-gradient(#4aa8ff,#1366d6)", <svg viewBox="0 0 40 40" className="w-[70%]"><circle cx="16" cy="15" r="7" fill="#ffd60a" /><path d="M12 31a6 6 0 0 1 .7-12 8 8 0 0 1 15.3 2.5A5 5 0 0 1 28 31z" fill="#fff" /></svg>) },
  { name: "Mail", icon: fill("linear-gradient(#5ac8fa,#147efb)", <svg viewBox="0 0 40 30" className="w-[62%]"><rect x="1" y="1" width="38" height="28" rx="4" fill="#fff" /><path d="M2 3l18 13L38 3" stroke="#1f7cf5" strokeWidth="2.4" fill="none" /></svg>) },
  { name: "Settings", icon: fill("linear-gradient(#b8b8bd,#7d7d84)", <svg viewBox="0 0 40 40" className="w-[78%]"><g fill="#3a3a3f">{Array.from({ length: 12 }).map((_, k) => <rect key={k} x="18" y="2" width="4" height="8" rx="1" transform={`rotate(${k * 30} 20 20)`} />)}</g><circle cx="20" cy="20" r="12" fill="#3a3a3f" /><circle cx="20" cy="20" r="7" fill="#b8b8bd" /></svg>) },
  { name: "Notes", icon: <div className="h-full w-full bg-white"><div className="h-[26%] bg-[#ffd60a]" /><div className="mx-[14%] mt-[14%] space-y-[10%]">{[0, 1, 2].map((k) => <div key={k} className="h-[5px] bg-[#d8d8dc]" />)}</div></div> },
  { name: "Phone", icon: fill("linear-gradient(#67f07f,#1fc33f)", glyph("M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z")) },
  { name: "Safari", icon: fill("#fff", <svg viewBox="0 0 40 40" className="w-[84%]"><circle cx="20" cy="20" r="18" fill="#1a8cff" /><path d="M27 13l-9 5-5 9 9-5z" fill="#fff" /><path d="M27 13l-9 5 4 4z" fill="#ff3b30" /></svg>) },
  { name: "Tickets", icon: fill("linear-gradient(#ff8a4c,#ff5a24)", <svg viewBox="0 0 40 30" className="w-[66%]"><path d="M2 6a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v5a4 4 0 0 0 0 8v5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-5a4 4 0 0 0 0-8z" fill="#fff" /><path d="M26 5v20" stroke="#ff5a24" strokeWidth="1.6" strokeDasharray="2 2" /></svg>) },
];
