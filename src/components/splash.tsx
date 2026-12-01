/**
 * Opening screen, shown once per visit — built around the ticket.
 * Deep violet backdrop → a ticket outline draws itself → perforation dots pop in one by one →
 * the logo and "Brittix" draw as line-art inside it, then fill with colour → the tagline and byline
 * appear on the stub → the ticket tears along the perforation and the halves slide away to reveal the app.
 * Pure CSS/SVG so it runs before the app has loaded. Hidden under reduced motion.
 */
import { B_PATH, LogoMark, TICKET_PATH } from "./nav";

// Runs before paint: later page loads in the same tab skip the splash
const ONCE = `try{if(sessionStorage.getItem("bx.splash"))document.documentElement.dataset.nosplash="1";else sessionStorage.setItem("bx.splash","1")}catch(e){}`;

const LETTERS = ["B", "r", "i", "t", "t", "ı", "x"];
const STAR = "M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z";
// 280 × 440 ticket, corner radius 26, side notches (r 13) at the tear line y = 272
const TICKET = "M26 1H254A25 25 0 0 1 279 26V259A13 13 0 0 0 279 285V414A25 25 0 0 1 254 439H26A25 25 0 0 1 1 414V285A13 13 0 0 0 1 259V26A25 25 0 0 1 26 1Z";
const DOTS = Array.from({ length: 30 }, (_, i) => 22 + i * 8.14);

function Face({ half }: { half: "top" | "bottom" }) {
  return (
    <div className={`bx-splash bx-face-${half}`}>
      <div className="bx-splash-wash" />
      <div className="bx-ticket-box">
        <svg viewBox="0 0 280 440" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          <path d={TICKET} fill="rgb(255 255 255 / 0.07)" className="bx-ticket-body" />
          <path d={TICKET} pathLength={1} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" className="bx-draw" style={{ "--delay": "0.2s", "--d": "0.85s" } as React.CSSProperties} />
          {DOTS.map((x, i) => (
            <circle key={i} cx={x} cy={272} r="1.5" fill="#fff" className="bx-dot" style={{ animationDelay: `${0.75 + i * 0.012}s` }} />
          ))}
        </svg>

        {/* top of the ticket: the logo draws, then fills with colour; the name is wiped in outlined, then filled */}
        <div className="absolute inset-x-0 top-0 flex h-[272px] flex-col items-center justify-center text-white">
          <div className="relative">
            <span className="bx-mark-fill block">
              <LogoMark size={112} animate={false} gapColor="#35199a" />
            </span>
            <svg viewBox="0 -2 108 104" className="bx-mark-line absolute inset-0 h-full w-full overflow-visible" fill="none" stroke="#fff" strokeLinejoin="round">
              <path d={B_PATH} pathLength={1} strokeWidth="1.1" className="bx-draw" style={{ "--delay": "0.4s", "--d": "0.7s" } as React.CSSProperties} />
              <path d={TICKET_PATH} pathLength={1} strokeWidth="1.1" className="bx-draw" style={{ "--delay": "0.55s", "--d": "0.6s" } as React.CSSProperties} />
            </svg>
          </div>
          <p className="bx-wm mt-4 flex px-1 pt-[0.4em] text-[44px] font-bold leading-none tracking-[-0.04em]">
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

        {/* the stub */}
        <div className="absolute inset-x-0 bottom-0 flex h-[168px] flex-col items-center justify-center text-white">
          <p className="bx-up text-[18px] text-white/90" style={{ "--delay": "1.4s" } as React.CSSProperties}>
            The UK&apos;s going-out app
          </p>
          <span className="bx-rule my-4 block h-px w-40 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/.6),transparent)]" />
          <p className="bx-up text-[10.5px] font-bold uppercase tracking-[0.24em] text-white/80" style={{ "--delay": "1.7s" } as React.CSSProperties}>
            Admit one · By Leaf Creationism
          </p>
        </div>
      </div>
    </div>
  );
}

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      {/* two copies of the same scene, clipped at the tear line; they slide apart at the end */}
      <div className="bx-splash-root" aria-hidden>
        <Face half="top" />
        <Face half="bottom" />
      </div>
    </>
  );
}
