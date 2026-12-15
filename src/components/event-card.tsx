import Link from "next/link";
import clsx from "clsx";
import { ComingSoon, isSoon } from "./coming-soon";
import { AVATARS, EventItem, fmtDate, fmtTime, gbp, img } from "@/lib/data";
import { Photo } from "./ui";
import { IArrowRight, ICalendar, IClock } from "./icons";

const fromPrice = (e: EventItem) => {
  const live = e.tiers.filter((t) => t.remaining > 0);
  return Math.min(...(live.length ? live : e.tiers).map((t) => t.pricePence));
};

/** Hero photo card with a red "Get tickets" pill docked at the bottom (Branja home hero). */
export function HeroCard({ e, className }: { e: EventItem; className?: string }) {
  return (
    <div className={clsx("on-photo relative isolate overflow-hidden rounded-[22px]", className)}>
      <Photo id={e.thumb ?? e.cover} alt={`${e.title} crowd`} w={1400} priority className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-black/30" />
      <div className="flex h-full flex-col p-4 text-white">
        <div className="flex items-start justify-between">
          <span className="glass-btn flex h-9 items-center gap-2 rounded-[22px] px-3.5 text-[12.5px] font-semibold">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" /> Live · <span className="num">{e.joined}</span> going
          </span>
          <span className="glass-btn flex w-[54px] flex-col items-center rounded-[22px] py-1.5">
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
            className="aurora group mt-4 flex h-[58px] items-center gap-3 rounded-full pl-5 pr-1.5 transition-opacity hover:opacity-90"
          >
            <ICalendar size={20} />
            <span className="flex-1 text-[15px] font-semibold">Get tickets · from <span className="num">{gbp(fromPrice(e))}</span></span>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[#111] text-white transition-transform group-hover:translate-x-0.5">
              <IArrowRight size={20} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Poster card: glass host pill on top, heavy uppercase title, orange LIVE/time pill and going count. */
export function FeaturedCard({ e, className }: { e: EventItem; className?: string; live?: boolean }) {
  const from = fromPrice(e);
  return (
    <Link href={`/events/${e.slug}`} className={clsx("on-photo group relative isolate block overflow-hidden rounded-[26px] text-white ring-1 ring-white/10", className)}>
      <Photo id={e.thumb ?? e.cover} alt="" w={1000} className="absolute inset-0 -z-10 h-full w-full transition-transform duration-[1000ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_0_0/.25)_0%,transparent_35%,rgb(0_0_0/.75)_100%)]" />
      <div className="flex h-full flex-col p-3.5">
        <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-black/30 py-1.5 pl-1.5 pr-1.5 backdrop-blur-xl">
          <Photo id={e.host.avatar} alt="" w={80} h={80} className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13.5px] font-medium">{e.host.name}</p>
            <p className="num truncate text-[9.5px] uppercase tracking-[0.06em] text-white/60">{e.joined} going</p>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-medium text-sun">{from === 0 ? "Free" : gbp(from)}</span>
        </div>
        <div className="mt-auto">
          <h3 className="poster line-clamp-3 text-[30px]">{e.title}{e.subtitle ? ` ${e.subtitle}` : ""}</h3>
          <div className="mt-3 flex items-center gap-2.5 text-[13px]">
            <span className="rounded-full bg-flame px-3 py-1 text-[12.5px] font-semibold uppercase">{fmtDate(e.startsAt, { day: "numeric", month: "short" })}</span>
            <span className="flex items-center gap-1 text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-white/50" /> <span className="num">{fmtTime(e.startsAt)}</span></span>
            <span className="truncate text-white/75">{e.city}</span>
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
    <Link href={`/events/${e.slug}`} className={clsx("card group flex items-center gap-3 rounded-[22px] p-2 pr-3.5 sm:gap-3.5 sm:rounded-[22px] sm:p-2.5 sm:pr-4 transition-transform hover:-translate-y-0.5", className)}>
      <Photo id={e.thumb ?? e.cover} alt="" w={220} h={220} className="h-12 w-12 shrink-0 rounded-full sm:h-[64px] sm:w-[64px]" />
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
  if (isSoon(e))
    return (
      <div className={clsx("relative aspect-[4/5.2] overflow-hidden rounded-[26px]", className)}>
        <div inert className="h-full">
          <FeaturedCard e={e} className="h-full" />
        </div>
        <ComingSoon title={e.title} image={img(e.thumb ?? e.cover, 1000)} />
      </div>
    );
  return <FeaturedCard e={e} className={clsx("aspect-[4/5.2]", className)} />;
}

export { fromPrice, AVATARS };
