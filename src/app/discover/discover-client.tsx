"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CATEGORIES, CITIES } from "@/lib/data";
import { useEvents } from "@/lib/events";
import { EventCard } from "@/components/event-card";
import { Chip } from "@/components/ui";
import { IPin, ISearch } from "@/components/icons";

export function DiscoverClient() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState("All");
  const [city, setCity] = useState("Anywhere in the UK");
  const [freeOnly, setFreeOnly] = useState(false);
  const [sort, setSort] = useState<"soonest" | "price">("soonest");

  const all = useEvents();
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = all.filter(
      (e) =>
        (cat === "All" || e.category === cat || e.tags.includes(cat)) &&
        (city === "Anywhere in the UK" || e.city === city) &&
        (!freeOnly || e.tiers.some((t) => t.pricePence === 0)) &&
        (!term || [e.title, e.subtitle, e.city, e.venue, e.category, ...e.tags].join(" ").toLowerCase().includes(term)),
    );
    list = [...list].sort((a, b) =>
      sort === "soonest" ? a.startsAt.localeCompare(b.startsAt) : Math.min(...a.tiers.map((t) => t.pricePence)) - Math.min(...b.tiers.map((t) => t.pricePence)),
    );
    return list;
  }, [q, cat, city, freeOnly, sort, all]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8">
      <p className="label mb-3">Discover</p>
      <h1 className="font-display text-[33px] leading-[1.06] md:text-[53px]">What&apos;s <span className="accent text-[1.1em]">happening.</span></h1>

      <div className="mt-8 flex flex-col gap-3 md:flex-row">
        <label className="flex h-14 flex-1 items-center gap-3 rounded-[22px] border border-line-strong bg-tint px-5 focus-within:border-hair">
          <ISearch size={18} className="text-fg-3" />
          <span className="sr-only">Search</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events, venues, artists" className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-fg-3" />
        </label>
        <label className="flex h-14 items-center gap-2 rounded-[22px] border border-line-strong bg-tint px-5">
          <IPin size={18} className="text-fg-3" />
          <span className="sr-only">City</span>
          <select value={city} onChange={(e) => setCity(e.target.value)} className="bg-transparent pr-2 text-[15px] outline-none [&>option]:bg-ink">
            <option>Anywhere in the UK</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {CATEGORIES.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {c}
          </Chip>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-b border-hair pb-4 text-[14px]">
        <p className="text-fg-2" aria-live="polite">
          <span className="num text-fg">{results.length}</span> {results.length === 1 ? "event" : "events"}
        </p>
        <div className="flex items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-fg-2">
            <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="accent-[#ff5a24]" /> Free only
          </label>
          <label className="flex items-center gap-2 text-fg-2">
            <span className="hidden sm:inline">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as "soonest" | "price")} className="bg-transparent text-fg outline-none [&>option]:bg-ink">
              <option value="soonest">Soonest</option>
              <option value="price">Lowest price</option>
            </select>
          </label>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-display text-[21px]">Nothing on for that yet.</p>
          <p className="mt-3 text-fg-2">Try another city or category — or ask for it on Make It Happen.</p>
          <a href="/make-it-happen" className="mt-6 inline-flex h-11 items-center rounded-[22px] bg-flame px-6 font-medium">Request this event</a>
        </div>
      ) : (
        <motion.div layout className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {results.map((e) => (
              <motion.div key={e.slug} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <EventCard e={e} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
