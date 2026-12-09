import type { Metadata } from "next";
import { EVENTS, PHOTOS, REQUESTS, fmtDate, gbp } from "@/lib/data";
import { GlowLine } from "@/components/charts";
import { DemoBadge, MonoPill, Photo, Pill } from "@/components/ui";
import { SoonButton } from "@/components/soon-button";
import { ISun, ISpark } from "@/components/icons";

export const metadata: Metadata = { title: "Sell tickets", description: "Sell general admission and reserved-seat tickets with zero initial Brittix platform commission." };

export default function Organise() {
  const ev = EVENTS[0];
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8">
      <section className="grid grid-cols-1 gap-10 md:grid-cols-[1.1fr_minmax(0,1fr)] md:items-end">
        <div>
          <p className="label mb-3">Organise &amp; sell tickets</p>
          <h1 className="font-display text-[33px] leading-[1.06] md:text-[59px]">
            Keep what you sell. <span className="accent text-[1.1em]">0% platform fee.</span>
          </h1>
        </div>
        <div>
          <p className="max-w-md text-[16px] leading-relaxed text-fg-2">
            Reserved seating with a visual seat map, general admission, early bird, VIP and group tickets. Payouts through Stripe once you&apos;re verified. Card processing fees still apply.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <SoonButton variant="white" size="lg">Start selling</SoonButton>
            <Pill variant="ghost" size="lg" href="/make-it-happen">See community demand</Pill>
          </div>
        </div>
      </section>

      {/* Dashboard preview */}
      <section className="mt-16">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[20px] font-semibold tracking-[-0.03em]">Dashboard preview</h2>
          <DemoBadge />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Sales card – Spend style */}
          <div className="on-photo relative isolate overflow-hidden rounded-[22px] bg-flame p-7 lg:col-span-2">
            <div className="blob blob-flame -z-10 !inset-[10%_-20%_-30%_20%]" />
            <p className="text-center text-[14px] font-medium text-fg/90">{ev.title} · Ticket sales</p>
            <div className="mt-10 flex items-end justify-between gap-4">
              <p className="max-w-[50%] text-[22px] font-medium leading-[1.12] tracking-[-0.02em]">
                <span className="num">£8,412</span> sold. <span className="num">112</span> seats to go.
              </p>
              <p className="font-display text-[41px] leading-[1.05] md:text-[53px]"><span className="accent text-[1.15em] !text-fg">Sales</span></p>
            </div>
            <div className="mt-6 max-w-[560px]"><GlowLine points={[4, 9, 7, 14, 18, 16, 26, 31, 29, 40]} dashed={[3, 6, 8, 10, 13, 15, 18, 21, 23, 26]} label="Fri · £1,240" /></div>
          </div>

          {/* Sell-through – Japan Trip card */}
          <div className="flex flex-col gap-3">
            <div className="flex h-[76px] items-center justify-between rounded-[22px] bg-flame pl-6 pr-3">
              <span className="flex items-center gap-3 text-[18px] font-medium tracking-[-0.02em]">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[13px] font-semibold text-flame">£</span>
                Next payout
              </span>
              <MonoPill tone="flame">£2,980.40</MonoPill>
            </div>
            <div className="relative flex-1 overflow-hidden rounded-[22px] card text-fg">
              <div className="flex items-center justify-between border-b border-hair p-6">
                <p className="text-[20px] font-semibold tracking-[-0.03em]">Sell-through</p>
                <MonoPill tone="light">240 seats</MonoPill>
              </div>
              <div className="relative grid h-[220px] place-items-center">
                <div className="absolute h-40 w-40 rounded-full bg-flame" />
                <div className="relative text-center">
                  <p className="num text-[52px] font-semibold leading-none text-white">68%</p>
                  <p className="label mt-2 !text-white">Sold</p>
                </div>
              </div>
              <div className="flex items-center gap-4 border-t border-hair p-4">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-tint"><ISpark size={18} /></span>
                <div>
                  <p className="label text-fg-3">Doors open</p>
                  <p className="text-[15px] font-medium">{fmtDate(ev.startsAt, { weekday: "long", day: "numeric", month: "long" })} · 17:30</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Check-in strip – Day 14/30 style */}
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.3fr]">
          <div className="relative overflow-hidden rounded-[22px] card p-6">
            <p className="text-[15px] font-medium">Check-ins</p>
            <div className="mt-6 grid grid-cols-10 gap-1.5" aria-hidden>
              {Array.from({ length: 40 }).map((_, i) => (
                <span key={i} className={`aspect-square rounded-full ${i < 27 ? "bg-flame" : "border-2 border-white/55 bg-white/15"}`} />
              ))}
            </div>
            <p className="mb-5 mt-3 flex gap-4 text-[12px] text-fg-2">
              <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-flame" /> Scanned</span>
              <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-white/55 bg-white/15" /> Still to arrive</span>
            </p>
            <div className="flex items-center justify-between">
              <span className="icon-chip grid h-12 w-12 place-items-center rounded-[14px]"><ISun size={20} /></span>
              <div className="text-center">
                <p className="label">Scanned</p>
                <p className="num mt-1 text-[18px]">163 / 240</p>
              </div>
              <MonoPill tone="track">On track</MonoPill>
            </div>
          </div>

          <div className="rounded-[22px] border border-hair p-6">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-medium">Your events</p>
              <SoonButton variant="dark" className="!h-9 !px-4 text-[13px]">New event</SoonButton>
            </div>
            <ul className="mt-4 divide-y divide-white/8">
              {EVENTS.slice(0, 4).map((e, i) => (
                <li key={e.slug} className="flex items-center gap-4 py-3">
                  <Photo id={e.thumb ?? e.cover} alt="" w={120} h={120} className="h-12 w-12 rounded-[22px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px]">{e.title} {e.subtitle}</p>
                    <p className="num text-[12px] text-fg-3">{fmtDate(e.startsAt)} · {e.city}</p>
                  </div>
                  <span className="num hidden text-[13px] text-fg-2 sm:block">{gbp([841200, 312000, 98000, 21000][i])}</span>
                  <span className={`label rounded-[22px] px-2.5 py-1 text-[10px] ${i === 3 ? "bg-white/8" : "bg-track text-track-fg"}`}>{i === 3 ? "Draft" : "On sale"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Demand for organisers */}
      <section className="mt-16 grid grid-cols-1 items-center gap-8 md:grid-cols-2">
        <div className="on-photo relative isolate aspect-[4/3] overflow-hidden rounded-[22px]">
          <Photo id={PHOTOS.crowd2} alt="" w={1200} className="absolute inset-0 -z-10 h-full w-full" />
          <div className="absolute inset-0 -z-10 bg-black/45" />
          <div className="absolute bottom-6 left-6 right-6 space-y-2">
            {REQUESTS.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-[22px] bg-black/55 py-2 pl-4 pr-2 ">
                <span className="truncate text-[14px]">{r.title}</span>
                <MonoPill tone="dark" className="!h-8">{r.interested} in</MonoPill>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="label mb-3">For organisers</p>
          <h2 className="font-display text-[27px] leading-[1] md:text-[38px]">Book acts people already asked for.</h2>
          <p className="mt-4 max-w-md text-fg-2">See aggregated, anonymous demand by city, date and budget. Send a proposal with your venue, price and minimum sales — the community compares and votes.</p>
          <div className="mt-6"><Pill href="/make-it-happen" variant="flame">Browse requests</Pill></div>
        </div>
      </section>
    </div>
  );
}
