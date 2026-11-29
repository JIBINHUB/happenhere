import type { Metadata } from "next";
import Link from "next/link";
import { REQUESTS } from "@/lib/data";
import { DemoBadge, MonoPill, Photo, Pill } from "@/components/ui";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Make events happen", description: "Request the events your community wants. Vote on dates and budgets. Verified organisers send proposals." };

const STATUS = { gathering: "Gathering interest", proposals: "Proposals open", confirmed: "Confirmed" } as const;

export default function MakeItHappen() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.2fr_minmax(0,1fr)] md:items-end">
        <div>
          <p className="label mb-3">Make events happen</p>
          <h1 className="font-display text-[33px] leading-[1.06] md:text-[59px]">Can&apos;t find it? <span className="accent text-[1.1em]">Ask for it.</span></h1>
        </div>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-4 text-[14px] text-fg-2">
          {["Request an event", "Your community votes", "Organisers propose", "Tickets go on sale"].map((s, i) => (
            <li key={s} className="border-t border-hair pt-3">
              <span className="num text-flame">0{i + 1}</span>
              <p className="mt-1 text-fg">{s}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <DemoBadge />
        <p className="text-[13px] text-fg-3">Voting is free and is never a purchase. The top proposal isn&apos;t automatically binding.</p>
      </div>

      <section className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3" aria-label="Trending requests">
        {REQUESTS.map((r) => (
          <Link key={r.id} href={`/make-it-happen/${r.id}`} className="group overflow-hidden rounded-[36px] bg-white text-black transition-transform duration-500 hover:-translate-y-1">
            <div className="relative h-44 overflow-hidden">
              <Photo id={r.cover} alt="" w={800} className="h-full w-full transition-transform duration-[1200ms] group-hover:scale-105" />
              <span className="label absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1.5 text-white backdrop-blur">{r.city}</span>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[20px] font-semibold leading-[1.1] tracking-[-0.03em]">{r.title}</h2>
                <MonoPill tone="light">{r.interested}</MonoPill>
              </div>
              <p className="label mt-4 text-black/45">{STATUS[r.status]}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/8">
                <div className="h-full rounded-full bg-flame" style={{ width: `${Math.min(100, (r.interested / 250) * 100)}%` }} />
              </div>
              <p className="num mt-2 text-[12px] text-black/50">{r.uniqueVoters} unique voters · {r.proposals.length} proposals</p>
            </div>
          </Link>
        ))}
      </section>

      <section className="mt-20 grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="font-display text-[27px] leading-[1] md:text-[36px]">Start a request</h2>
          <p className="mt-4 max-w-md text-fg-2">Similar requests may be merged after review so demand isn&apos;t split. Don&apos;t include anyone&apos;s personal details.</p>
          <div className="mt-6"><Pill href="/organise" variant="ghost">I&apos;m an organiser</Pill></div>
        </div>
        <RequestForm />
      </section>
    </div>
  );
}
