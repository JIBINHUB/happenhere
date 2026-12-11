"use client";

/**
 * Client-side booking draft for the UI build.
 * Seat holds and bookings are made in Supabase (src/lib/seats-api.ts); this keeps the draft
 * and the visitor's own tickets in the browser.
 */
import { createContext, useContext, useEffect, useState } from "react";

export type BookingDraft = {
  eventSlug: string;
  performance: string; // ISO
  seats: { id: string; tierId: string; pricePence: number }[];
  gaQty?: { tierId: string; qty: number; pricePence: number }[];
  /** Supabase hold for the chosen seats (8 minutes). */
  holdToken?: string;
  heldUntil?: number;
};

export type IssuedTicket = {
  ref: string;
  eventSlug: string;
  performance: string;
  seats: string[];
  label: string;
  totalPence: number;
  name?: string;
};

type Ctx = {
  draft: BookingDraft | null;
  setDraft: (d: BookingDraft | null) => void;
  tickets: IssuedTicket[];
  addTicket: (t: IssuedTicket) => void;
};

const BookingCtx = createContext<Ctx | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraftState] = useState<BookingDraft | null>(null);
  const [tickets, setTickets] = useState<IssuedTicket[]>([]);

  useEffect(() => {
    setDraftState(load("hh.draft", null));
    setTickets(load("hh.tickets", []));
  }, []);

  const setDraft = (d: BookingDraft | null) => {
    setDraftState(d);
    save("hh.draft", d);
  };
  const addTicket = (t: IssuedTicket) => {
    setTickets((prev) => {
      const next = [t, ...prev.filter((p) => p.ref !== t.ref)];
      save("hh.tickets", next);
      return next;
    });
  };

  return <BookingCtx.Provider value={{ draft, setDraft, tickets, addTicket }}>{children}</BookingCtx.Provider>;
}

export function useBooking() {
  const ctx = useContext(BookingCtx);
  if (!ctx) throw new Error("useBooking must be used inside BookingProvider");
  return ctx;
}
