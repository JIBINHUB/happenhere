/**
 * Opening screen, shown once per visit: the B springs in, the ticket slides into it, sparkles
 * burst, "Brittix" rises letter by letter, then the logo zooms forward as the page appears.
 * Pure CSS, so it runs before the app has loaded. Hidden under reduced motion.
 */
import { LogoMark } from "./nav";

// Runs before paint: later page loads in the same tab skip the splash
const ONCE = `try{if(sessionStorage.getItem("bx.splash"))document.documentElement.dataset.nosplash="1";else sessionStorage.setItem("bx.splash","1")}catch(e){}`;

const SPARKS = [
  { x: -96, y: -54, s: 16, c: "#bda4ff" },
  { x: 92, y: -66, s: 20, c: "#ffa95e" },
  { x: 104, y: 36, s: 12, c: "#ff5fa2" },
  { x: -88, y: 52, s: 14, c: "#2f8cff" },
];

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="bx-splash" aria-hidden>
        <div className="bx-splash-logo">
          <div className="relative">
            <span className="bx-splash-mark block">
              <LogoMark size={112} animate={false} />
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
                <path d="M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z" fill={p.c} />
              </svg>
            ))}
          </div>
          <p className="mt-5 flex overflow-hidden pb-1 text-[40px] font-bold leading-none tracking-[-0.045em] text-white">
            {"Brittix".split("").map((ch, i) => (
              <span key={i} className="bx-splash-letter" style={{ animationDelay: `${0.8 + i * 0.055}s` }}>
                {ch}
              </span>
            ))}
          </p>
          <span className="mt-5 block h-[3px] w-28 overflow-hidden rounded-full bg-white/10">
            <span className="bx-splash-bar brand-line block h-full" />
          </span>
        </div>
      </div>
    </>
  );
}
