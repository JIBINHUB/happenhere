/**
 * Opening screen, shown once per visit: the violet backdrop, the logo easing in, "Brittix" rising
 * under it and a thin loading line; then it fades into the app. Pure CSS so it runs before the app
 * has loaded. Hidden under reduced motion.
 */
import { LogoMark } from "./nav";

// Runs before paint: later page loads in the same tab skip the splash. Once it has played it is
// removed from the layout, so it never adds scroll height.
const ONCE = `try{var d=document.documentElement;if(sessionStorage.getItem("bx.splash"))d.dataset.nosplash="1";else{sessionStorage.setItem("bx.splash","1");setTimeout(function(){d.dataset.nosplash="1"},1900)}}catch(e){}`;

const LETTERS = ["B", "r", "i", "t", "t", "ı", "x"];
const STAR = "M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z";

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="bx-splash" aria-hidden>
        <div className="bx-splash-wash" />
        <div className="bx-splash-body relative z-10 flex flex-col items-center text-white lg:scale-125">
          <span className="bx-mark block">
            <LogoMark size={124} animate={false} gapColor="#35199a" />
          </span>
          {/* wordmark */}
          <p className="bx-wm mt-6 flex px-1 pt-[0.4em] text-[46px] font-bold leading-none tracking-[-0.04em]">
            {LETTERS.map((ch, i) => (
              <span key={i} className="relative">
                {ch}
                {ch === "ı" && (
                  <svg viewBox="0 0 12 12" className="bx-wm-star absolute left-1/2 top-[-0.32em] h-[0.42em] w-[0.42em] -translate-x-1/2 overflow-visible">
                    <path d={STAR} fill="#ffb36b" />
                  </svg>
                )}
              </span>
            ))}
          </p>
          <span className="mt-7 block h-[3px] w-28 overflow-hidden rounded-full bg-white/20">
            <span className="bx-load brand-line block h-full w-full" />
          </span>
        </div>
      </div>
    </>
  );
}
