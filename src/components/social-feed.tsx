"use client";

/**
 * Home feed: "Events on sale" (category chips + card slider) and the "Popular events" spotlight carousel.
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

/** Centred, spaced-out section title between two fading hairlines. */
function SectionLine({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden className="h-px flex-1 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/.28))]" />
      <h2 id={id} className="whitespace-nowrap text-[13px] font-medium uppercase !tracking-[0.28em] text-fg-2">
        {children}
      </h2>
      <span aria-hidden className="h-px flex-1 bg-[linear-gradient(270deg,transparent,rgb(255_255_255/.28))]" />
    </div>
  );
}

export function SocialFeed() {
  const [cat, setCat] = useState("all");
  const c = CATS.find((x) => x.id === cat)!;

  return (
    <>
      <section aria-labelledby="feed-title">
        <SectionLine id="feed-title">Events on sale</SectionLine>
        <div className="edge-fade no-scrollbar -mx-5 mt-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <div className="mx-auto flex w-max gap-2" role="tablist" aria-label="Event categories">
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
                    "h-10 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors duration-200 active:scale-[0.97]",
                    on ? "border-white bg-white text-[#111]" : "glass-frame text-fg-2 hover:text-fg",
                  )}
                >
                  {x.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-6">
          <EventRail match={c.match} />
        </div>
      </section>

      <section aria-labelledby="popular-title" className="mt-12">
        <SectionLine id="popular-title">Popular events</SectionLine>
        <div className="mt-4">
          <PopularRow />
        </div>
      </section>
    </>
  );
}
