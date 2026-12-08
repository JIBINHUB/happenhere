"use client";

/**
 * Event page booking card: venue header with a save heart, then one chip per ticket type
 * whose left edge shows availability (green available, yellow selling fast, grey sold out).
 */
import { useEffect, useState } from "react";
import clsx from "clsx";
import { EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { IHeart } from "./icons";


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
          {/* solid white map pin on the brand gradient, with a soft glow */}
          <span className="brand-line relative grid h-10 w-10 shrink-0 place-items-center rounded-[13px] shadow-[0_6px_16px_-6px_rgb(240_18_180/.6)]" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24">
              <ellipse cx="12" cy="21.2" rx="3.6" ry="1" fill="#fff" opacity=".45" />
              <path fill="#fff" fillRule="evenodd" d="M12 2.5a7 7 0 0 0-7 7c0 4.9 5.3 10.3 6.3 11.2a1 1 0 0 0 1.4 0c1-.9 6.3-6.3 6.3-11.2a7 7 0 0 0-7-7zm0 4.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z" />
            </svg>
          </span>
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

        {/* one mini ticket stub per ticket type: name and status on top, the price, a perforated tear line, time and who it's for */}
        <ul className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label="Ticket types">
          {e.tiers.map((t, i) => {
            const sold = t.remaining === 0;
            const low = !sold && t.remaining <= 30;
            const top = i === 0 && e.tiers.length > 2;
            return (
              <li
                key={t.id}
                className={clsx(
                  "relative overflow-hidden rounded-[16px] text-white",
                  top ? "brand-line" : "bg-[#111]",
                  sold && "opacity-40",
                )}
              >
                <div className="px-3.5 pb-2.5 pt-3">
                  <p className="flex items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/80">
                    {t.name}
                    <span className={clsx("h-2 w-2 shrink-0 rounded-full", sold ? "bg-white/40" : low ? "bg-[#f2c230]" : top ? "bg-white" : "bg-[#34c759]")} aria-hidden />
                  </p>
                  <p className={clsx("num mt-1 text-[26px] font-semibold leading-none tracking-[-0.03em]", sold && "line-through")}>
                    {t.pricePence ? gbp(t.pricePence) : "Free"}
                  </p>
                </div>
                {/* tear line with notches cut from the card's white */}
                <div className="relative mx-3.5 border-t border-dashed border-white/35" aria-hidden>
                  <span className="absolute -left-[22px] -top-[7px] h-3.5 w-3.5 rounded-full bg-white" />
                  <span className="absolute -right-[22px] -top-[7px] h-3.5 w-3.5 rounded-full bg-white" />
                </div>
                <p className="num px-3.5 pb-3 pt-2 text-[11.5px] leading-snug text-white/70">
                  {fmtTime(e.startsAt)}
                  {t.note && <span className="block text-white/85">{t.note}</span>}
                </p>
                <span className="sr-only">{sold ? "Sold out" : low ? `Selling fast, ${t.remaining} left` : "Available"}</span>
              </li>
            );
          })}
        </ul>
        <ul className="mt-3 flex items-center justify-center gap-5 text-[11px] font-medium text-black/50" aria-label="Availability key">
          {[["#34c759", "Available"], ["#f2c230", "Selling fast"], ["rgb(0 0 0 / .2)", "Sold out"]].map(([c, l]) => (
            <li key={l} className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
              {l}
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-3 border-t border-black/8 pt-3 text-[12.5px] leading-relaxed text-black/55">
        Prices are the full amount you pay — no hidden fees. Sold by {e.host.name}. Save favourite venues by tapping the heart.
      </p>
    </section>
  );
}
