import Link from "next/link";
import { PHOTOS, REQUESTS, gbp } from "@/lib/data";
import { AvatarStack, DemoBadge, Photo, Pill, SectionHead, SeeAll } from "@/components/ui";
import { IArrowRight, IMoon } from "@/components/icons";
import { LocationPill } from "@/components/location-pill";
import { Reveal } from "@/components/reveal";
import { SocialFeed } from "@/components/social-feed";
import { StoriesRow } from "@/components/stories";

const PILLARS = [
  { href: "/discover", tag: "Discover", title: ["Find it", "tonight."], body: "Gigs, comedy, club nights and community events across the UK.", photo: PHOTOS.crowdLights, cta: "Explore events" },
  { href: "/host", tag: "Host a party · Free", title: ["Throw it", "free."], body: "Invites, RSVPs and a countdown in about two minutes.", photo: PHOTOS.birthday, cta: "Start a party" },
  { href: "/organise", tag: "Sell tickets · 0% fee", title: ["Keep it", "all."], body: "Zero Happen Here commission. Seats or general admission.", photo: PHOTOS.stage, cta: "Start selling" },
  { href: "/make-it-happen", tag: "Make it happen", title: ["Ask for", "it."], body: "Request an event, rally votes, let organisers make an offer.", photo: PHOTOS.band, cta: "See requests" },
];

export default function Home() {
  const req = REQUESTS[0];
  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {/* STORIES — ongoing events */}
      <div className="pt-1">
        <StoriesRow />
      </div>

      {/* Greeting + city */}
      <section className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[13px] text-fg-3"><IMoon size={14} className="text-flame" /> Good evening</p>
          <h1 className="mt-0.5 text-[26px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[32px]">
            Don&apos;t just discover events. <span className="text-flame">Make them happen.</span>
          </h1>
        </div>
        <LocationPill />
      </section>

      {/* Categories + upcoming events on the spring arc */}
      <div className="mt-6">
        <SocialFeed />
      </div>

      {/* FOUR PILLARS */}
      <section className="mt-12" aria-labelledby="pillars">
        <SectionHead title={<span id="pillars"><span className="accent">Four ways to</span> make it happen</span>} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <Reveal key={p.href} delay={i * 0.05}>
              <Link href={p.href} className="group block rounded-[32px] bg-gradient-to-b from-white to-[#fff1e6] p-2.5 shadow-[0_16px_40px_rgb(120_50_10/.08)] ring-1 ring-white">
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
      <section className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_minmax(0,1fr)]">
        <div className="on-photo relative isolate overflow-hidden rounded-[34px] bg-gradient-to-br from-[#ff6a1f] via-[#a3201a] to-[#2a0b0a] p-6 text-white md:p-9">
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
