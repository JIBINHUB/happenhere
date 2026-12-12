"use client";

import Link from "next/link";
import { fmtDate, fmtTime, gbp } from "@/lib/data";
import { useEvents } from "@/lib/events";
import { useBooking } from "@/lib/booking";
import { Photo, Pill } from "@/components/ui";

export default function MyTickets() {
  const { tickets } = useBooking();
  const events = useEvents();
  return (
    <div className="mx-auto max-w-[760px] px-5 pt-10">
      <p className="label mb-3">Account</p>
      <h1 className="font-display text-[33px] leading-[1.05] md:text-[47px]">My <span className="accent text-[1.1em]">tickets</span></h1>
      {tickets.length === 0 ? (
        <div className="mt-12 rounded-[22px] border border-hair p-10 text-center">
          <p className="text-[18px] font-medium">No tickets yet.</p>
          <p className="mt-2 text-fg-2">Once you book, your QR tickets live here.</p>
          <div className="mt-6 flex justify-center gap-2 sm:gap-3">
            <Pill href="/discover" className="whitespace-nowrap !px-4 !text-[14px] sm:!px-6 sm:!text-[15px]">Find an event</Pill>
            <Pill href="/tickets/BX-2026-001234" variant="ghost" className="whitespace-nowrap !px-4 !text-[14px] sm:!px-6 sm:!text-[15px]">Preview a ticket</Pill>
          </div>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {tickets.map((t) => {
            const e = events.find((x) => x.slug === t.eventSlug);
            if (!e) return null;
            return (
              <li key={t.ref}>
                <Link href={`/tickets/${t.ref}`} className="flex items-center gap-4 rounded-[22px] bg-tint p-4 transition-colors hover:bg-tint">
                  <Photo id={e.thumb ?? e.cover} alt="" w={200} h={200} className="h-20 w-20 rounded-[22px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[17px] font-semibold tracking-[-0.02em]">{e.title} {e.subtitle}</p>
                    <p className="num mt-1 text-[12.5px] text-fg-2">{fmtDate(t.performance)} · {fmtTime(t.performance)}</p>
                    <p className="num mt-1 text-[12px] text-fg-3">{t.ref} · {t.seats.join(", ") || t.label}</p>
                  </div>
                  <span className="num rounded-[18px] border border-hair px-3 py-1.5 text-[13px]">{gbp(t.totalPence)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {/* Way in for organisers: their dashboard shows their event, seats and every ticket sold */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-hair p-5">
        <div>
          <p className="text-[16px] font-semibold">Running an event?</p>
          <p className="mt-1 text-[13.5px] text-fg-2">Organisers log in here to see their event, seats and customers.</p>
        </div>
        <Pill href="/organise/dashboard" variant="white" className="whitespace-nowrap">Organiser login</Pill>
      </div>
    </div>
  );
}
