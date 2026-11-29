"use client";

import Link from "next/link";
import { fmtDate, fmtTime, gbp, getEvent } from "@/lib/data";
import { useBooking } from "@/lib/booking";
import { Photo, Pill } from "@/components/ui";

export default function MyTickets() {
  const { tickets } = useBooking();
  return (
    <div className="mx-auto max-w-[760px] px-5 pt-10">
      <p className="label mb-3">Account</p>
      <h1 className="font-display text-[44px] leading-none md:text-[64px]">My <span className="accent text-[1.1em]">tickets</span></h1>
      {tickets.length === 0 ? (
        <div className="mt-12 rounded-[36px] border border-black/[0.08] p-10 text-center">
          <p className="text-[18px] font-medium">No tickets yet.</p>
          <p className="mt-2 text-fg-2">Once you book, your QR tickets live here.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Pill href="/discover">Find an event</Pill>
            <Pill href="/tickets/HH-2026-001234" variant="ghost">Preview a ticket</Pill>
          </div>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {tickets.map((t) => {
            const e = getEvent(t.eventSlug)!;
            return (
              <li key={t.ref}>
                <Link href={`/tickets/${t.ref}`} className="flex items-center gap-4 rounded-[28px] bg-black/[0.04] p-4 transition-colors hover:bg-black/[0.05]">
                  <Photo id={e.cover} alt="" w={200} h={200} className="h-20 w-20 rounded-[20px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[17px] font-semibold tracking-[-0.02em]">{e.title} {e.subtitle}</p>
                    <p className="num mt-1 text-[12.5px] text-fg-2">{fmtDate(t.performance)} · {fmtTime(t.performance)}</p>
                    <p className="num mt-1 text-[12px] text-fg-3">{t.ref} · {t.seats.join(", ") || t.label}</p>
                  </div>
                  <span className="num rounded-[12px] border border-black/[0.08] px-3 py-1.5 text-[13px]">{gbp(t.totalPence)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
