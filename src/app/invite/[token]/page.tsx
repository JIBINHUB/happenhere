"use client";

import { useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { PHOTOS } from "@/lib/data";
import { Invitation } from "@/components/invitation";
import { Pill } from "@/components/ui";
import { Logo } from "@/components/nav";

type Answer = "yes" | "maybe" | "no";

export default function InvitePage() {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [name, setName] = useState("");
  const [plus, setPlus] = useState(0);
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-[480px] px-5 pb-16 pt-6">
      <div className="mb-6 flex justify-center"><Logo /></div>
      <Invitation
        d={{ type: "Birthday", title: "Maya turns 25", message: "Drinks, cake and a little too much dancing. Come as you are ✨", date: "2026-12-19", time: "20:00", area: "Hackney, London", theme: "flame", cover: PHOTOS.birthday, dress: "Something sparkly", capacity: 40, plusOnes: true, approval: false, deadline: "2026-12-15" }}
      />

      <AnimatePresence mode="wait">
        {!sent ? (
          <motion.form key="form" exit={{ opacity: 0, y: -10 }} onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="mt-8 space-y-4">
            <p className="text-center text-[18px] font-semibold tracking-[-0.02em]">Can you make it?</p>
            <div className="glass grid grid-cols-3 gap-1 rounded-full p-1" role="radiogroup" aria-label="RSVP">
              {([["yes", "Going"], ["maybe", "Maybe"], ["no", "Can't go"]] as const).map(([k, l]) => (
                <button type="button" role="radio" aria-checked={answer === k} key={k} onClick={() => setAnswer(k)} className={clsx("flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[14px] transition-colors", answer === k ? "bg-white font-medium text-[#111]" : "text-fg-2 hover:text-fg")}>
                  <span aria-hidden className={clsx("grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold text-white", k === "yes" ? "bg-[#34c759]" : k === "maybe" ? "bg-white/30" : "bg-white/30", answer === k && k !== "yes" && "bg-[#111]/40")}>{k === "yes" ? "✓" : k === "maybe" ? "?" : "×"}</span>
                  <span className={answer === k && k === "yes" ? "text-[#1f9d47]" : undefined}>{l}</span>
                </button>
              ))}
            </div>
            <label className="block">
              <span className="sr-only">Your name</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-14 w-full rounded-[22px] border border-hair bg-tint px-5 outline-none placeholder:text-fg-3 focus:border-hair" />
            </label>
            {answer === "yes" && (
              <div className="flex items-center justify-between rounded-[22px] bg-tint p-4">
                <span>Plus-ones</span>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="Fewer plus-ones" onClick={() => setPlus(Math.max(0, plus - 1))} className="h-9 w-9 rounded-full border border-hair">−</button>
                  <span className="num w-4 text-center">{plus}</span>
                  <button type="button" aria-label="More plus-ones" onClick={() => setPlus(Math.min(2, plus + 1))} className="h-9 w-9 rounded-full bg-fg text-ink">+</button>
                </div>
              </div>
            )}
            <Pill type="submit" size="lg" glow className="w-full" disabled={!answer || !name}>Send RSVP</Pill>
            <p className="text-center text-[12px] text-fg-3">No account needed. Only the host sees your reply.</p>
          </motion.form>
        ) : (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mt-8 rounded-[22px] border border-hair p-7 text-center">
            <motion.p initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="text-[48px]" aria-hidden>{answer === "yes" ? "🥳" : answer === "maybe" ? "🤞" : "💌"}</motion.p>
            <p className="mt-2 text-[20px] font-semibold">{answer === "yes" ? "See you there!" : answer === "maybe" ? "We'll keep a spot warm." : "Thanks for letting them know."}</p>
            <p className="mt-2 text-fg-2">{answer === "yes" ? "The full address will appear here once the host approves you." : "You can change your answer any time before 15 Dec."}</p>
            <button onClick={() => setSent(false)} className="mt-4 text-[14px] underline">Change RSVP</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
