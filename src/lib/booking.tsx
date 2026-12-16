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
  /** Supabase hold for the chosen seats (3 minutes). */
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
  /** set when the customer cancelled this booking */
  cancelled?: boolean;
};

type Ctx = {
  draft: BookingDraft | null;
  setDraft: (d: BookingDraft | null) => void;
  tickets: IssuedTicket[];
  addTicket: (t: IssuedTicket) => void;
  markCancelled: (ref: string) => void;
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

function loadKept(): IssuedTicket[] {
  try {
    return JSON.parse(localStorage.getItem("bx.tickets") ?? "[]") as IssuedTicket[];
  } catch {
    return [];
  }
}
function keep(t: IssuedTicket[]) {
  try {
    localStorage.setItem("bx.tickets", JSON.stringify(t));
  } catch {}
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraftState] = useState<BookingDraft | null>(null);
  const [tickets, setTickets] = useState<IssuedTicket[]>([]);

  useEffect(() => {
    setDraftState(load("hh.draft", null));
    // tickets are kept on this device (they used to vanish when the tab closed); bring over any from this tab
    const kept = loadKept();
    const tab = load<IssuedTicket[]>("hh.tickets", []);
    const all = [...tab, ...kept.filter((k) => !tab.some((t) => t.ref === k.ref))];
    setTickets(all);
    keep(all);
  }, []);

  const setDraft = (d: BookingDraft | null) => {
    setDraftState(d);
    save("hh.draft", d);
  };
  const addTicket = (t: IssuedTicket) => {
    setTickets((prev) => {
      const next = [t, ...prev.filter((p) => p.ref !== t.ref)];
      save("hh.tickets", next);
      keep(next);
      return next;
    });
  };

  const markCancelled = (ref: string) => {
    setTickets((prev) => {
      const next = prev.map((p) => (p.ref === ref ? { ...p, cancelled: true } : p));
      save("hh.tickets", next);
      keep(next);
      return next;
    });
  };

  return <BookingCtx.Provider value={{ draft, setDraft, tickets, addTicket, markCancelled }}>{children}</BookingCtx.Provider>;
}

/**
 * One hold token for the whole visit (this browser tab), so choosing seats again replaces the
 * visitor's earlier hold instead of locking their first seats. A new one starts after each booking.
 */
export function holdToken(): string {
  try {
    let t = sessionStorage.getItem("bx.holdToken");
    if (!t) { t = crypto.randomUUID(); sessionStorage.setItem("bx.holdToken", t); }
    return t;
  } catch {
    return crypto.randomUUID();
  }
}
export function newHoldToken() {
  try { sessionStorage.removeItem("bx.holdToken"); } catch {}
}

export function useBooking() {
  const ctx = useContext(BookingCtx);
  if (!ctx) throw new Error("useBooking must be used inside BookingProvider");
  return ctx;
}
