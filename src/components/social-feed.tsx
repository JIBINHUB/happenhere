"use client";

/**
 * Home feed: minimal category pills that filter the spring arc carousel of upcoming events.
 */
import { useState } from "react";
import clsx from "clsx";
import { EVENTS, EventItem } from "@/lib/data";
import { UpcomingHero } from "./upcoming-hero";
import { ICompass, IMusic, IParty, IPound, ISpark } from "./icons";

type Cat = { id: string; label: string; grad: string; icon: React.ComponentType<{ size?: number; bold?: boolean; className?: string }>; match: (e: EventItem) => boolean };

const CATS: Cat[] = [
  { id: "all", label: "All", grad: "from-[#ffb36b] to-[#ff6a1f]", icon: ICompass, match: () => true },
  { id: "music", label: "Music", grad: "from-[#9fb7ff] to-[#4f6bff]", icon: IMusic, match: (e) => ["Concerts", "Festivals", "Nightlife"].includes(e.category) },
  { id: "laughs", label: "Laughs", grad: "from-[#c3a6ff] to-[#7c4dff]", icon: ISpark, match: (e) => ["Comedy", "Cinema", "Theatre"].includes(e.category) },
  { id: "party", label: "Social", grad: "from-[#ffa6c9] to-[#ff4d8d]", icon: IParty, match: (e) => e.tags.some((t) => ["Social", "Gathering", "Community"].includes(t)) },
  { id: "free", label: "Free", grad: "from-[#8ee6b0] to-[#22b45c]", icon: IPound, match: (e) => e.tiers.some((t) => t.pricePence === 0) },
];

function CategoryPill({ c, active, onClick }: { c: Cat; active: boolean; onClick: () => void }) {
  const Icon = c.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        "flex h-11 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-[14px] transition-colors duration-300 active:scale-[0.97]",
        active ? "bg-[#16110e] font-medium text-white" : "soft-btn text-fg-2 hover:text-fg",
      )}
    >
      <span className={clsx("grid h-8 w-8 place-items-center rounded-full transition-colors", active ? "bg-flame text-white" : "bg-[#faf3ee] text-fg")}>
        <Icon size={17} bold={active} />
      </span>
      {c.label}
    </button>
  );
}

export function SocialFeed() {
  const [cat, setCat] = useState("all");
  const c = CATS.find((x) => x.id === cat)!;
  const list = EVENTS.filter(c.match);

  return (
    <section aria-labelledby="feed-title">
      <h2 id="feed-title" className="sr-only">Event feed</h2>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0">
        {CATS.map((x) => (
          <CategoryPill key={x.id} c={x} active={cat === x.id} onClick={() => setCat(x.id)} />
        ))}
      </div>

      <div className="mt-6">
        {list.length ? <UpcomingHero match={c.match} filterKey={cat} /> : <p className="py-10 text-center text-[14px] text-fg-3">Nothing here yet — try another category.</p>}
      </div>
    </section>
  );
}
