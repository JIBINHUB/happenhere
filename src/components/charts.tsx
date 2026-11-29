"use client";

import { motion, useReducedMotion } from "motion/react";
import clsx from "clsx";

/** Accessible bar chart: animated bars + a visually hidden data table. */
export function Bars({ data, unit = "votes", highlight, caption }: { data: { label: string; votes: number }[]; unit?: string; highlight?: string; caption: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(...data.map((d) => d.votes));
  const total = data.reduce((s, d) => s + d.votes, 0);
  return (
    <figure>
      <div className="flex h-[170px] items-end gap-3" aria-hidden>
        {data.map((d, i) => {
          const pct = d.votes / max;
          const hot = highlight ? d.label === highlight : d.votes === max;
          return (
            <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="num text-[12px] text-fg-2">{d.votes}</span>
              <motion.div
                className={clsx("w-full rounded-[14px]", hot ? "bg-flame" : "bg-black/[0.07]")}
                initial={reduce ? false : { height: 0 }}
                whileInView={{ height: `${Math.max(6, pct * 100)}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                style={reduce ? { height: `${Math.max(6, pct * 100)}%` } : undefined}
              />
              <span className="num text-[11.5px] text-fg-3">{d.label}</span>
            </div>
          );
        })}
      </div>
      <figcaption className="label mt-4 normal-case tracking-[0.04em]">{caption} · n = <span className="num">{total}</span> {unit}</figcaption>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead><tr><th>Option</th><th>{unit}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.votes}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

/** Aura-style glowing line on a colour field with mono point label. */
export function GlowLine({ points, label, dashed, height = 140 }: { points: number[]; label: string; dashed?: number[]; height?: number }) {
  const reduce = useReducedMotion();
  const w = 320;
  const h = height;
  const all = [...points, ...(dashed ?? [])];
  const max = Math.max(...all) * 1.1;
  const xy = (arr: number[]) => arr.map((p, i) => [(i / (arr.length - 1)) * w, h - (p / max) * h] as const);
  const path = (arr: number[]) => xy(arr).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const pts = xy(points);
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`-6 -26 ${w + 70} ${h + 32}`} className="w-full overflow-visible" aria-hidden>
      <path d={`${path(points)} L${lx},${h} L0,${h} Z`} fill="rgb(255 255 255 / .12)" />
      {dashed && <path d={path(dashed)} fill="none" stroke="rgb(255 255 255 / .5)" strokeWidth="1.5" strokeDasharray="4 5" />}
      <motion.path
        d={path(points)}
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ filter: "drop-shadow(0 0 6px rgb(255 255 255 / .7))" }}
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <line x1={lx} y1={ly} x2={lx} y2={h} stroke="rgb(255 255 255 / .35)" />
      <circle cx={lx} cy={ly} r="5.5" fill="#fff" />
      <text x={lx - 8} y={ly - 14} textAnchor="end" fill="#fff" fontSize="14" style={{ fontFamily: "var(--font-mono)" }}>{label}</text>
    </svg>
  );
}

/** Conversion funnel with explicit denominators. */
export function Funnel({ steps }: { steps: { label: string; value: number; note: string }[] }) {
  const top = steps[0].value;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-[14px]">
            <span>{s.label}</span>
            <span className="num text-fg-2">
              {s.value}
              {i > 0 && <span className="text-fg-3"> · {Math.round((s.value / top) * 100)}%</span>}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-black/[0.05]">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-flame to-[#ffb27a]" initial={{ width: 0 }} whileInView={{ width: `${(s.value / top) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <p className="mt-1 text-[12px] text-fg-3">{s.note}</p>
        </li>
      ))}
    </ol>
  );
}
