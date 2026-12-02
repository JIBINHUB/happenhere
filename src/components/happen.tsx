"use client";

/** Shared pieces for "Make it happen": the people counter, the stage track and the tap-to-vote poll. */
import { useEffect, useState } from "react";
import clsx from "clsx";
import { motion } from "motion/react";
import type { EventRequest } from "@/lib/data";
import { ICheck } from "./icons";

/** Number of interested people each request is aiming for (demo). */
export const GOAL = 250;

type Votes = { label: string; votes: number }[];

/** "I'm in", remembered on this device so the list and the request page agree. */
export function useImIn(id: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try { setOn(localStorage.getItem(`bx.in.${id}`) === "1"); } catch {}
  }, [id]);
  const toggle = () => {
    setOn(!on);
    try { localStorage.setItem(`bx.in.${id}`, on ? "0" : "1"); } catch {}
  };
  return [on, toggle] as const;
}

/** One saved choice per poll, so the list and the request page show the same vote. */
export function useVote(key: string) {
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    try { setPick(localStorage.getItem(`bx.vote.${key}`)); } catch {}
  }, [key]);
  const vote = (v: string | null) => {
    setPick(v);
    try {
      if (v) localStorage.setItem(`bx.vote.${key}`, v);
      else localStorage.removeItem(`bx.vote.${key}`);
    } catch {}
  };
  return [pick, vote] as const;
}

/** Does a ticket price fall inside a poll answer such as "£25–40" or "£60+"? */
export function inBudget(pence: number, label: string) {
  const [low, high] = (label.match(/\d+/g) ?? []).map(Number);
  const pounds = pence / 100;
  return label.endsWith("+") ? pounds >= low : pounds >= low && pounds <= high;
}

export const venueName = (venue: string) => venue.replace(/,\s*[\d,]+ cap\.$/, "");

export const thisWeek = (r: EventRequest) => r.weekly[r.weekly.length - 1] - r.weekly[r.weekly.length - 2];
export const leader = (data: Votes) => data.reduce((a, b) => (b.votes > a.votes ? b : a));

/** Big count, goal bar and how many more people are needed. */
export function PeopleMeter({ count, week, className }: { count: number; week: number; className?: string }) {
  const left = Math.max(0, GOAL - count);
  return (
    <div className={className}>
      <div className="flex items-end justify-between gap-3">
        <p className="leading-none">
          <span className="num text-[34px] leading-none tracking-[-0.03em]">{count}</span>
          <span className="ml-2 text-[13px] text-fg-2">people want this</span>
        </p>
        <span className="num shrink-0 rounded-full bg-[#34c759]/15 px-2.5 py-1 text-[12px] text-[#5ee07f]">+{week} this week</span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={GOAL} aria-valuenow={Math.min(count, GOAL)} aria-label="Progress to goal">
        <motion.div className="brand-line h-full rounded-full" initial={false} animate={{ width: `${Math.min(100, (count / GOAL) * 100)}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
      </div>
      <p className="num mt-2 flex justify-between text-[12px] text-fg-3">
        <span>{left ? `${left} more to reach the goal` : "Goal reached 🎉"}</span>
        <span>Goal {GOAL}</span>
      </p>
    </div>
  );
}

const STAGES = [
  { key: "gathering", name: "Collecting people", next: "Organisers send offers as interest grows." },
  { key: "proposals", name: "Offers open", next: "Vote for the organiser offer you like best." },
  { key: "confirmed", name: "Tickets on sale", next: "Book your ticket." },
] as const;

/** Where a request is now: three steps, current one lit. */
export function StageTrack({ status, explain = false }: { status: EventRequest["status"]; explain?: boolean }) {
  const at = STAGES.findIndex((s) => s.key === status);
  return (
    <div>
      <ol className="grid grid-cols-3 gap-1.5">
        {STAGES.map((s, i) => (
          <li key={s.key} aria-current={i === at ? "step" : undefined}>
            <span className={clsx("block h-1 rounded-full", i <= at ? "brand-line" : "bg-white/10")} />
            <span className={clsx("mt-1.5 block text-[11px] leading-tight", i === at ? "font-semibold text-fg" : "text-fg-3")}>{s.name}</span>
          </li>
        ))}
      </ol>
      {explain && <p className="mt-3 text-[13.5px] text-fg-2"><span className="font-semibold text-fg">Next:</span> {STAGES[at].next}</p>}
    </div>
  );
}

/** Each answer is one full-width button: the bar is its share, tap to vote, tap again to undo. */
export function Poll({ title, data, pick, onPick, inset = false }: { title: string; data: Votes; pick: string | null; onPick: (v: string | null) => void; inset?: boolean }) {
  const shown = data.map((d) => ({ ...d, votes: d.votes + (d.label === pick ? 1 : 0) }));
  const total = shown.reduce((s, d) => s + d.votes, 0);
  const top = leader(shown).label;
  return (
    <div className={inset ? "rounded-[20px] bg-white/[0.04] p-4" : "rounded-[22px] border border-hair bg-card p-5 md:p-7"}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={clsx("font-semibold tracking-[-0.02em]", inset ? "text-[15px]" : "text-[18px]")}>{title}</h3>
        <p className="num shrink-0 text-[12px] text-fg-3">{total} votes</p>
      </div>
      <p className="mt-1 text-[12.5px] text-fg-3">{pick ? "Your vote is counted. Tap it again to undo." : "Tap an answer to vote."}</p>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label={title}>
        {shown.map((d) => {
          const pct = total ? Math.round((d.votes / total) * 100) : 0;
          const mine = pick === d.label;
          return (
            <button
              key={d.label}
              type="button"
              role="radio"
              aria-checked={mine}
              onClick={() => onPick(mine ? null : d.label)}
              className={clsx(inset ? "h-[52px]" : "h-14", "relative flex w-full items-center gap-3 overflow-hidden rounded-[18px] border px-4 text-left transition-colors", mine ? "border-white/70" : "border-hair hover:border-white/30")}
            >
              <motion.span aria-hidden className={clsx("brand-line absolute inset-y-0 left-0", d.label === top ? "opacity-45" : "opacity-20")} initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
              <span className={clsx("relative grid h-5 w-5 shrink-0 place-items-center rounded-full border", mine ? "border-white bg-white text-[#111]" : "border-white/40")}>{mine && <ICheck size={12} />}</span>
              <span className="num relative text-[15px]">{d.label}</span>
              {d.label === top && <span className="relative rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#111]">Leading</span>}
              <span className="relative ml-auto text-right leading-tight">
                <span className="num block text-[16px]">{pct}%</span>
                <span className="num block text-[11px] text-fg-2">{d.votes} votes</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
