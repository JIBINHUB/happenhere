import type { Metadata } from "next";
import { DemoBadge, Pill } from "@/components/ui";
import { RequestForm } from "./request-form";
import { RequestList } from "./request-list";

export const metadata: Metadata = {
  title: "Make it happen: request the events your town is missing",
  description: "Want a show, a gig or a festival near you? Ask for it, rally your friends to vote on dates and budgets, and verified UK organisers send proposals to make it real.",
  alternates: { canonical: "/make-it-happen" },
};

const HOW = [
  ["Ask", "Request the event you want in your city."],
  ["Vote", "People tap “I'm in” and pick a month and price."],
  ["Compare", "Organisers send offers and you vote on them."],
  ["Book", "Tickets go on sale. You only pay then."],
];

export default function MakeItHappen() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8">
      <p className="label mb-3">Make it happen</p>
      <h1 className="font-display text-[33px] leading-[1.06] md:text-[59px]">Vote for the events <span className="accent text-[1.1em]">you want.</span></h1>
      <p className="mt-4 max-w-xl text-[16px] text-fg-2">Missing an event in your city? Ask for it. When enough people join in, organisers send offers to run it.</p>

      <ol className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4" aria-label="How it works">
        {HOW.map(([t, text], i) => (
          <li key={t} className="flex items-start gap-3.5 rounded-[20px] bg-white/[0.04] p-4">
            <span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#7b2ff7,#f012b4_60%,#ff9a5e)] text-[13px] text-white">{i + 1}</span>
            <span>
              <span className="block text-[15px] font-semibold">{t}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-fg-2">{text}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex items-center gap-3">
        <DemoBadge className="shrink-0 whitespace-nowrap" />
        <p className="text-[13px] text-fg-3">Voting is free and is never a purchase.</p>
      </div>

      <RequestList />

      <section className="mt-20 grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="font-display text-[27px] leading-[1] md:text-[36px]">Start a request</h2>
          <p className="mt-4 max-w-md text-fg-2">Similar requests may be merged after review so demand isn&apos;t split. Don&apos;t include anyone&apos;s personal details.</p>
          <div className="mt-6"><Pill href="/organise" variant="ghost">I&apos;m an organiser</Pill></div>
        </div>
        <RequestForm />
      </section>
    </div>
  );
}
