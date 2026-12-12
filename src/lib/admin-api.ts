import { supabase } from "@/lib/supabase";
import type { DbEvent } from "@/lib/data";

/** Owner dashboard calls. Every function checks the PIN inside Supabase; nothing here is trusted by itself. */
export type ApiError = "pin" | "session" | "locked" | "invalid" | "taken" | "password" | "blocked" | "network";
export type AdminError = ApiError;
export type Res<T> = { ok: true; data: T } | { ok: false; error: ApiError; message?: string };

export async function call<T>(fn: string, args: Record<string, unknown>): Promise<Res<T>> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: "network", message: error.message };
  if (data && typeof data === "object" && "error" in data) return { ok: false, error: (data as { error: ApiError }).error, message: (data as { message?: string }).message };
  return { ok: true, data: data as T };
}

export type Booking = {
  ref: string; event_slug: string; performance: string; seats: string[]; quantity: number;
  label: string; total_pence: number; name: string; email: string; created_at: string;
};
export type SeatRow = { seat_id: string; status: "held" | "sold" | null; owner_open: boolean; booking_ref: string | null; held_until: string | null; name: string | null; email: string | null };
export type Organiser = { id: string; name: string; company: string; email: string; phone: string; status: "pending" | "approved" | "blocked"; created_at: string };
export type SeatState = "sold" | "open" | "reset";
export type Grant = { organiser_id: string; slug: string };

export const adminLogin = (pin: string) => call<{ ok: true }>("admin_login", { p_pin: pin });
export const adminOverview = (pin: string) => call<{ events: DbEvent[]; bookings: Booking[]; organisers: Organiser[]; grants: Grant[] }>("admin_overview", { p_pin: pin });
export const adminSaveEvent = (pin: string, event: DbEvent) => call<{ ok: true }>("admin_save_event", { p_pin: pin, p_event: event });
export const adminDeleteEvent = (pin: string, slug: string) => call<{ ok: true }>("admin_delete_event", { p_pin: pin, p_slug: slug });
export const adminSeats = (pin: string, slug: string, performance: string) => call<{ seats: SeatRow[] }>("admin_seats", { p_pin: pin, p_slug: slug, p_perf: performance });
export const adminSetSeats = (pin: string, slug: string, performance: string, seats: string[], state: SeatState) =>
  call<{ ok: true }>("admin_set_seats", { p_pin: pin, p_slug: slug, p_perf: performance, p_seats: seats, p_state: state });
export const adminSetOrganiser = (pin: string, id: string, status: Organiser["status"]) => call<{ ok: true }>("admin_set_organiser", { p_pin: pin, p_id: id, p_status: status });
export const adminResetPassword = (pin: string, id: string, password: string) => call<{ ok: true }>("admin_reset_password", { p_pin: pin, p_id: id, p_password: password });
export type StorageInfo = { db_bytes: number; tables: { name: string; bytes: number; rows: number }[] };
export const adminStorage = (pin: string) => call<StorageInfo>("admin_storage", { p_pin: pin });
export const adminCreateOrganiser = (pin: string, f: { login: string; name: string; company: string; password: string }) =>
  call<{ ok: true; id: string }>("admin_create_organiser", { p_pin: pin, p_login: f.login, p_name: f.name, p_company: f.company, p_password: f.password });
export const adminGrantEvent = (pin: string, id: string, slug: string, on: boolean) => call<{ ok: true }>("admin_grant_event", { p_pin: pin, p_id: id, p_slug: slug, p_on: on });
export const adminDeleteOrganiser = (pin: string, id: string) => call<{ ok: true }>("admin_delete_organiser", { p_pin: pin, p_id: id });
