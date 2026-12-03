/**
 * Opening screen, shown once per visit. Deep violet backdrop with a glow sweeping down from the top;
 * the logo draws itself as thin white line-art, then fills with its colours; "Brittix" is wiped in as an
 * outline and filled, the star lands on the i; then the screen fades into the app.
 * Pure CSS/SVG so it runs before the app has loaded. Hidden under reduced motion.
 */
import { B_PATH, LogoMark, TICKET_PATH } from "./nav";

// Runs before paint: later page loads in the same tab skip the splash. Once it has played it is
// removed from the layout, so it never adds scroll height.
const ONCE = `try{var d=document.documentElement;if(sessionStorage.getItem("bx.splash"))d.dataset.nosplash="1";else{sessionStorage.setItem("bx.splash","1");setTimeout(function(){d.dataset.nosplash="1"},2800)}}catch(e){}`;

const LETTERS = ["B", "r", "i", "t", "t", "ı", "x"];
const STAR = "M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z";

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="bx-splash" aria-hidden>
        <div className="bx-splash-wash" />
        <div className="relative z-10 flex flex-col items-center text-white">
          {/* the mark: line-art first, then the colours fill in */}
          <div className="relative">
            <span className="bx-mark-fill block">
              <LogoMark size={132} animate={false} gapColor="#35199a" />
            </span>
            <svg viewBox="0 -2 108 104" className="bx-mark-line absolute inset-0 h-full w-full overflow-visible" fill="none" stroke="#fff" strokeLinejoin="round">
              <path d={B_PATH} pathLength={1} strokeWidth="1.1" className="bx-draw" style={{ "--delay": "0.3s", "--d": "0.8s" } as React.CSSProperties} />
              <path d={TICKET_PATH} pathLength={1} strokeWidth="1.1" className="bx-draw" style={{ "--delay": "0.5s", "--d": "0.7s" } as React.CSSProperties} />
            </svg>
          </div>
          {/* wordmark: outlined and wiped in left to right, then filled */}
          <p className="bx-wm mt-6 flex px-1 pt-[0.4em] text-[46px] font-bold leading-none tracking-[-0.04em]">
            {LETTERS.map((ch, i) => (
              <span key={i} className="bx-wm-l relative">
                {ch}
                {ch === "ı" && (
                  <svg viewBox="0 0 12 12" className="bx-wm-star absolute left-1/2 top-[-0.32em] h-[0.42em] w-[0.42em] -translate-x-1/2 overflow-visible">
                    <path d={STAR} fill="#ffb36b" />
                  </svg>
                )}
              </span>
            ))}
          </p>
        </div>
      </div>
    </>
  );
}
