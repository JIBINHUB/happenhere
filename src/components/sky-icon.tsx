/**
 * Animated time-of-day sky icons (based on the clock, not live weather data).
 * Pure SVG + CSS, flat red/black. The global reduced-motion rule stills them.
 */
export type Sky = "morning" | "afternoon" | "evening" | "night";

const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);
const RED = "var(--color-flame)";
const INK = "var(--color-fg)";

function Sun({ cx, cy, r, ray = true }: { cx: number; cy: number; r: number; ray?: boolean }) {
  return (
    <g>
      <circle className="sky-pulse" style={{ transformOrigin: `${cx}px ${cy}px` }} cx={cx} cy={cy} r={r + 3} fill={RED} opacity=".14" />
      <circle cx={cx} cy={cy} r={r} fill={RED} />
      {ray && (
        <g className="sky-spin" style={{ transformOrigin: `${cx}px ${cy}px` }} stroke={RED} strokeWidth="2" strokeLinecap="round">
          {RAYS.map((a, i) => (
            <line key={a} x1={cx} y1={cy - r - 3.5} x2={cx} y2={cy - r - (i % 2 ? 5.5 : 7.5)} transform={`rotate(${a} ${cx} ${cy})`} />
          ))}
        </g>
      )}
    </g>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <path
      className={className}
      d="M14 33h15a5.5 5.5 0 0 0 .8-10.95A8 8 0 0 0 14.6 23.4 4.9 4.9 0 0 0 14 33z"
      fill="#fff"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
    />
  );
}

export function SkyIcon({ sky, size = 40 }: { sky: Sky; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="sky shrink-0 overflow-visible">
      {(sky === "morning" || sky === "evening") && (
        <>
          <clipPath id="sky-horizon">
            <rect x="-10" y="-10" width="60" height="39" />
          </clipPath>
          <g clipPath="url(#sky-horizon)">
            <g className={sky === "morning" ? "sky-rise" : "sky-set"}>
              <Sun cx={20} cy={25} r={8} />
            </g>
          </g>
          <path d="M4 31h32" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <path className="sky-wave" d="M11 36h18" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {sky === "afternoon" && (
        <>
          <Sun cx={25} cy={15} r={6.5} />
          <Cloud className="sky-drift" />
        </>
      )}
      {sky === "night" && (
        <>
          <path className="sky-rock" style={{ transformOrigin: "19px 21px" }} d="M29 25.5A12 12 0 0 1 15.2 8.6 12.2 12.2 0 1 0 29 25.5z" fill={INK} />
          <path className="sky-twinkle" style={{ transformOrigin: "29px 11px" }} d="M29 6l1.4 3.6L34 11l-3.6 1.4L29 16l-1.4-3.6L24 11l3.6-1.4z" fill={RED} />
          <circle className="sky-twinkle sky-late" style={{ transformOrigin: "34px 21px" }} cx="34" cy="21" r="1.8" fill={RED} />
        </>
      )}
      <style>{`
        .sky-spin { animation: sky-spin 14s linear infinite; }
        .sky-pulse { animation: sky-pulse 3.2s ease-in-out infinite; }
        .sky-drift { animation: sky-drift 5s ease-in-out infinite; }
        .sky-rise { animation: sky-rise 1.8s cubic-bezier(.22,1,.36,1) both; }
        .sky-set { animation: sky-set 5s ease-in-out infinite alternate; }
        .sky-wave { animation: sky-drift 3.6s ease-in-out infinite; }
        .sky-rock { animation: sky-rock 6s ease-in-out infinite; }
        .sky-twinkle { animation: sky-twinkle 2.4s ease-in-out infinite; }
        .sky-late { animation-delay: 1.1s; }
        @keyframes sky-spin { to { transform: rotate(360deg); } }
        @keyframes sky-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.35); } }
        @keyframes sky-drift { 0%, 100% { transform: translateX(-2px); } 50% { transform: translateX(3px); } }
        @keyframes sky-rise { from { transform: translateY(16px); } to { transform: translateY(0); } }
        @keyframes sky-set { from { transform: translateY(0); } to { transform: translateY(5px); } }
        @keyframes sky-rock { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(6deg); } }
        @keyframes sky-twinkle { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.45); opacity: .35; } }
      `}</style>
    </svg>
  );
}
