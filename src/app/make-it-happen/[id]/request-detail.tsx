"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { motion } from "motion/react";
import { EventRequest, gbp } from "@/lib/data";
import { Bars, Funnel, GlowLine } from "@/components/charts";
import { DemoBadge, MonoPill, Photo, Pill } from "@/components/ui";
import { IArrowLeft, ICheck, IShield } from "@/components/icons";

export function RequestDetail({ r }: { r: EventRequest }) {
  const [interested, setInterested] = useState(false);
  const [dateVote, setDateVote] = useState<string | null>(null);
  const [budgetVote, setBudgetVote] = useState<string | null>(null);
  const [proposalVote, setProposalVote] = useState<string | null>(null);

  const bump = (arr: { label: string; votes: number }[], pick: string | null) => arr.map((d) => (d.label === pick ? { ...d, votes: d.votes + 1 } : d));
  const totalPV = r.proposals.reduce((s, p) => s + p.votes, 0) + (proposalVote ? 1 : 0);

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-6 md:px-8">
      <Link href="/make-it-happen" className="inline-flex items-center gap-2 text-[14px] text-fg-2 hover:text-fg"><IArrowLeft size={18} /> All requests</Link>

      <header className="on-photo relative isolate mt-5 overflow-hidden rounded-[44px] p-7 md:p-12">
        <Photo id={r.cover} alt="" w={1800} className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-black/20" />
        <div className="flex items-center gap-2">
          <MonoPill tone="track">{r.status === "proposals" ? "Proposals open" : "Gathering"}</MonoPill>
          <DemoBadge className="bg-black/40 text-white/70" />
        </div>
        <h1 className="font-display mt-24 max-w-[18ch] text-[30px] leading-[1.06] md:text-[50px]">{r.title}</h1>
        <p className="mt-4 max-w-xl text-[15px] text-fg/75">{r.summary}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Pill onClick={() => setInterested((v) => !v)} variant={interested ? "white" : "flame"} size="lg">
            {interested ? <><ICheck size={18} /> You&apos;re interested</> : "I'm interested"}
          </Pill>
          <p className="num text-[14px] text-fg/70">{r.interested + (interested ? 1 : 0)} interested · requested by {r.createdBy}</p>
        </div>
      </header>

      {/* Momentum + funnel – Aura colour cards */}
      <section className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[1.2fr_minmax(0,1fr)]">
        <div className="relative isolate overflow-hidden rounded-[44px] bg-card p-7">
          <div className="blob blob-teal -z-10" />
          <p className="text-center text-[14px] font-medium text-fg/90">Interest · last 8 weeks</p>
          <div className="mt-8 flex items-end justify-between gap-4">
            <p className="max-w-[55%] text-[22px] font-medium leading-[1.12] tracking-[-0.02em]">
              <span className="num">{r.interested}</span> people want this. Organisers can see it.
            </p>
            <p className="font-display text-[36px] leading-[1.05] md:text-[44px]"><span className="accent text-[1.15em] !text-fg">Demand</span></p>
          </div>
          <div className="mt-6"><GlowLine points={r.weekly} label={`${r.interested}`} /></div>
        </div>
        <div className="rounded-[44px] border border-hair p-7">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">From interest to tickets</h2>
            <DemoBadge />
          </div>
          <Funnel
            steps={[
              { label: "Page views", value: 1240, note: "Unique visitors to this request" },
              { label: "Interested", value: r.interested, note: "Signed-in people who tapped “I'm interested”" },
              { label: "Voted on a proposal", value: r.uniqueVoters, note: "One vote per verified account" },
              { label: "Paid bookings", value: r.status === "confirmed" ? 90 : 0, note: "Only counted after an event is confirmed and tickets sold" },
            ]}
          />
        </div>
      </section>

      {/* Votes */}
      <section className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <VoteCard title="When works best?" data={bump(r.dateVotes, dateVote)} pick={dateVote} onPick={setDateVote} caption="Preferred month" />
        <VoteCard title="What would you pay?" data={bump(r.budgetVotes, budgetVote)} pick={budgetVote} onPick={setBudgetVote} caption="Budget per ticket" />
      </section>

      {/* Proposals */}
      <section className="mt-16" aria-labelledby="proposals">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Organiser proposals</p>
            <h2 id="proposals" className="font-display text-[25px] leading-[1.05] md:text-[36px]">Compare and vote</h2>
          </div>
          <p className="max-w-sm text-[13px] text-fg-3">Votes help choose an organiser, but the final booking is confirmed through a reviewed process — not automatically.</p>
        </div>

        {r.proposals.length === 0 ? (
          <div className="rounded-[36px] border border-dashed border-hair p-10 text-center">
            <p className="text-[18px] font-medium">No proposals yet.</p>
            <p className="mt-2 text-fg-2">Verified organisers are notified as interest grows. Share the request to speed it up.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {r.proposals.map((p, i) => {
              const votes = p.votes + (proposalVote === p.id ? 1 : 0);
              const pct = Math.round((votes / totalPV) * 100);
              const mine = proposalVote === p.id;
              return (
                <div key={p.id} className="overflow-hidden rounded-[40px] bg-white text-black">
                  <div className="flex items-center justify-between border-b border-black/8 p-6">
                    <div>
                      <p className="text-[20px] font-semibold tracking-[-0.03em]">{p.organiser}</p>
                      {p.verified && <p className="mt-1 flex items-center gap-1 text-[12px] text-black/55"><IShield size={13} /> Verified organiser</p>}
                    </div>
                    <MonoPill tone="light">{gbp(p.pricePence)}</MonoPill>
                  </div>
                  <div className="relative grid grid-cols-2 gap-x-4 gap-y-4 p-6">
                    <div className={`blob ${i ? "blob-blue" : "blob-flame"} !inset-[30%_-10%_-40%_40%] opacity-25`} aria-hidden />
                    {[["Venue", p.venue], ["Date", p.date], ["Capacity", p.capacity.toLocaleString("en-GB")], ["Goes ahead at", `${p.minSales} sales`]].map(([k, v]) => (
                      <div key={k} className="relative">
                        <p className="label text-black/45">{k}</p>
                        <p className="num mt-1 text-[14px]">{v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="px-6 pb-6">
                    <div className="flex items-baseline justify-between">
                      <p className="font-display text-[33px] leading-[1.05]">
                        <span className="num">{pct}%</span>
                      </p>
                      <p className="num text-[12px] text-black/50">{votes} votes · {p.expires}</p>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/8">
                      <motion.div className="h-full rounded-full bg-flame" animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
                    </div>
                    <button
                      onClick={() => setProposalVote(mine ? null : p.id)}
                      aria-pressed={mine}
                      className={clsx("mt-5 h-12 w-full rounded-full text-[15px] font-medium transition-colors", mine ? "bg-black text-white" : "border border-black/15 hover:bg-black/5")}
                    >
                      {mine ? "Your vote ✓ (tap to undo)" : "Vote for this proposal"}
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

function VoteCard({ title, data, pick, onPick, caption }: { title: string; data: { label: string; votes: number }[]; pick: string | null; onPick: (v: string | null) => void; caption: string }) {
  return (
    <div className="rounded-[44px] border border-hair bg-card p-7">
      <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{title}</h2>
      <div className="mt-6"><Bars data={data} highlight={pick ?? undefined} caption={caption} /></div>
      <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label={title}>
        {data.map((d) => (
          <button
            key={d.label}
            role="radio"
            aria-checked={pick === d.label}
            onClick={() => onPick(pick === d.label ? null : d.label)}
            className={clsx("num h-10 rounded-full border px-4 text-[13px] transition-colors", pick === d.label ? "border-flame bg-flame text-white" : "border-hair text-fg-2 hover:border-hair")}
          >
            {d.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-fg-3">One vote per person. You can change it until voting closes.</p>
    </div>
  );
}
