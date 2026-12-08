/**
 * Opening screen, shown once per visit. Deep violet backdrop with a glow sweeping down from the top;
 * the Brittix wordmark draws itself letter by letter as thin white line-art, then fills solid white;
 * then the screen fades into the app.
 * Pure CSS/SVG so it runs before the app has loaded. Hidden under reduced motion.
 */
import { WORDMARK_LETTERS, WORDMARK_VIEWBOX } from "./wordmark-paths";

// Runs before paint: later page loads in the same tab skip the splash. Once it has played it is
// removed from the layout, so it never adds scroll height.
const ONCE = `try{var d=document.documentElement;if(sessionStorage.getItem("bx.splash"))d.dataset.nosplash="1";else{sessionStorage.setItem("bx.splash","1");setTimeout(function(){d.dataset.nosplash="1"},2800)}}catch(e){}`;

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="bx-splash" aria-hidden>
        <div className="bx-splash-wash" />
        <div className="relative z-10 w-[min(78vw,360px)] text-white">
          {/* solid letters fade in once the outlines are drawn */}
          <svg viewBox={WORDMARK_VIEWBOX} className="bx-mark-fill block h-auto w-full" fill="#fff">
            {WORDMARK_LETTERS.map((l) => (
              <path key={l.id} d={l.d} fillRule="evenodd" />
            ))}
          </svg>
          {/* line-art: each letter's outline draws itself, left to right */}
          <svg viewBox={WORDMARK_VIEWBOX} className="bx-mark-line absolute inset-0 h-full w-full overflow-visible" fill="none" stroke="#fff" strokeLinejoin="round">
            {WORDMARK_LETTERS.map((l, i) => (
              <path
                key={l.id}
                d={l.d}
                pathLength={1}
                strokeWidth="3"
                className="bx-draw"
                style={{ "--delay": `${0.3 + i * 0.08}s`, "--d": "0.75s" } as React.CSSProperties}
              />
            ))}
          </svg>
        </div>
      </div>
    </>
  );
}
