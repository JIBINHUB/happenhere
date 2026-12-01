"use client";

import { useEffect, useMemo, useState } from "react";
import { EVENTS, EventItem } from "@/lib/data";
import { TicketStrips } from "./ticket-strips";

/** Home: upcoming events, your city first, as expanding ticket strips. */
export function UpcomingHero({ match, filterKey = "all" }: { match?: (e: EventItem) => boolean; filterKey?: string } = {}) {
  const [city, setCity] = useState("London");

  useEffect(() => {
    try {
      const c = localStorage.getItem("hh.city");
      if (c) setCity(c);
    } catch {}
    const on = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("hh:city", on);
    return () => window.removeEventListener("hh:city", on);
  }, []);

  const { events, localCount } = useMemo(() => {
    const sorted = EVENTS.filter((e) => (match ? match(e) : true)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const local = sorted.filter((e) => e.city === city);
    return { events: [...local, ...sorted.filter((e) => e.city !== city)], localCount: local.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, filterKey]);

  return (
    <section aria-labelledby="upcoming-title">
      <p id="upcoming-title" className="mb-4 text-[13px] text-fg-2">
        {localCount > 0 ? (
          <>
            <span className="num font-semibold text-fg">{localCount}</span> upcoming in <span className="font-semibold text-fg">{city}</span>
            {localCount < events.length && <> · plus more across the UK</>}
          </>
        ) : (
          <>Nothing listed in {city} yet — here&apos;s what&apos;s on across the UK</>
        )}
      </p>
      <TicketStrips key={`${city}-${filterKey}`} events={events} label={`Upcoming events near ${city}`} />
    </section>
  );
}
