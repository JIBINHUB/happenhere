"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { motion } from "motion/react";
import { EventRequest, gbp } from "@/lib/data";
import { DemoBadge, MonoPill, Photo, Pill } from "@/components/ui";
import { IArrowLeft, ICheck, IShare, IShield } from "@/components/icons";
import { PeopleMeter, Poll, StageTrack, leader, thisWeek, useImIn } from "@/components/happen";

/** Does a ticket price fall inside a poll answer such as "£25–40" or "£60+"? */
function inBudget(pence: number, label: string) {
  const [low, high] = (label.match(/\d+/g) ?? []).map(Number);
  const pounds = pence / 100;
  return label.endsWith("+") ? pounds >= low : pounds >= low && pounds <= high;
}

export function RequestDetail({ r }: { r: EventRequest }) {
  const [imIn, toggle] = useImIn(r.id);
  const [dateVote, setDateVote] = useState<string | null>(null);
  const [budgetVote, setBudgetVote] = useState<string | null>(null);
  const [proposalVote, setProposalVote] = useState<string | null>(null);
  const [shared, setShared] = useState(false);

  const withMine = (data: { label: string; votes: number }[], pick: string | null) => data.map((d) => (d.label === pick ? { ...d, votes: d.votes + 1 } : d));
  const month = leader(withMine(r.dateVotes, dateVote)).label;
  const price = leader(withMine(r.budgetVotes, budgetVote)).label;
  const totalPV = r.proposals.reduce((s, p) => s + p.votes, 0) + (proposalVote ? 1 : 0);
  const count = r.interested + (imIn ? 1 : 0);
  const most = Math.max(...r.weekly);

  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: r.title, url: window.location.href });
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch {}
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-6 md:px-8">
      <Link href="/make-it-happen" className="inline-flex items-center gap-2 text-[14px] text-fg-2 hover:text-fg"><IArrowLeft size={18} /> All requests</Link>

      <header className="on-photo relative isolate mt-5 overflow-hidden rounded-[22px] p-6 md:p-12">
        <Photo id={r.cover} alt="" w={1800} className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(0_0_0/.85),rgb(0_0_0/.35))]" />
        <div className="flex items-center gap-2">
          <span className="label rounded-full bg-black/55 px-3 py-1.5 !text-white">{r.city}</span>
          <DemoBadge className="bg-black/40 text-white/70" />
        </div>
        <h1 className="font-display mt-20 max-w-[18ch] text-[30px] leading-[1.06] md:text-[50px]">{r.title}</h1>
        <p className="mt-3 max-w-xl text-[15px] text-white/80">{r.summary}</p>
        <p className="mt-2 text-[13px] text-white/60">Requested by {r.createdBy}</p>
      </header>

      {/* The count, the stage and the two actions */}
      <section className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[1.2fr_minmax(0,1fr)]">
        <div className="rounded-[22px] border border-hair bg-card p-5 md:p-7">
          <PeopleMeter count={count} week={thisWeek(r)} />
          <div className="mt-5 flex gap-2.5">
            <Pill onClick={toggle} variant={imIn ? "white" : "flame"} size="lg" className="flex-1">
              {imIn ? <><ICheck size={18} /> You&apos;re in</> : "I'm in"}
            </Pill>
            <Pill onClick={share} variant="ghost" size="lg"><IShare size={18} /> {shared ? "Link copied" : "Share"}</Pill>
          </div>
          <div className="mt-6"><StageTrack status={r.status} explain /></div>
        </div>

        <div className="rounded-[22px] border border-hair bg-card p-5 md:p-7">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em]">How it&apos;s growing</h2>
          <p className="mt-1 text-[12.5px] text-fg-3">People interested, week by week</p>
          <ul className="mt-5 flex h-36 items-end gap-1.5">
            {r.weekly.map((n, i) => (
              <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="num text-[11px] text-fg-2">{n}</span>
                <motion.span className={clsx("brand-line block w-full rounded-t-[8px]", i < r.weekly.length - 1 && "opacity-40")} initial={{ height: 0 }} animate={{ height: `${(n / most) * 80}%` }} transition={{ duration: 0.6, delay: i * 0.05 }} />
              </li>
            ))}
          </ul>
          <p className="num mt-2 flex justify-between text-[11px] text-fg-3"><span>{r.weekly.length} weeks ago</span><span>This week</span></p>
        </div>
      </section>

      {/* The crowd's answer, updated live from the two polls below */}
      <section className="mt-5 rounded-[22px] bg-[linear-gradient(120deg,#7b2ff7,#f012b4_60%,#ff9a5e)] p-5 text-white md:p-7" aria-live="polite">
        <p className="label !text-white/80">What the crowd wants right now</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[["Month", month], ["Ticket price", price], ["Have voted", String(r.uniqueVoters)]].map(([k, v]) => (
            <div key={k} className="rounded-[16px] bg-black/25 px-1 py-3">
              <p className="num text-[18px] md:text-[24px]">{v}</p>
              <p className="mt-0.5 text-[11.5px] text-white/75">{k}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Poll title="Which month works best?" data={r.dateVotes} pick={dateVote} onPick={setDateVote} />
        <Poll title="What would you pay?" data={r.budgetVotes} pick={budgetVote} onPick={setBudgetVote} />
      </section>

      {/* Proposals */}
      <section className="mt-16" aria-labelledby="proposals">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Organiser offers</p>
            <h2 id="proposals" className="font-display text-[25px] leading-[1.05] md:text-[36px]">Pick your favourite offer</h2>
          </div>
          <p className="max-w-sm text-[13px] text-fg-3">Votes help choose an organiser, but the final booking is confirmed through a reviewed process — not automatically.</p>
        </div>

        {r.proposals.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-hair p-10 text-center">
            <p className="text-[18px] font-medium">No offers yet.</p>
            <p className="mt-2 text-fg-2">Verified organisers are notified as interest grows. Share the request to speed it up.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {r.proposals.map((p) => {
              const votes = p.votes + (proposalVote === p.id ? 1 : 0);
              const pct = Math.round((votes / totalPV) * 100);
              const mine = proposalVote === p.id;
              return (
                <div key={p.id} className="overflow-hidden rounded-[22px] card text-fg">
                  <div className="flex items-center justify-between border-b border-hair p-6">
                    <div>
                      <p className="text-[20px] font-semibold tracking-[-0.03em]">{p.organiser}</p>
                      {p.verified && <p className="mt-1 flex items-center gap-1 text-[12px] text-fg-2"><IShield size={13} /> Verified organiser</p>}
                    </div>
                    <MonoPill tone="light">{gbp(p.pricePence)} a ticket</MonoPill>
                  </div>
                  <div className="flex flex-wrap gap-2 px-6 pt-5">
                    {([[p.date.includes(month), "Matches top month"], [inBudget(p.pricePence, price), "Matches top price"]] as const).filter(([ok]) => ok).map(([, text]) => (
                      <span key={text} className="flex items-center gap-1.5 rounded-full bg-[#34c759]/15 px-3 py-1.5 text-[12px] font-medium text-[#5ee07f]"><ICheck size={13} /> {text}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-4 p-6">
                    {[["Venue", p.venue.replace(/,\s*[\d,]+ cap\.$/, "")], ["Date", p.date], ["Room for", `${p.capacity.toLocaleString("en-GB")} people`], ["Needs to go ahead", `${p.minSales.toLocaleString("en-GB")} bookings`]].map(([k, v]) => (
                      <div key={k}>
                        <p className="label text-fg-3">{k}</p>
                        <p className="num mt-1 text-[14px]">{v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="px-6 pb-6">
                    <div className="flex items-baseline justify-between">
                      <p className="font-display text-[33px] leading-[1.05]">
                        <span className="num">{pct}%</span>
                      </p>
                      <p className="num text-[12px] text-fg-3">{votes} votes · {p.expires}</p>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-tint-2">
                      <motion.div className="brand-line h-full rounded-full" animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
                    </div>
                    <button
                      onClick={() => setProposalVote(mine ? null : p.id)}
                      aria-pressed={mine}
                      className={clsx("mt-5 h-12 w-full rounded-full text-[15px] font-medium transition-colors", mine ? "bg-white text-black" : "border border-white/15 hover:bg-white/5")}
                    >
                      {mine ? "Your vote ✓ (tap to undo)" : "Vote for this offer"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
