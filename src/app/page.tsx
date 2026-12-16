import type { Metadata } from "next";
import Link from "next/link";
import { EVENTS, PHOTOS, REQUESTS, gbp } from "@/lib/data";
import { AvatarStack, DemoBadge, Photo, Pill, SectionHead, SeeAll } from "@/components/ui";
import { IChart, ICompass, IMegaphone, IParty } from "@/components/icons";
import { Artists } from "@/components/artists";
import { GetApp } from "@/components/get-app";
import { Greeting } from "@/components/greeting";
import { LocationPill } from "@/components/location-pill";
import { Offers } from "@/components/offers";
import { Reveal } from "@/components/reveal";
import { SocialFeed } from "@/components/social-feed";
import { StoriesRow } from "@/components/stories";

const PILLARS = [
  { href: "/discover", icon: ICompass, strip: "Find it tonight", title: "Discover events", meta: "Gigs | Comedy | Clubs", hype: `${EVENTS.length} on sale now`, photo: PHOTOS.crowdLights },
  { href: "/host", icon: IParty, strip: "Throw it free", title: "Host a party", meta: "Invites | RSVPs | Countdown", hype: "Ready in 2 minutes", photo: PHOTOS.birthday },
  { href: "/organise", icon: IChart, strip: "Keep it all, 0% fee", title: "Sell tickets", meta: "Seats | General admission", hype: "Zero Brittix commission", photo: PHOTOS.stage },
  { href: "/make-it-happen", icon: IMegaphone, strip: "Ask for it", title: "Make it happen", meta: "Request | Vote | Offer", hype: `${REQUESTS[0].interested}+ are hyped!`, photo: PHOTOS.band },
];

export const metadata: Metadata = {
  title: { absolute: "Brittix — UK events & tickets. Don't just discover events. Make them happen." },
  description: "Find what's on near you across the UK: gigs, comedy, cult cinema, festivals, family shows and food nights. Pick your own seats, host a free party, or sell tickets with zero initial Brittix commission.",
  alternates: { canonical: "/" },
};

export default function Home() {
  const req = REQUESTS[0];
  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {/* STORIES — ongoing events */}
      <div className="pt-1">
        <StoriesRow />
      </div>

      {/* Greeting + city */}
      <section className="mt-8 md:mt-10">
        <div className="flex items-start justify-between gap-3">
          <Greeting />
          <LocationPill />
        </div>
        <h1 className="mt-8 text-[clamp(20px,6.1vw,25px)] font-semibold leading-[1.22] tracking-[-0.03em] sm:text-[30px] md:text-[34px]">
          Don&apos;t just discover events. <span className="aurora-text block sm:inline">Make them happen.</span>
        </h1>
      </section>

      {/* Categories + upcoming events on the spring arc */}
      <div className="mt-10">
        <SocialFeed />
      </div>

      {/* FOUR PILLARS */}
      {/* OFFERS */}
      <Offers />

      <section className="mt-12" aria-labelledby="pillars">
        <SectionHead title={<span id="pillars"><span className="accent">Four ways to</span> make it happen</span>} />
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {PILLARS.map((p, i) => {
            const Icon = p.icon;
            return (
              <Reveal key={p.href} delay={i * 0.05}>
                <Link href={p.href} className="group block h-full overflow-hidden rounded-[24px] border border-white/12 bg-ink-2">
                  <div className="relative overflow-hidden">
                    <Photo id={p.photo} alt="" w={640} h={780} className="aspect-[4/3] w-full transition-transform duration-[900ms] group-hover:scale-105 md:aspect-[4/4.6]" />
                    {/* phones: the icon rides on the photo so the text below gets the full width */}
                    <span className="glass-btn absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-[10px] text-white md:hidden">
                      <Icon size={17} />
                    </span>
                    {/* offer-style strip across the bottom of the photo */}
                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-[linear-gradient(90deg,#7b2ff7_0%,#f012b4_58%,#ff9a5e_100%)] px-3 py-2 text-[12px] font-medium text-white md:px-4 md:py-2.5 md:text-[15px]">
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="shrink-0">
                        <path fill="currentColor" d="M3.5 12.4V5.2a1.7 1.7 0 0 1 1.7-1.7h7.2l8.1 8.1a1.7 1.7 0 0 1 0 2.4l-5.7 5.7a1.7 1.7 0 0 1-2.4 0z" />
                        <circle cx="8.2" cy="8.2" r="1.5" fill="#f012b4" />
                      </svg>
                      <span className="truncate">{p.strip}</span>
                    </span>
                  </div>
                  <div className="flex items-start gap-2 px-3 pb-3 pt-2.5 md:p-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[16px] font-semibold leading-[1.2] tracking-[-0.02em] md:whitespace-normal md:text-[22px]">{p.title}</h3>
                      <p className="mt-1 truncate text-[11.5px] text-white/50 md:mt-1.5 md:whitespace-normal md:text-[13.5px]">{p.meta}</p>
                      <p className="mt-1.5 truncate text-[12.5px] text-[#f4d23c] md:mt-2 md:whitespace-normal md:text-[14.5px]">{p.hype}</p>
                    </div>
                    <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-[15px] bg-white/15 text-white transition-colors group-hover:bg-white/25 md:grid">
                      <Icon size={22} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* MAKE IT HAPPEN */}
      <section className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_minmax(0,1fr)]">
        <div className="on-photo relative isolate overflow-hidden rounded-[22px] bg-[linear-gradient(140deg,#ff5a24_0%,#d23a6e_55%,#5a3bb0_100%)] p-6 text-white md:p-9">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] opacity-85">Trending request · {req.city}</p>
          <h2 className="mt-3 text-[28px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[38px]">
            The concert didn&apos;t exist. <span className="accent">So they asked.</span>
          </h2>
          <p className="mt-4 max-w-md text-[14.5px] opacity-90">{req.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Pill href={`/make-it-happen/${req.id}`} variant="white" arrow>See the request</Pill>
            <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 backdrop-blur-md"><AvatarStack count={req.interested} label="interested" size={24} /></span>
          </div>
        </div>

        <div className="card rounded-[22px] p-6 md:p-8">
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
                      <div className="brand-line h-full rounded-full" style={{ width: `${pct}%` }} />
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

      {/* ARTISTS */}
      <Artists />

      {/* THE APP — coming soon, just above the footer */}
      <GetApp />
    </div>
  );
}
