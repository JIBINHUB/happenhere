import Link from "next/link";
import clsx from "clsx";
import { AVATARS, EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "./ui";
import { IArrowRight, IArrowUpRight, ICalendar, IClock } from "./icons";

const fromPrice = (e: EventItem) => {
  const live = e.tiers.filter((t) => t.remaining > 0);
  return Math.min(...(live.length ? live : e.tiers).map((t) => t.pricePence));
};

/** Hero photo card with a red "Get tickets" pill docked at the bottom (Branja home hero). */
export function HeroCard({ e, className }: { e: EventItem; className?: string }) {
  return (
    <div className={clsx("on-photo relative isolate overflow-hidden rounded-[34px] shadow-[0_24px_60px_rgb(80_20_20/.18)]", className)}>
      <Photo id={e.cover} alt={`${e.title} crowd`} w={1400} priority className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/25 via-transparent to-black/55" />
      <div className="flex h-full flex-col p-4 text-white">
        <div className="flex items-start justify-between">
          <span className="glass-btn flex h-9 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-semibold">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" /> Live · <span className="num">{e.joined}</span> going
          </span>
          <span className="glass-btn flex w-[54px] flex-col items-center rounded-[18px] py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] opacity-80">{fmtDate(e.startsAt, { weekday: "short" })}</span>
            <span className="num text-[22px] font-bold leading-none">{fmtDate(e.startsAt, { day: "numeric" })}</span>
          </span>
        </div>
        <div className="mt-auto">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] opacity-85">{e.tags.slice(0, 2).join(" · ")}</p>
          <h3 className="mt-1 text-[22px] font-bold leading-[1.1] tracking-[-0.02em]">
            {e.title} <span className="accent">{e.subtitle}</span>
          </h3>
          <Link
            href={`/events/${e.slug}`}
            className="group mt-4 flex h-[58px] items-center gap-3 rounded-full bg-flame/90 pl-5 pr-1.5 backdrop-blur-md transition-colors hover:bg-flame"
          >
            <ICalendar size={20} />
            <span className="flex-1 text-[15px] font-semibold">Get tickets · from <span className="num">{gbp(fromPrice(e))}</span></span>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-black transition-transform group-hover:translate-x-0.5">
              <IArrowRight size={20} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Photo card: time pill, red arrow circle, host avatar + price (Branja "Upcoming Appointment"). */
export function FeaturedCard({ e, className }: { e: EventItem; className?: string; live?: boolean }) {
  const from = fromPrice(e);
  return (
    <Link href={`/events/${e.slug}`} className={clsx("on-photo group relative isolate block overflow-hidden rounded-[28px] text-white shadow-[0_18px_40px_rgb(80_20_20/.14)]", className)}>
      <Photo id={e.cover} alt="" w={1000} className="absolute inset-0 -z-10 h-full w-full transition-transform duration-[1000ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/10 via-black/5 to-black/80" />
      <div className="flex h-full flex-col p-4">
        <div className="flex items-start justify-between">
          <span className="glass-btn flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium">
            <IClock size={15} /> <span className="num">{fmtTime(e.startsAt)}</span>
          </span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-flame/90 backdrop-blur transition-transform duration-300 group-hover:rotate-45">
            <IArrowUpRight size={19} />
          </span>
        </div>
        <div className="mt-auto">
          <p className="flex items-center gap-1.5 text-[12.5px] opacity-85">
            <ICalendar size={14} /> <span className="num">{fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
          </p>
          <div className="mt-2.5 flex items-center gap-3">
            <Photo id={e.host.avatar} alt="" w={100} h={100} className="h-11 w-11 shrink-0 rounded-full ring-2 ring-white/70" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-bold tracking-[-0.02em]">{e.title} {e.subtitle}</p>
              <p className="truncate text-[12.5px] opacity-75">{e.venue}, {e.city}</p>
            </div>
            <div className="text-right">
              <p className="num text-[17px] font-bold">{from === 0 ? "Free" : gbp(from)}</p>
              <p className="text-[11px] opacity-75">{from === 0 ? "entry" : "from"}</p>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

/** Compact white row card (timeline / near you). */
export function NearCard({ e, className }: { e: EventItem; className?: string }) {
  const from = fromPrice(e);
  return (
    <Link href={`/events/${e.slug}`} className={clsx("card group flex items-center gap-3 rounded-[22px] p-2 pr-3.5 sm:gap-3.5 sm:rounded-[24px] sm:p-2.5 sm:pr-4 transition-transform hover:-translate-y-0.5", className)}>
      <Photo id={e.cover} alt="" w={220} h={220} className="h-12 w-12 shrink-0 rounded-full sm:h-[64px] sm:w-[64px]" />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[14.5px] font-bold leading-snug tracking-[-0.02em] sm:text-[15.5px]">{e.title} {e.subtitle}</p>
        <p className="truncate text-[12.5px] text-fg-3">{e.category} · {e.venue}, {e.city}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="num hidden items-center justify-end gap-1 text-[13.5px] sm:flex"><IClock size={14} /> {fmtTime(e.startsAt)}</p>
        <p className="num mt-0.5 text-[15px] font-bold text-flame-2">{from === 0 ? "Free" : gbp(from)}</p>
      </div>
    </Link>
  );
}

export function EventCard({ e, className }: { e: EventItem; className?: string }) {
  return <FeaturedCard e={e} className={clsx("aspect-[4/4.4]", className)} />;
}

export { fromPrice, AVATARS };
