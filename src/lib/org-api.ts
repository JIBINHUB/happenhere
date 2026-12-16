import type { DbEvent } from "@/lib/data";
import { Booking, Organiser, SeatRow, SeatState, call, Perm, type ScanResult, type ScanStats } from "@/lib/admin-api";

/** Organiser dashboard calls. The login token is checked inside Supabase, which only returns the organiser's own events. */
type Session = { token: string; organiser: Organiser };

export const orgSignup = (f: { name: string; company: string; email: string; phone: string; password: string }) =>
  call<Session>("org_signup", { p_name: f.name, p_company: f.company, p_email: f.email, p_phone: f.phone, p_password: f.password });
export const orgLogin = (email: string, password: string) => call<Session>("org_login", { p_email: email, p_password: password });
export const orgLogout = (token: string) => call<{ ok: true }>("org_logout", { p_token: token });
export const orgMe = (token: string) => call<{ organiser: Organiser }>("org_me", { p_token: token });
export const orgOverview = (token: string) => call<{ events: DbEvent[]; access: Record<string, Perm[]>; granted: string[]; bookings: Booking[] }>("org_overview", { p_token: token });
export const orgSaveEvent = (token: string, event: DbEvent) => call<{ ok: true }>("org_save_event", { p_token: token, p_event: event });
export const orgDeleteEvent = (token: string, slug: string) => call<{ ok: true }>("org_delete_event", { p_token: token, p_slug: slug });
export const orgSeats = (token: string, slug: string, performance: string) => call<{ seats: SeatRow[] }>("org_seats", { p_token: token, p_slug: slug, p_perf: performance });
export const orgSetSeats = (token: string, slug: string, performance: string, seats: string[], state: SeatState) =>
  call<{ ok: true; changed: string[]; skipped: string[] }>("org_set_seats", { p_token: token, p_slug: slug, p_perf: performance, p_seats: seats, p_state: state });
export const orgChangePassword = (token: string, oldPassword: string, newPassword: string) =>
  call<{ ok: true }>("org_change_password", { p_token: token, p_old: oldPassword, p_new: newPassword });
export const orgLogoutAll = (token: string) => call<{ ok: true }>("org_logout_all", { p_token: token });
export const orgUpdateProgramme = (token: string, slug: string, patch: object) => call<{ ok: true }>("org_update_programme", { p_token: token, p_slug: slug, p_patch: patch });

export const orgScan = (token: string, slug: string, code: string) => call<ScanResult>("org_scan", { p_token: token, p_slug: slug, p_code: code });
export const orgScanStats = (token: string, slug: string) => call<ScanStats>("org_scan_stats", { p_token: token, p_slug: slug });
