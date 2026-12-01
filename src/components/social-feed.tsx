"use client";

/**
 * Home feed: "Events on sale" (category tabs + big event cards) and the curved "Popular events" row.
 */
import { useState } from "react";
import { EventItem } from "@/lib/data";
import clsx from "clsx";
import { EventRail, PopularRow } from "./event-rail";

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

  return (
    <>
      <section aria-labelledby="feed-title">
        <h2 id="feed-title" className="text-[17px] font-medium tracking-[-0.02em]">
          Events on <span className="font-normal text-fg-3">sale</span>
        </h2>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0" role="tablist" aria-label="Event categories">
          {CATS.map((x) => {
            const on = x.id === cat;
            return (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setCat(x.id)}
                className={clsx(
                  "h-10 shrink-0 rounded-full px-4 text-[14px] font-medium transition-colors duration-200 active:scale-[0.97]",
                  on ? "bg-white text-[#111]" : "text-fg-3 hover:text-fg",
                )}
              >
                {x.label}
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <EventRail match={c.match} />
        </div>
      </section>

      <section aria-labelledby="popular-title" className="mt-10">
        <h2 id="popular-title" className="text-[17px] font-medium tracking-[-0.02em]">
          Popular <span className="font-normal text-fg-3">events</span>
        </h2>
        <PopularRow />
      </section>
    </>
  );
}
