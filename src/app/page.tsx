import Link from "next/link";
import { EVENTS, PHOTOS, REQUESTS, gbp } from "@/lib/data";
import { FeaturedCard, HeroCard } from "@/components/event-card";
import { AvatarStack, DemoBadge, Photo, Pill, SectionHead, SeeAll } from "@/components/ui";
import { IArrowRight, IParty, IPlus } from "@/components/icons";
import { LocationPill } from "@/components/location-pill";
import { Reveal } from "@/components/reveal";
import { HomeFeed } from "./home-feed";
import { StoriesRow } from "@/components/stories";

const PILLARS = [
  { href: "/discover", tag: "Discover", title: ["Find it", "tonight."], body: "Gigs, comedy, club nights and community events across the UK.", photo: PHOTOS.crowdLights, cta: "Explore events" },
  { href: "/host", tag: "Host a party · Free", title: ["Throw it", "free."], body: "Invites, RSVPs and a countdown in about two minutes.", photo: PHOTOS.birthday, cta: "Start a party" },
  { href: "/organise", tag: "Sell tickets · 0% fee", title: ["Keep it", "all."], body: "Zero Happen Here commission. Seats or general admission.", photo: PHOTOS.stage, cta: "Start selling" },
  { href: "/make-it-happen", tag: "Make it happen", title: ["Ask for", "it."], body: "Request an event, rally votes, let organisers make an offer.", photo: PHOTOS.band, cta: "See requests" },
];

export default function Home() {
  const hero = EVENTS[0];
  const req = REQUESTS[0];
  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {/* STORIES — ongoing events */}
      <div className="pt-2">
        <StoriesRow />
      </div>

      {/* HERO */}
      <section className="grid gap-7 pt-8 md:pt-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14">
        <Reveal>
          <p className="text-[13px] text-fg-2">Your nights out, effortlessly.</p>
          <h1 className="mt-3 text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] sm:text-[50px] lg:text-[62px]">
            <span className="accent">Don&apos;t just discover</span> events. Make them <span className="accent">happen.</span>
          </h1>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <LocationPill />
            <Link href="/host" className="soft-btn flex h-12 items-center gap-2 rounded-full px-4 text-[14px] font-semibold">
              <IParty size={18} className="text-flame" /> Host a party
            </Link>
            <Link href="/organise" aria-label="Create an event" className="grid h-12 w-12 place-items-center rounded-full bg-fg text-ink shadow-lg transition-transform hover:scale-105">
              <IPlus size={20} />
            </Link>
          </div>

          <dl className="mt-8 hidden max-w-[440px] grid-cols-3 gap-3 lg:grid">
            {[
              ["Tonight", "24 events"],
              ["Near you", "8 parties"],
              ["From", gbp(1200)],
            ].map(([k, v]) => (
              <div key={k} className="soft-btn rounded-[22px] px-4 py-3">
                <dt className="text-[12px] text-fg-3">{k}</dt>
                <dd className="num text-[18px] font-bold tracking-[-0.02em]">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 hidden text-[11px] text-fg-3 lg:block">Demo figures</p>
        </Reveal>

        <Reveal delay={0.1}>
          <HeroCard e={hero} className="aspect-[4/4.3] sm:aspect-[16/13]" />
        </Reveal>
      </section>

      {/* WHAT'S ON — segmented control, date pills, timeline */}
      <HomeFeed />

      {/* UPCOMING */}
      <section className="mt-14">
        <SectionHead title="Upcoming near you" action={<SeeAll href="/discover" />} />
        <div className="no-scrollbar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {EVENTS.slice(1, 4).map((e) => (
            <FeaturedCard key={e.slug} e={e} className="aspect-[4/4.2] w-[82vw] shrink-0 snap-start sm:w-[46vw] md:w-auto" />
          ))}
        </div>
      </section>

      {/* FOUR PILLARS */}
      <section className="mt-12" aria-labelledby="pillars">
        <SectionHead title={<span id="pillars"><span className="accent">Four ways to</span> make it happen</span>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <Reveal key={p.href} delay={i * 0.05}>
              <Link href={p.href} className="group block rounded-[32px] bg-gradient-to-b from-[#1a1415] to-[#2a1112] p-2.5 shadow-[0_16px_40px_rgb(0_0_0/.35)] ring-1 ring-white/[0.06]">
                <div className="relative overflow-hidden rounded-[24px]">
                  <Photo id={p.photo} alt="" w={700} h={460} className="aspect-[4/2.9] w-full transition-transform duration-[900ms] group-hover:scale-105" />
                  <span className="glass-btn absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-semibold">{p.tag}</span>
                </div>
                <div className="px-2.5 pb-1.5 pt-4">
                  <h3 className="text-[20px] font-bold leading-[1.1] tracking-[-0.02em]">
                    {p.title[0]} <span className="accent">{p.title[1]}</span>
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-snug text-fg-2">{p.body}</p>
                  <span className="mt-4 flex h-12 items-center justify-between rounded-full bg-tint pl-5 pr-1.5 text-[14px] font-semibold">
                    {p.cta}
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-black shadow transition-transform duration-300 group-hover:translate-x-0.5">
                      <IArrowRight size={17} />
                    </span>
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* MAKE IT HAPPEN */}
      <section className="mt-14 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="on-photo relative isolate overflow-hidden rounded-[34px] bg-gradient-to-br from-[#e5352b] via-[#a3201a] to-[#2a0b0a] p-6 text-white md:p-9">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] opacity-85">Trending request · {req.city}</p>
          <h2 className="mt-3 text-[28px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[38px]">
            The concert didn&apos;t exist. <span className="accent">So they asked.</span>
          </h2>
          <p className="mt-4 max-w-md text-[14.5px] opacity-90">{req.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Pill href={`/make-it-happen/${req.id}`} variant="white" arrow>See the request</Pill>
            <span className="rounded-full bg-white/85 px-3 py-1.5 text-[#141111] [--color-fg:#141111] [--color-fg-2:rgb(20_17_17/.66)]"><AvatarStack count={req.interested} label="interested" size={24} /></span>
          </div>
        </div>

        <div className="card rounded-[34px] p-6 md:p-8">
          <div className="flex items-center justify-between">
            <p className="text-[16px] font-bold tracking-[-0.02em]">Best proposals</p>
            <DemoBadge />
          </div>
          <ul className="mt-5 space-y-3">
            {req.proposals.map((p) => {
              const total = req.proposals.reduce((s, x) => s + x.votes, 0);
              const pct = Math.round((p.votes / total) * 100);
              return (
                <li key={p.id} className="rounded-[22px] bg-ink p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[15px] font-bold">{p.organiser}</p>
                      <p className="num text-[12.5px] text-fg-3">{p.venue} · {p.date}</p>
                    </div>
                    <span className="num text-[16px] font-bold text-flame">{gbp(p.pricePence)}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-tint-2">
                      <div className="h-full rounded-full bg-flame" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="num text-[12px] font-semibold text-fg-2">{pct}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12px] text-fg-3">Votes are free and never a purchase. Tickets go on sale once an organiser is confirmed.</p>
        </div>
      </section>
    </div>
  );
}
