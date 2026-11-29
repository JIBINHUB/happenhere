"use client";

/**
 * Home feed: editorial category tabs (type-led, superscript counts, sliding underline)
 * that filter the spring arc carousel of upcoming events.
 */
import { useState } from "react";
import clsx from "clsx";
import { motion } from "motion/react";
import { EVENTS, EventItem } from "@/lib/data";
import { UpcomingHero } from "./upcoming-hero";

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
        <h2 id="feed-title" className="text-[11px] font-semibold uppercase tracking-[0.22em] text-fg-3">
          Browse
        </h2>
        <p className="num text-[12px] text-fg-3">
          <span className="text-fg">{list.length}</span> {list.length === 1 ? "event" : "events"}
        </p>
      </div>

      <div className="relative mt-2">
        <div role="tablist" aria-label="Event categories" className="no-scrollbar -mx-5 flex gap-7 overflow-x-auto px-5 md:mx-0 md:gap-9 md:px-0">
          {CATS.map((x) => {
            const on = cat === x.id;
            const count = EVENTS.filter(x.match).length;
            return (
              <button
                key={x.id}
                role="tab"
                aria-selected={on}
                onClick={() => setCat(x.id)}
                className={clsx(
                  "relative shrink-0 whitespace-nowrap pb-3 pt-1 text-[19px] tracking-[-0.03em] transition-colors duration-300 md:text-[22px]",
                  on ? "font-semibold text-fg" : "font-normal text-fg-3 hover:text-fg-2",
                )}
              >
                {x.label}
                <sup className={clsx("num ml-1 text-[10.5px] font-semibold tracking-normal", on ? "text-flame" : "text-fg-3")}>{count}</sup>
                {on && (
                  <motion.span
                    layoutId="cat-underline"
                    className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-flame"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
              </button>
            );
          })}
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-hair" />
      </div>

      <div className="mt-8">
        {list.length ? <UpcomingHero match={c.match} filterKey={cat} /> : <p className="py-10 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>}
      </div>
    </section>
  );
}
