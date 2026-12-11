import { supabase } from "@/lib/supabase";
import type { DbEvent } from "@/lib/data";

/** Owner dashboard calls. Every function checks the PIN inside Supabase; nothing here is trusted by itself. */
export type AdminError = "pin" | "locked" | "invalid" | "network";
type Res<T> = { ok: true; data: T } | { ok: false; error: AdminError; message?: string };

async function call<T>(fn: string, args: Record<string, unknown>): Promise<Res<T>> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: "network", message: error.message };
  if (data && typeof data === "object" && "error" in data) return { ok: false, error: (data as { error: AdminError }).error, message: (data as { message?: string }).message };
  return { ok: true, data: data as T };
}

export type Booking = {
  ref: string; event_slug: string; performance: string; seats: string[]; quantity: number;
  label: string; total_pence: number; name: string; email: string; created_at: string;
};
export type SeatRow = { seat_id: string; status: "held" | "sold" | null; owner_open: boolean; booking_ref: string | null; held_until: string | null; name: string | null; email: string | null };

export const adminLogin = (pin: string) => call<{ ok: true }>("admin_login", { p_pin: pin });
export const adminOverview = (pin: string) => call<{ events: DbEvent[]; bookings: Booking[] }>("admin_overview", { p_pin: pin });
export const adminSaveEvent = (pin: string, event: DbEvent) => call<{ ok: true }>("admin_save_event", { p_pin: pin, p_event: event });
export const adminDeleteEvent = (pin: string, slug: string) => call<{ ok: true }>("admin_delete_event", { p_pin: pin, p_slug: slug });
export const adminSeats = (pin: string, slug: string, performance: string) => call<{ seats: SeatRow[] }>("admin_seats", { p_pin: pin, p_slug: slug, p_perf: performance });
export const adminSetSeats = (pin: string, slug: string, performance: string, seats: string[], state: "sold" | "open" | "reset") =>
  call<{ ok: true }>("admin_set_seats", { p_pin: pin, p_slug: slug, p_perf: performance, p_seats: seats, p_state: state });
