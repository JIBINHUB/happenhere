/**
 * Time-of-day icons in the same Iconly line style as the navigation (1.9px rounded strokes).
 * The animation: the icon draws itself like a single pen stroke, rests, then redraws.
 * Based on the clock, not live weather. Reduced motion shows the finished icon.
 */
export type Sky = "morning" | "afternoon" | "evening" | "night";

// Each entry is one pen stroke, drawn in order.
const STROKES: Record<Sky, string[]> = {
  morning: ["M3 18h18", "M7.5 18a4.5 4.5 0 0 1 9 0", "M12 10.5V4", "M9.5 6.5L12 4l2.5 2.5", "M5.2 12.4l1.5 1.2", "M18.8 12.4l-1.5 1.2", "M8 21.5h8"],
  afternoon: [
    "M12 7.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 1 1 0-8.4z",
    "M12 2.8v1.7",
    "M18.5 5.5l-1.2 1.2",
    "M21.2 12h-1.7",
    "M18.5 18.5l-1.2-1.2",
    "M12 21.2v-1.7",
    "M5.5 18.5l1.2-1.2",
    "M2.8 12h1.7",
    "M5.5 5.5l1.2 1.2",
  ],
  evening: ["M3 18h18", "M7.5 18a4.5 4.5 0 0 1 9 0", "M12 4v6.5", "M9.5 8L12 10.5 14.5 8", "M5.2 12.4l1.5 1.2", "M18.8 12.4l-1.5 1.2", "M8 21.5h8"],
  night: ["M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1z", "M17.5 3.5v4", "M15.5 5.5h4"],
};

export function SkyIcon({ sky, size = 28 }: { sky: Sky; size?: number }) {
  return <DrawIcon id={sky} strokes={STROKES[sky]} size={size} />;
}

/** Any set of pen strokes, drawn with the same looping pen animation. `gradient` strokes it in the brand gradient. */
export function DrawIcon({ id, strokes, size = 28, gradient, weight, className = "" }: { id: string; strokes: string[]; size?: number; gradient?: boolean; weight?: number; className?: string }) {
  const gid = `draw-grad-${id}`;
  return (
    <svg
      key={id}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={gradient ? `url(#${gid})` : "currentColor"}
      strokeWidth={weight ?? (gradient ? 1.5 : 1.9)}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`sky-draw shrink-0 overflow-visible ${className}`}
    >
      {gradient && (
        <defs>
          <linearGradient id={gid} x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7b2ff7" />
            <stop offset=".55" stopColor="#f012b4" />
            <stop offset="1" stopColor="#ff9a5e" />
          </linearGradient>
        </defs>
      )}
      {strokes.map((d, i) => (
        <path key={d} d={d} pathLength={1} style={{ animationDelay: `${i * 0.14}s` }} />
      ))}
      <style>{`
        .sky-draw path { stroke-dasharray: 1 2; animation: sky-draw 7s cubic-bezier(.65,0,.35,1) infinite both; }
        @keyframes sky-draw {
          0% { stroke-dashoffset: 1.01; opacity: 0; }
          1% { opacity: 1; }
          14%, 88% { stroke-dashoffset: 0; opacity: 1; }
          96% { stroke-dashoffset: -1.01; opacity: 1; }
          97%, 100% { stroke-dashoffset: -1.01; opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) { .sky-draw path { animation: none !important; stroke-dasharray: none; } }
      `}</style>
    </svg>
  );
}
