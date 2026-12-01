/**
 * Opening screen, shown once per visit: the B springs in, the ticket slides into it, sparkles
 * burst, "Brittix" rises letter by letter, then the logo zooms forward as the page appears.
 * Pure CSS, so it runs before the app has loaded. Hidden under reduced motion.
 */
import { LogoMark } from "./nav";

// Runs before paint: later page loads in the same tab skip the splash
const ONCE = `try{if(sessionStorage.getItem("bx.splash"))document.documentElement.dataset.nosplash="1";else sessionStorage.setItem("bx.splash","1")}catch(e){}`;

const SPARKS = [
  { x: -118, y: -70, s: 16, c: "#ffffff" },
  { x: 112, y: -86, s: 22, c: "#ffffff" },
  { x: 128, y: 40, s: 12, c: "#ffe2c8" },
  { x: -108, y: 66, s: 14, c: "#ffffff" },
];
const STAR = "M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z";
// "Brittix": the last i loses its dot to a star, like the logo artwork
const LETTERS = ["B", "r", "i", "t", "t", "ı", "x"];

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="bx-splash" aria-hidden>
        <div className="bx-splash-logo">
          <div className="relative">
            {/* the logo sits on a dark tile so its colours stay true on the gradient */}
            <span className="bx-splash-mark grid h-[150px] w-[150px] place-items-center rounded-[38px] bg-[var(--color-ink)] shadow-[0_24px_60px_-12px_rgb(20_0_60/.65)]">
              <LogoMark size={104} animate={false} />
            </span>
            {SPARKS.map((p, i) => (
              <svg
                key={i}
                viewBox="0 0 12 12"
                width={p.s}
                height={p.s}
                className="bx-splash-spark"
                style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, animationDelay: `${0.85 + i * 0.07}s` } as React.CSSProperties}
              >
                <path d={STAR} fill={p.c} />
              </svg>
            ))}
          </div>
          <p className="mt-7 flex overflow-hidden px-2 pb-1 pt-[0.34em] text-[46px] font-bold leading-none tracking-[-0.04em] text-white">
            {LETTERS.map((ch, i) => (
              <span key={i} className="bx-splash-letter relative" style={{ animationDelay: `${0.8 + i * 0.055}s` }}>
                {ch}
                {ch === "ı" && (
                  <svg viewBox="0 0 12 12" className="absolute left-1/2 top-[0.02em] h-[0.4em] w-[0.4em] -translate-x-1/2 drop-shadow-[0_0_6px_rgb(255_255_255/.8)]">
                    <path d={STAR} fill="#ffffff" />
                  </svg>
                )}
              </span>
            ))}
          </p>
          <span className="mt-6 block h-[3px] w-28 overflow-hidden rounded-full bg-white/25">
            <span className="bx-splash-bar block h-full bg-white" />
          </span>
        </div>
      </div>
    </>
  );
}
