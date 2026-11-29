"use client";

import { useState } from "react";
import { CITIES } from "@/lib/data";
import { Chip, Pill } from "@/components/ui";

export function RequestForm() {
  const [sent, setSent] = useState(false);
  const [fmt, setFmt] = useState("Concert");
  if (sent)
    return (
      <div className="rounded-[36px] border border-black/[0.08] p-8">
        <p className="text-[20px] font-semibold">Request submitted for review ✨</p>
        <p className="mt-2 text-fg-2">We&apos;ll check it for duplicates, then open it for votes. Share the link to gather interest.</p>
      </div>
    );
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="space-y-4 rounded-[36px] border border-black/[0.08] p-6 md:p-8">
      <label className="block">
        <span className="mb-2 block text-[14px] font-medium">What should happen?</span>
        <input required placeholder="e.g. A Malayalam concert in Manchester" className="h-14 w-full rounded-[20px] border border-black/[0.08] bg-black/[0.03] px-5 outline-none placeholder:text-fg-3 focus:border-black/[0.08]" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-[14px] font-medium">City</span>
          <select className="h-14 w-full rounded-[20px] border border-black/[0.08] bg-black/[0.03] px-5 outline-none [&>option]:bg-ink">{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="block">
          <span className="mb-2 block text-[14px] font-medium">Rough budget per ticket</span>
          <select className="num h-14 w-full rounded-[20px] border border-black/[0.08] bg-black/[0.03] px-5 outline-none [&>option]:bg-ink">
            {["Free", "£10–20", "£20–40", "£40–60", "£60+"].map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
      </div>
      <div>
        <span className="mb-2 block text-[14px] font-medium">Format</span>
        <div className="flex flex-wrap gap-2">
          {["Concert", "Club night", "Comedy", "Screening", "Festival", "Workshop"].map((f) => <Chip key={f} active={fmt === f} onClick={() => setFmt(f)}>{f}</Chip>)}
        </div>
      </div>
      <Pill type="submit" variant="flame" size="lg" className="w-full">Submit request</Pill>
    </form>
  );
}
