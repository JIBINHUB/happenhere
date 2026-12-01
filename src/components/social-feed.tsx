"use client";

/**
 * Home feed: capsule category tabs with a liquid selector
 * that filter the spring arc carousel of upcoming events.
 */
import { useState } from "react";
import { EVENTS, EventItem } from "@/lib/data";
import { UpcomingHero } from "./upcoming-hero";
import { LiquidTabs } from "./liquid-tabs";

type Cat = { id: string; label: string; match: (e: EventItem) => boolean };

const CATS: Cat[] = [
  { id: "all", label: "Everything", match: () => true },
  { id: "music", label: "Music", match: (e) => ["Concerts", "Festivals", "Nightlife"].includes(e.category) },
  { id: "laughs", label: "Comedy & film", match: (e) => ["Comedy", "Cinema", "Theatre"].includes(e.category) },
  { id: "social", label: "Social", match: (e) => e.tags.some((t) => ["Social", "Gathering", "Community"].includes(t)) },
  { id: "free", label: "Free", match: (e) => e.tiers.some((t) => t.pricePence === 0) },
];

export function SocialFeed() {
  const [cat, setCat] = useState("all");
  const c = CATS.find((x) => x.id === cat)!;
  const list = EVENTS.filter(c.match);

  return (
    <section aria-labelledby="feed-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="feed-title" className="text-[16px] font-medium tracking-[-0.02em]">
          Events on <span className="font-normal text-fg-3">sale</span>
        </h2>
        <p className="num text-[12px] text-fg-3">
          <span className="text-fg">{list.length}</span> {list.length === 1 ? "event" : "events"}
        </p>
      </div>

      <div className="mt-1">
        <LiquidTabs label="Event categories" value={cat} onChange={setCat} tabs={CATS.map((x) => ({ id: x.id, label: x.label, count: EVENTS.filter(x.match).length }))} />
      </div>

      <div className="mt-6">
        {list.length ? <UpcomingHero match={c.match} filterKey={cat} /> : <p className="py-10 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>}
      </div>
    </section>
  );
}
