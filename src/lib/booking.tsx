"use client";

/**
 * Client-side booking draft for the UI build.
 * NOTE: this is display state only. Seat holds, prices and ticket issuance
 * are authoritative on the server (Neon + Durable Objects) in the real flow.
 */
import { createContext, useContext, useEffect, useState } from "react";

export type BookingDraft = {
  eventSlug: string;
  performance: string; // ISO
  seats: { id: string; tierId: string; pricePence: number }[];
  gaQty?: { tierId: string; qty: number; pricePence: number }[];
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
