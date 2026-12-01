"use client";

/**
 * Home feed: outlined category pills over a poster carousel and booking sheet.
 */
import { useState } from "react";
import { EventItem } from "@/lib/data";
import Link from "next/link";
import clsx from "clsx";
import { EventShowcase } from "./event-showcase";
import { IArrowUpRight } from "./icons";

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
    <section aria-labelledby="feed-title">
      <div className="flex items-center justify-between gap-4">
        <h2 id="feed-title" className="flex items-center gap-2.5 text-[16px] font-medium tracking-[-0.02em]">
          Events showing <span aria-hidden className="h-5 w-[1.5px] bg-white/60" /> <span className="font-normal text-fg-3">Booking by venue</span>
        </h2>
        <Link href="/discover" aria-label="See all events" className="grid h-9 w-9 place-items-center rounded-full border-2 border-white/80 transition-colors hover:bg-white/10">
          <IArrowUpRight size={16} />
        </Link>
      </div>

      <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="tablist" aria-label="Event categories">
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
                "h-11 shrink-0 rounded-full border px-5 text-[14.5px] font-medium tracking-[0.01em] transition-colors duration-200 active:scale-[0.97]",
                on ? "border-white bg-white text-[#111]" : "border-white/25 text-fg hover:border-white/50",
              )}
            >
              {x.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <EventShowcase match={c.match} />
      </div>
    </section>
  );
}
