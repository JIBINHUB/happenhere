"use client";

import { useEffect, useMemo, useState } from "react";
import { EventItem, buildLayout, fmtDate, gbp } from "@/lib/data";
import { EventSales, fetchSales } from "@/lib/seats-api";
import { GlowLine } from "@/components/charts";
import { MonoPill } from "@/components/ui";
import { ISpark } from "@/components/icons";

/** Live figures for one event from Supabase, refreshed every 30 seconds. */
function useSales(slug: string) {
  const [sales, setSales] = useState<EventSales | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => fetchSales(slug).then((s) => live && setSales(s)).catch(() => {});
    load();
    const id = setInterval(load, 30000);
    return () => { live = false; clearInterval(id); };
  }, [slug]);
  return sales;
}

export function LiveRevenue({ slug }: { slug: string }) {
  const sales = useSales(slug);
  return <>{sales ? (sales.revenue ? gbp(sales.revenue) : "£0") : "…"}</>;
}

export function LiveSales({ ev }: { ev: EventItem }) {
  const sales = useSales(ev.slug);
  // Seats on the venue plan, and those the organiser had already sold before Brittix
  const { capacity, presold } = useMemo(() => {
    let capacity = 0, presold = 0;
    for (const sec of buildLayout(ev.seatPlan, ev)) for (const r of sec.rows) for (const s of r.seats) if (s && !s.hidden) { capacity++; if (s.state !== "available") presold++; }
    return { capacity, presold };
  }, [ev.seatPlan]);
  const revenue = sales?.revenue ?? 0;
  const soldHere = sales?.sold_seats ?? 0;
  const toGo = Math.max(0, capacity - presold - soldHere);
  const pct = capacity ? Math.round(((capacity - toGo) / capacity) * 100) : 0;
  // Cumulative takings over the last 10 days
  const daily = sales?.daily ?? Array(10).fill(0);
  const cumulative = daily.reduce<number[]>((acc, d) => [...acc, (acc[acc.length - 1] ?? 0) + d / 100], []);
  const points = cumulative.map((v) => v + 1);
  const today = daily[daily.length - 1] ?? 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="on-photo relative isolate overflow-hidden rounded-[22px] bg-flame p-7 lg:col-span-2">
        <div className="blob blob-flame -z-10 !inset-[10%_-20%_-30%_20%]" />
        <p className="flex items-center justify-center gap-2 text-center text-[14px] font-medium text-fg/90">
          {ev.title} · Ticket sales
          <span className="label flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-[10px]"><span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />Live</span>
        </p>
        <div className="mt-10 flex items-end justify-between gap-4">
          <p className="max-w-[50%] text-[22px] font-medium leading-[1.12] tracking-[-0.02em]">
            <span className="num">{sales ? (revenue ? gbp(revenue) : "£0") : "…"}</span> sold. <span className="num">{toGo}</span> seats to go.
          </p>
          <p className="font-display text-[41px] leading-[1.05] md:text-[53px]"><span className="accent text-[1.15em] !text-fg">Sales</span></p>
        </div>
        <div className="mt-6 max-w-[560px]"><GlowLine points={points} label={`Today · ${today ? gbp(today) : "£0"}`} /></div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex h-[76px] items-center justify-between rounded-[22px] bg-flame pl-6 pr-3">
          <span className="flex items-center gap-3 text-[18px] font-medium tracking-[-0.02em]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[13px] font-semibold text-flame">£</span>
            Next payout
          </span>
          <MonoPill tone="flame">{sales ? (revenue ? gbp(revenue) : "£0") : "…"}</MonoPill>
        </div>
        <div className="relative flex-1 overflow-hidden rounded-[22px] card text-fg">
          <div className="flex items-center justify-between border-b border-hair p-6">
            <p className="text-[20px] font-semibold tracking-[-0.03em]">Sell-through</p>
            <MonoPill tone="light">{capacity} seats</MonoPill>
          </div>
          <div className="relative grid h-[220px] place-items-center">
            <div className="absolute h-40 w-40 rounded-full bg-flame" />
            <div className="relative text-center">
              <p className="num text-[52px] font-semibold leading-none text-white">{pct}%</p>
              <p className="label mt-2 !text-white">Sold</p>
            </div>
          </div>
          <div className="flex items-center gap-4 border-t border-hair p-4">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-tint"><ISpark size={18} /></span>
            <div>
              <p className="label text-fg-3">{sales ? `${sales.orders} ${sales.orders === 1 ? "order" : "orders"} · ${sales.tickets} tickets on Brittix` : "Doors open"}</p>
              <p className="text-[15px] font-medium">{fmtDate(ev.startsAt, { weekday: "long", day: "numeric", month: "long" })} · 17:30</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
