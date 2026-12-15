import type { Metadata } from "next";
import { publicEvents } from "@/lib/public-events";
import { towns } from "@/lib/people";
import { LandingHero } from "@/components/landing";
import Link from "next/link";
import { Photo } from "@/components/ui";
import { ukPlace } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "What's on across the UK: events by town",
  description: "Find events near you: what's on in London, Manchester, Plymouth, Bristol, Leeds, Birmingham, Edinburgh and more. Gigs, comedy, cinema, family shows and food nights on Brittix.",
  alternates: { canonical: "/whats-on" },
};

export default async function WhatsOn() {
  const list = towns(await publicEvents());
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-8">
      <LandingHero kicker="United Kingdom" title="What's on" accent="near you" lead="Pick a town and see every night out we've got there. New towns appear the moment an event goes live." />
      <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
        {list.map((t) => (
          <li key={t.slug}>
            <Link href={`/whats-on/${t.slug}`} className="on-photo relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-[22px] p-4">
              <Photo id={t.events[0].thumb ?? t.events[0].cover} alt={`Events in ${t.name}`} w={600} className="absolute inset-0 -z-20 h-full w-full" />
              <span className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_30%,rgb(0_0_0/.75))]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80">{ukPlace(t.events[0]).region}</span>
              <span className="text-[24px] font-semibold leading-tight">{t.name}</span>
              <span className="text-[13px] opacity-85">{t.events.length} {t.events.length === 1 ? "event" : "events"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
