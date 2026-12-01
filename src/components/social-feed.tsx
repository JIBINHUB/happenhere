"use client";

/**
 * Home feed: "Now showing" with quiet category tabs over the editorial poster deck.
 */
import { useState } from "react";
import { EVENTS, EventItem } from "@/lib/data";
import clsx from "clsx";
import { EventShowcase } from "./event-showcase";

const pad = (n: number) => String(n).padStart(2, "0");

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
  const count = EVENTS.filter(c.match).length;

  return (
    <section aria-labelledby="feed-title">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h2 id="feed-title" className="text-[30px] font-semibold leading-none tracking-[-0.045em] md:text-[36px]">
          Now showing
          <sup className="num ml-1.5 align-super text-[13px] font-medium tracking-normal text-fg-3">{pad(count)}</sup>
        </h2>
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0" role="tablist" aria-label="Event categories">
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
      </div>

      <div className="mt-8 md:mt-10">
        <EventShowcase match={c.match} />
      </div>
    </section>
  );
}
