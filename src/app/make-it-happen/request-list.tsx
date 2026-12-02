"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { motion } from "motion/react";
import { REQUESTS, gbp, type EventRequest } from "@/lib/data";
import { Chip, Photo } from "@/components/ui";
import { IArrowRight, ICheck, IPlus, IShield } from "@/components/icons";
import { PeopleMeter, Poll, StageTrack, inBudget, leader, thisWeek, useImIn, useVote, venueName } from "@/components/happen";

const FILTERS = [
  { key: "all", name: "All requests" },
  { key: "proposals", name: "Offers open" },
  { key: "gathering", name: "Needs people" },
] as const;

export function RequestList() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const list = REQUESTS.filter((r) => filter === "all" || r.status === filter);
  return (
    <section className="mt-10" aria-label="Event requests">
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {FILTERS.map((f) => <Chip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>{f.name}</Chip>)}
      </div>
      <div className="mt-5 space-y-6">
        {list.map((r) => <RequestPanel key={r.id} r={r} />)}
      </div>
    </section>
  );
}

/** Everything about one request in one place: counts, crowd pick, both polls and the offers. */
function RequestPanel({ r }: { r: EventRequest }) {
  const [imIn, toggle] = useImIn(r.id);
  const [month, setMonth] = useVote(`${r.id}.month`);
  const [price, setPrice] = useVote(`${r.id}.price`);
  const [offer, setOffer] = useVote(`${r.id}.offer`);
  const href = `/make-it-happen/${r.id}`;
  const plus = (data: EventRequest["dateVotes"], pick: string | null) => data.map((d) => (d.label === pick ? { ...d, votes: d.votes + 1 } : d));
  const topMonth = leader(plus(r.dateVotes, month)).label;
  const topPrice = leader(plus(r.budgetVotes, price)).label;
  const offerVotes = r.proposals.reduce((s, p) => s + p.votes, 0) + (offer ? 1 : 0);

  return (
    <article className="grid grid-cols-1 overflow-hidden rounded-[26px] card text-fg lg:grid-cols-[360px_minmax(0,1fr)]">
      {/* what it is and where it stands */}
      <div className="flex flex-col border-b border-hair lg:border-b-0 lg:border-r">
        <Link href={href} className="group relative block h-48 overflow-hidden">
          <Photo id={r.cover} alt="" w={800} className="h-full w-full transition-transform duration-[1200ms] group-hover:scale-105" />
          <span className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/.85),transparent_65%)]" />
          <span className="label absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1.5 !text-white">{r.city}</span>
          <h2 className="absolute inset-x-4 bottom-3 text-[21px] font-semibold leading-[1.15] tracking-[-0.025em] text-white">{r.title}</h2>
        </Link>
        <div className="flex flex-1 flex-col gap-4 p-5">
          <p className="text-[13.5px] leading-relaxed text-fg-2">{r.summary}</p>
          <p className="text-[12px] text-fg-3">Requested by {r.createdBy}</p>
          <PeopleMeter count={r.interested + (imIn ? 1 : 0)} week={thisWeek(r)} />
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[["Top month", topMonth], ["Top price", topPrice], ["Have voted", String(r.uniqueVoters)]].map(([k, v]) => (
              <div key={k} className="rounded-[16px] bg-white/[0.05] px-1 py-2.5">
                <dd className="num text-[15px]">{v}</dd>
                <dt className="mt-0.5 text-[11px] text-fg-3">{k}</dt>
              </div>
            ))}
          </dl>
          <StageTrack status={r.status} explain />
          <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
            <button type="button" onClick={toggle} aria-pressed={imIn} className={clsx("flex h-12 items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors", imIn ? "bg-white text-[#111]" : "bg-[linear-gradient(100deg,#7b2ff7,#f012b4_60%,#ff7a6e)] text-white")}>
              {imIn ? <ICheck size={16} /> : <IPlus size={16} />} {imIn ? "You're in" : "I'm in"}
            </button>
            <Link href={href} className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 text-[14px] font-medium hover:bg-white/5">
              Open page <IArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>

      {/* polls and offers */}
      <div className="space-y-4 p-4 md:p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Poll inset title="Which month works best?" data={r.dateVotes} pick={month} onPick={setMonth} />
          <Poll inset title="What would you pay?" data={r.budgetVotes} pick={price} onPick={setPrice} />
        </div>

        <div className="rounded-[20px] bg-white/[0.04] p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Organiser offers</h3>
            <p className="num text-[12px] text-fg-3">{r.proposals.length ? `${offerVotes} votes` : "None yet"}</p>
          </div>
          {r.proposals.length === 0 ? (
            <p className="mt-2 text-[13px] text-fg-2">Verified organisers are told as interest grows. Tap “I&apos;m in” to help this one get offers.</p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {r.proposals.map((p) => {
                const mine = offer === p.id;
                const votes = p.votes + (mine ? 1 : 0);
                const pct = Math.round((votes / offerVotes) * 100);
                return (
                  <li key={p.id} className={clsx("flex flex-col rounded-[18px] border p-4", mine ? "border-white/70" : "border-hair")}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[16px] font-semibold tracking-[-0.02em]">{p.organiser}</p>
                        {p.verified && <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-fg-2"><IShield size={12} /> Verified organiser</p>}
                      </div>
                      <p className="shrink-0 text-right leading-tight"><span className="num block text-[18px]">{gbp(p.pricePence)}</span><span className="text-[11px] text-fg-3">a ticket</span></p>
                    </div>
                    <p className="num mt-3 text-[13px]">{venueName(p.venue)} · {p.date}</p>
                    <p className="num mt-1 text-[12px] text-fg-3">Room for {p.capacity.toLocaleString("en-GB")} · needs {p.minSales.toLocaleString("en-GB")} bookings · {p.expires}</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {([[p.date.includes(topMonth), "Top month"], [inBudget(p.pricePence, topPrice), "Top price"]] as const).filter(([ok]) => ok).map(([, text]) => (
                        <span key={text} className="flex items-center gap-1 rounded-full bg-[#34c759]/15 px-2.5 py-1 text-[11px] font-medium text-[#5ee07f]"><ICheck size={11} /> {text}</span>
                      ))}
                    </div>
                    <div className="mt-auto pt-3">
                      <p className="num flex items-baseline justify-between"><span className="text-[22px]">{pct}%</span><span className="text-[11.5px] text-fg-3">{votes} votes</span></p>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                        <motion.div className="brand-line h-full rounded-full" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
                      </div>
                      <button type="button" onClick={() => setOffer(mine ? null : p.id)} aria-pressed={mine} className={clsx("mt-3 h-11 w-full rounded-full text-[13.5px] font-medium transition-colors", mine ? "bg-white text-[#111]" : "border border-white/15 hover:bg-white/5")}>
                        {mine ? "Your vote ✓ (tap to undo)" : "Vote for this offer"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}
