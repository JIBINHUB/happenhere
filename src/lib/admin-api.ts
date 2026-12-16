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
  /** null when this login isn't allowed to see money */
  label: string; total_pence: number | null; name: string; email: string; created_at: string;
  status?: "confirmed" | "cancelled"; payment_status?: "none" | "pending" | "paid" | "refunded"; cancelled_at?: string | null;
};
export type SeatRow = { seat_id: string; status: "held" | "sold" | null; owner_open: boolean; booking_ref: string | null; held_until: string | null; name: string | null; email: string | null };
export type Organiser = { id: string; name: string; company: string; email: string; phone: string; status: "pending" | "approved" | "blocked"; created_at: string };
export type SeatState = "sold" | "open" | "reset";
export type Grant = { organiser_id: string; slug: string; perms: Perm[] };

/** What an organiser may do on an event. Always checked again inside Supabase. */
export const PERMS = [
  ["view_details", "View event details"], ["edit_details", "Edit event details"], ["view_bookings", "View bookings"],
  ["view_customers", "View customer names and emails"], ["download_attendees", "Download attendee list"], ["view_revenue", "View revenue"],
  ["manage_layout", "Manage seat arrangement"], ["edit_seats", "Add and remove available seats"], ["block_seats", "Block and unblock seats"],
  ["seat_categories", "Create seating categories"], ["change_prices", "Change ticket prices"], ["publish_layout", "Publish seat layout"],
  ["manage_staff", "Manage staff"], ["scan_tickets", "Scan QR tickets"],
] as const;
export type Perm = (typeof PERMS)[number][0];
export const PRESETS: { id: string; name: string; note: string; perms: Perm[] }[] = [
  { id: "view", name: "View only", note: "Event details and sales figures, read-only", perms: ["view_details", "view_bookings", "view_revenue"] },
  { id: "manager", name: "Event manager", note: "Bookings, attendees and seat changes", perms: ["view_details", "view_bookings", "view_customers", "download_attendees", "view_revenue", "manage_layout", "edit_seats", "block_seats", "scan_tickets"] },
  { id: "full", name: "Full event control", note: "Everything for this event, except deleting it", perms: PERMS.map((p) => p[0]) },
];
export const presetOf = (perms: Perm[]) => PRESETS.find((p) => p.perms.length === perms.length && p.perms.every((x) => perms.includes(x)))?.id ?? "custom";
export type LogEntry = { id: number; at: string; actor: string; event_slug: string | null; action: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null };

export const adminLogin = (pin: string) => call<{ ok: true }>("admin_login", { p_pin: pin });
export const adminOverview = (pin: string) => call<{ events: DbEvent[]; bookings: Booking[]; organisers: Organiser[]; grants: Grant[]; removed?: string[] }>("admin_overview", { p_pin: pin });
export const adminSaveEvent = (pin: string, event: DbEvent) => call<{ ok: true }>("admin_save_event", { p_pin: pin, p_event: event });
export const adminDeleteEvent = (pin: string, slug: string) => call<{ ok: true }>("admin_delete_event", { p_pin: pin, p_slug: slug });
export const adminSeats = (pin: string, slug: string, performance: string) => call<{ seats: SeatRow[] }>("admin_seats", { p_pin: pin, p_slug: slug, p_perf: performance });
export const adminSetSeats = (pin: string, slug: string, performance: string, seats: string[], state: SeatState) =>
  call<{ ok: true; changed: string[]; skipped: string[] }>("admin_set_seats", { p_pin: pin, p_slug: slug, p_perf: performance, p_seats: seats, p_state: state });
export const adminSetOrganiser = (pin: string, id: string, status: Organiser["status"]) => call<{ ok: true }>("admin_set_organiser", { p_pin: pin, p_id: id, p_status: status });
export const adminResetPassword = (pin: string, id: string, password: string) => call<{ ok: true }>("admin_reset_password", { p_pin: pin, p_id: id, p_password: password });
export type StorageInfo = { db_bytes: number; tables: { name: string; bytes: number; rows: number }[] };
export const adminStorage = (pin: string) => call<StorageInfo>("admin_storage", { p_pin: pin });
export const adminCreateOrganiser = (pin: string, f: { login: string; name: string; company: string; password: string }) =>
  call<{ ok: true; id: string }>("admin_create_organiser", { p_pin: pin, p_login: f.login, p_name: f.name, p_company: f.company, p_password: f.password });
export const adminGrantEvent = (pin: string, id: string, slug: string, on: boolean) => call<{ ok: true }>("admin_grant_event", { p_pin: pin, p_id: id, p_slug: slug, p_on: on });
export const adminSetAccess = (pin: string, id: string, slug: string, perms: Perm[]) => call<{ ok: true }>("admin_set_access", { p_pin: pin, p_id: id, p_slug: slug, p_perms: perms });
export const adminCancelBooking = (pin: string, ref: string) => call<{ ok: true }>("admin_cancel_booking", { p_pin: pin, p_ref: ref });
export const adminActivity = (pin: string) => call<{ log: LogEntry[] }>("admin_activity", { p_pin: pin });
export const adminDeleteOrganiser = (pin: string, id: string) => call<{ ok: true }>("admin_delete_organiser", { p_pin: pin, p_id: id });
export const adminUpdateProgramme = (pin: string, slug: string, patch: object) => call<{ ok: true }>("admin_update_programme", { p_pin: pin, p_slug: slug, p_patch: patch });
export type EventStorage = { slug: string; event_bytes: number; booking_rows: number; booking_bytes: number; seat_rows: number; seat_bytes: number };
export const adminStorageEvents = (pin: string) => call<{ events: EventStorage[] }>("admin_storage_events", { p_pin: pin });

/* ---------- Door scanning (one scanner per event) ---------- */
export type ScanResult = {
  result: "ok" | "already" | "other_event" | "cancelled" | "unknown";
  ref?: string; ticket_no?: number; quantity?: number; seat?: string; label?: string; name?: string; at?: string; event?: string;
};
export type ScanStats = { sold: number; in: number; recent: { ref: string; ticket_no: number; at: string; seat: string; name: string }[] };
export const adminScan = (pin: string, slug: string, code: string) => call<ScanResult>("admin_scan", { p_pin: pin, p_slug: slug, p_code: code });
export const adminScanStats = (pin: string, slug: string) => call<ScanStats>("admin_scan_stats", { p_pin: pin, p_slug: slug });
