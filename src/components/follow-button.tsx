"use client";

/**
 * Follow button. On follow: the logo colours flood out from the icon, the plus turns into a
 * self-drawing tick, the label rolls to "Following" and small logo sparkles burst out.
 * Unfollow reverses quietly. Nothing animates on page load or under reduced motion.
 */
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const SPARK = "M6 0Q6 6 12 6Q6 6 6 12Q6 6 0 6Q6 6 6 0Z";
// x / y travel from the button centre, size and colour of each sparkle
const BURST = [
  { x: -62, y: -13, s: 9, c: "#ffa95e" },
  { x: -30, y: -25, s: 7, c: "#ff5fa2" },
  { x: 20, y: -27, s: 10, c: "#ffcb2d" },
  { x: 55, y: -8, s: 7, c: "#bda4ff" },
  { x: 36, y: 24, s: 8, c: "#ff5fa2" },
  { x: -46, y: 22, s: 7, c: "#bda4ff" },
];
const ease = [0.22, 1, 0.36, 1] as const;

export function FollowButton({ name, on, onToggle }: { name: string; on: boolean; onToggle: () => void }) {
  const reduce = useReducedMotion();
  const [burst, setBurst] = useState(0); // counts follows made by a tap, so saved state stays still

  return (
    <span className="relative shrink-0">
      <motion.button
        type="button"
        onClick={() => {
          if (!on) setBurst((b) => b + 1);
          onToggle();
        }}
        aria-pressed={on}
        aria-label={on ? `Unfollow ${name}` : `Follow ${name}`}
        whileTap={reduce ? undefined : { scale: 0.9 }}
        transition={{ type: "spring", stiffness: 500, damping: 18 }}
        className="glass-chip relative flex h-8 w-[96px] items-center overflow-hidden rounded-full pl-1 text-[11.5px] font-semibold text-white"
      >
        {/* colour flood, growing out of the icon */}
        <motion.span
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(100deg,#7b2ff7_0%,#f012b4_55%,#ff9a5e_100%)]"
          initial={false}
          animate={{ clipPath: on ? "circle(140% at 16px 50%)" : "circle(0% at 16px 50%)" }}
          transition={{ duration: reduce ? 0 : on ? 0.6 : 0.35, ease }}
        />
        {/* icon: plus ⇄ tick */}
        <motion.span
          aria-hidden
          className="relative grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-[#7b2ff7]"
          initial={false}
          animate={{ rotate: on ? 360 : 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 17 }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M12 5v14M5 12h14" initial={false} animate={{ opacity: on ? 0 : 1 }} transition={{ duration: reduce ? 0 : 0.15 }} />
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.35, delay: on && !reduce ? 0.25 : 0 }} />
          </svg>
        </motion.span>
        {/* rolling label */}
        <span aria-hidden className="relative h-full flex-1 overflow-hidden">
          <AnimatePresence initial={false}>
            <motion.span
              key={on ? "on" : "off"}
              className="absolute inset-0 grid place-items-center pr-1"
              initial={{ y: reduce ? 0 : on ? "100%" : "-100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduce ? 0 : on ? "-100%" : "100%", opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.4, ease }}
            >
              {on ? "Following" : "Follow"}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.button>

      {on && burst > 0 && !reduce && (
        <span key={burst} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
          {BURST.map((p, i) => (
            <motion.svg
              key={i}
              viewBox="0 0 12 12"
              width={p.s}
              height={p.s}
              className="absolute"
              style={{ marginLeft: -p.s / 2, marginTop: -p.s / 2 }}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
              animate={{ x: p.x, y: p.y, scale: [0, 1.25, 0], opacity: [1, 1, 0], rotate: 120 }}
              transition={{ duration: 0.8, delay: 0.1 + i * 0.025, ease }}
            >
              <path d={SPARK} fill={p.c} />
            </motion.svg>
          ))}
        </span>
      )}
    </span>
  );
}
