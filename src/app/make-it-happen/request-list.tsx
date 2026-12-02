"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { REQUESTS, type EventRequest } from "@/lib/data";
import { Chip, Photo } from "@/components/ui";
import { ICheck, IPlus } from "@/components/icons";
import { PeopleMeter, StageTrack, leader, thisWeek, useImIn } from "@/components/happen";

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
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
        {list.map((r) => <RequestCard key={r.id} r={r} />)}
      </div>
    </section>
  );
}

function RequestCard({ r }: { r: EventRequest }) {
  const [imIn, toggle] = useImIn(r.id);
  const href = `/make-it-happen/${r.id}`;
  const month = leader(r.dateVotes).label;
  const price = leader(r.budgetVotes).label;
  return (
    <article className="flex flex-col overflow-hidden rounded-[22px] card text-fg">
      <Link href={href} className="group relative block h-44 overflow-hidden">
        <Photo id={r.cover} alt="" w={800} className="h-full w-full transition-transform duration-[1200ms] group-hover:scale-105" />
        <span className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/.85),transparent_65%)]" />
        <span className="label absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1.5 !text-white">{r.city}</span>
        <h2 className="absolute inset-x-4 bottom-3 text-[19px] font-semibold leading-[1.15] tracking-[-0.025em] text-white">{r.title}</h2>
      </Link>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <PeopleMeter count={r.interested + (imIn ? 1 : 0)} week={thisWeek(r)} />
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["Top month", month], ["Top price", price], ["Offers", String(r.proposals.length)]].map(([k, v]) => (
            <div key={k} className="rounded-[16px] bg-white/[0.05] px-1 py-2.5">
              <dd className="num text-[15px]">{v}</dd>
              <dt className="mt-0.5 text-[11px] text-fg-3">{k}</dt>
            </div>
          ))}
        </dl>
        <StageTrack status={r.status} />
        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <button type="button" onClick={toggle} aria-pressed={imIn} className={clsx("flex h-12 items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors", imIn ? "bg-white text-[#111]" : "bg-[linear-gradient(100deg,#7b2ff7,#f012b4_60%,#ff7a6e)] text-white")}>
            {imIn ? <ICheck size={16} /> : <IPlus size={16} />} {imIn ? "You're in" : "I'm in"}
          </button>
          <Link href={href} className="flex h-12 items-center justify-center rounded-full border border-white/15 text-[14px] font-medium hover:bg-white/5">
            {r.proposals.length ? "See offers" : "Vote in polls"}
          </Link>
        </div>
      </div>
    </article>
  );
}
