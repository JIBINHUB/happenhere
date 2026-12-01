"use client";

/**
 * Event page booking card: venue header with a save heart, then one chip per ticket type
 * whose left edge shows availability (green available, yellow selling fast, grey sold out).
 */
import { useEffect, useState } from "react";
import clsx from "clsx";
import { EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { IHeart } from "./icons";

const initials = (venue: string) =>
  venue
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 3)
    .map((w) => w[0])
    .join("") || venue.slice(0, 2).toUpperCase();

export function BookingCard({ e }: { e: EventItem }) {
  const [fav, setFav] = useState(false);

  useEffect(() => {
    try {
      setFav(!!JSON.parse(localStorage.getItem("bx.venues") ?? "{}")[e.venue]);
    } catch {}
  }, [e.venue]);

  const toggle = () => {
    setFav((v) => {
      try {
        const all = JSON.parse(localStorage.getItem("bx.venues") ?? "{}");
        localStorage.setItem("bx.venues", JSON.stringify({ ...all, [e.venue]: !v }));
      } catch {}
      return !v;
    });
  };

  return (
    <section aria-labelledby="tickets-title" className="rounded-[26px] bg-white p-4 text-[#111] md:p-5">
      <div className="flex items-center justify-between">
        <h2 id="tickets-title" className="text-[18px] font-semibold tracking-[-0.02em]">Tickets</h2>
        <span className="rounded-[10px] border border-black/12 px-3 py-1.5 text-[12.5px] text-black/60">
          {e.seating === "reserved" ? "Choose your seats" : "General admission"}
        </span>
      </div>

      <div className="mt-3.5 rounded-[20px] border border-black/8 p-3.5 shadow-[0_6px_20px_rgb(0_0_0/.06)]">
        <div className="flex items-start gap-3">
          <span className="w-11 shrink-0 pt-0.5 text-[20px] font-extrabold italic leading-none tracking-[-0.06em] text-[#f2a33a]">{initials(e.venue)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-medium">
              {e.venue}, {e.city}
            </p>
            <p className="num truncate text-[12.5px] text-black/50">
              {fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })} · {e.ageRule}
            </p>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={fav}
            aria-label={fav ? `Remove ${e.venue} from favourites` : `Save ${e.venue} as a favourite`}
            className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors", fav ? "text-flame" : "text-black/80")}
          >
            <IHeart size={24} filled={fav} />
          </button>
        </div>

        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ticket types">
          {e.tiers.map((t) => {
            const sold = t.remaining === 0;
            const low = !sold && t.remaining <= 30;
            return (
              <li key={t.id} className="relative">
                <span
                  className={clsx(
                    "num flex h-10 items-center overflow-hidden rounded-[10px] bg-[#111] pr-3 text-[13px] text-white",
                    sold && "opacity-35 line-through",
                  )}
                >
                  <span className={clsx("mr-2.5 h-full w-[5px]", sold ? "bg-white/30" : low ? "bg-[#f2c230]" : "bg-[#34c759]")} />
                  {fmtTime(e.startsAt)} · {t.name} · {t.pricePence ? gbp(t.pricePence) : "Free"}
                </span>
                {low && <span aria-hidden className="absolute -right-1.5 -top-1.5 h-4 w-4 rounded-full border-2 border-white bg-flame" />}
                <span className="sr-only">{sold ? "Sold out" : low ? `Selling fast, ${t.remaining} left` : "Available"}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2.5 flex items-center gap-3 text-[11px] text-black/45">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#34c759]" /> Available</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#f2c230]" /> Selling fast</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-black/20" /> Sold out</span>
        </p>
      </div>

      <p className="mt-3 border-t border-black/8 pt-3 text-[12.5px] leading-relaxed text-black/55">
        Prices are the full amount you pay — no hidden fees. Sold by {e.host.name}. Save favourite venues by tapping the heart.
      </p>
    </section>
  );
}
