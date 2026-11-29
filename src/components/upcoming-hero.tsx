"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EVENTS, EventItem, fmtDate, fmtTime, gbp, img } from "@/lib/data";
import { ArcCarousel, type ArcItem } from "./ui/arc-carousel";
import { fromPrice } from "./event-card";
import { IArrowRight } from "./icons";

/** Home hero: upcoming events in the viewer's chosen city, on a spring arc. */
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

  const { items, localCount, start } = useMemo(() => {
    const sorted = [...EVENTS].filter((e) => (match ? match(e) : true)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const local = sorted.filter((e) => e.city === city);
    const rest = sorted.filter((e) => e.city !== city);
    // Put your city's events in the centre of the arc, with other UK events either side
    const lead = local.length ? rest.slice(0, 2) : [];
    const ordered = [...lead, ...local, ...rest.slice(lead.length)];
    const start = local.length ? lead.length : Math.min(2, ordered.length - 1);
    const list: ArcItem[] = ordered.map((e) => {
      const from = fromPrice(e);
      return {
        id: e.slug,
        href: `/events/${e.slug}`,
        image: img(e.cover, 600, 840),
        eyebrow: `${e.category} · ${e.city}`,
        title: `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}`,
        meta: `${fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · ${fmtTime(e.startsAt)}`,
        badge: from === 0 ? "Free" : `from ${gbp(from)}`,
      };
    });
    return { items: list, localCount: local.length, start };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, filterKey]);

  return (
    <section aria-labelledby="upcoming-title" className="relative">
      <p id="upcoming-title" className="text-center text-[13px] text-fg-2">
        {localCount > 0 ? (
          <>
            <span className="num font-semibold text-fg">{localCount}</span> upcoming in <span className="font-semibold text-fg">{city}</span>
            {localCount < items.length && <> · plus more across the UK</>}
          </>
        ) : (
          <>Nothing listed in {city} yet — here&apos;s what&apos;s on across the UK</>
        )}
      </p>

      <ArcCarousel
        key={`${city}-${filterKey}`}
        items={items}
        initialIndex={start}
        ariaLabel={`Upcoming events near ${city}`}
        className="mt-2"
        renderFocus={(it, i) => (
          <div className="mx-auto flex max-w-[560px] flex-col items-center text-center">
            <p className="num text-[44px] font-light leading-none tracking-[-0.04em] text-fg/90 md:text-[56px]">
              {String(i + 1).padStart(2, "0")}
              <span className="text-[18px] text-fg-3 md:text-[20px]"> / {String(items.length).padStart(2, "0")}</span>
            </p>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-flame-2">{it.eyebrow}</p>
            <h2 className="mt-1.5 text-[22px] font-semibold leading-[1.15] tracking-[-0.03em] md:text-[28px]">{it.title}</h2>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="num soft-btn rounded-full px-3.5 py-1.5 text-[12.5px]">{it.meta}</span>
              <Link href={it.href} className="group flex h-9 items-center gap-1.5 rounded-full bg-flame pl-4 pr-1 text-[13px] font-semibold text-white">
                View event
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-black transition-transform group-hover:translate-x-0.5">
                  <IArrowRight size={14} />
                </span>
              </Link>
            </div>
          </div>
        )}
      />
    </section>
  );
}
