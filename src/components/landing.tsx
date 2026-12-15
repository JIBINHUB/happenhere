import Link from "next/link";
import clsx from "clsx";
import { EventItem, fmtDate, fmtTime, gbp } from "@/lib/data";
import { Photo } from "@/components/ui";
import { ukPlace } from "@/lib/seo";

/** Shared look for performer, organiser and town pages: a big hero and a list of upcoming shows */
export function LandingHero({ kicker, title, accent, lead, photo, portrait, children }: { kicker: string; title: string; accent?: string; lead: string; photo?: string; /** show the photo as a portrait beside the title (people) */ portrait?: boolean; children?: React.ReactNode }) {
  return (
    <header className={clsx("relative isolate overflow-hidden rounded-[28px] border border-white/10 px-6 pb-8 pt-10 md:px-10 md:pb-12 md:pt-14", portrait && photo && "md:grid md:grid-cols-[minmax(0,1fr)_280px] md:items-center md:gap-10")}>
      {photo && <Photo id={photo} alt="" w={1400} priority className="absolute inset-0 -z-20 h-full w-full scale-125 opacity-55 blur-2xl" />}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(900px_400px_at_0%_0%,rgb(255_90_36/.35),transparent_60%),radial-gradient(700px_400px_at_100%_20%,rgb(139_123_255/.35),transparent_60%),linear-gradient(180deg,rgb(11_11_43/.35),rgb(11_11_43/.85))]" />
      {portrait && photo && (
        <div className="mb-6 w-[150px] md:order-2 md:mb-0 md:w-full">
          <div className="rounded-[26px] bg-[linear-gradient(135deg,#f7b32b,#ff5a24_40%,#f012b4_70%,#8b7bff)] p-[3px] shadow-[0_24px_60px_rgb(0_0_0/.45)]">
            <Photo id={photo} alt={title} w={600} priority className="aspect-[4/5] w-full rounded-[23px]" />
          </div>
        </div>
      )}
      <div className="md:order-1">
      <p className="label">{kicker}</p>
      <h1 className="font-display mt-3 max-w-[820px] text-[36px] leading-[1.02] md:text-[60px]">
        {title}
        {accent && <span className="block bg-[linear-gradient(100deg,#f7b32b,#ff5a24_45%,#f012b4)] bg-clip-text text-transparent">{accent}</span>}
      </h1>
      <p className="mt-4 max-w-[640px] text-[16px] leading-relaxed text-fg-2 md:text-[18px]">{lead}</p>
      {children}
      </div>
    </header>
  );
}

export function ShowList({ events, heading }: { events: EventItem[]; heading: string }) {
  return (
    <section className="mt-10" aria-label={heading}>
      <h2 className="text-[21px] font-semibold tracking-[-0.02em]">{heading}</h2>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {events.map((e) => {
          const live = e.tiers.filter((t) => t.remaining > 0);
          const from = Math.min(...(live.length ? live : e.tiers).map((t) => t.pricePence));
          const p = ukPlace(e);
          return (
            <li key={e.slug}>
              <Link href={`/events/${e.slug}`} className="card group flex gap-4 rounded-[22px] p-3 transition-colors hover:bg-white/[0.06]">
                <Photo id={e.thumb ?? e.cover} alt={`${e.title} in ${e.city}`} w={400} className="aspect-square w-[104px] shrink-0 rounded-[16px]" />
                <div className="min-w-0 flex-1 py-1">
                  <p className="num text-[12.5px] font-semibold uppercase tracking-[0.08em] text-flame-2">{fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {fmtTime(e.startsAt)}</p>
                  <p className="mt-1 text-[17px] font-semibold leading-tight">{e.title}{e.subtitle && <span className="text-fg-2"> {e.subtitle}</span>}</p>
                  <p className="mt-1 truncate text-[13.5px] text-fg-2">{e.venue}, {e.city}{p.postcode ? ` ${p.postcode}` : ""}</p>
                  <p className="mt-2 text-[13.5px] font-semibold">{e.onSale ? (from === 0 ? "Free" : `From ${gbp(from)}`) : "Coming soon"} <span className="text-fg-3 transition-colors group-hover:text-white">→</span></p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Chips({ items }: { items: { href: string; label: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      {items.map((i) => <Link key={i.href} href={i.href} className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[13px] hover:bg-white/[0.12]">{i.label}</Link>)}
    </div>
  );
}
