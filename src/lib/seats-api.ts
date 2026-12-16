import { supabase } from "@/lib/supabase";
import { call } from "@/lib/admin-api";

/** Seats that are sold or held by someone else for this performance. */
export async function fetchTaken(slug: string, performance: string): Promise<Set<string>> {
  const { data, error } = await supabase.rpc("taken_seats", { p_slug: slug, p_perf: performance });
  if (error) throw error;
  return new Set((data as string[] | null) ?? []);
}

/** How long a seat hold lasts (the database decides; this is only for the first paint of the timer). */
export const HOLD_SECONDS = 3 * 60;

/** Live seat changes: sold or held seats, and seats the owner opened up again. This visitor's own hold stays open to them. */
export async function fetchOverrides(slug: string, performance: string, token: string): Promise<{ sold: Set<string>; open: Set<string> }> {
  const { data, error } = await supabase.rpc("seat_states", { p_slug: slug, p_perf: performance, p_token: token });
  if (error) throw error;
  const rows = (data as { seat_id: string; state: string }[] | null) ?? [];
  return { sold: new Set(rows.filter((r) => r.state === "sold").map((r) => r.seat_id)), open: new Set(rows.filter((r) => r.state === "open").map((r) => r.seat_id)) };
}

/**
 * Hold seats for this visitor for 3 minutes; their earlier hold is let go first.
 * Returns the seats someone else already has (empty = all held) and when the hold ends, timed by the database clock.
 */
export async function holdSeats(slug: string, performance: string, seats: string[], token: string): Promise<{ taken: string[]; heldUntil: number }> {
  const { data, error } = await supabase.rpc("hold_seats_v2", { p_slug: slug, p_perf: performance, p_seats: seats, p_token: token });
  if (error) throw error;
  const r = (data as { taken: string[] | null; seconds: number } | null) ?? { taken: [], seconds: 0 };
  return { taken: r.taken ?? [], heldUntil: Date.now() + r.seconds * 1000 };
}

/** Let go of this visitor's seat hold now. */
export async function releaseHold(token: string) {
  await supabase.rpc("release_hold", { p_token: token });
}

export async function confirmBooking(b: {
  ref: string; slug: string; performance: string; seats: string[]; quantity: number;
  label: string; totalPence: number; name: string; email: string; token?: string;
}) {
  const { error } = await supabase.rpc("confirm_booking", {
    p_ref: b.ref, p_slug: b.slug, p_perf: b.performance, p_seats: b.seats, p_quantity: b.quantity,
    p_label: b.label, p_total_pence: b.totalPence, p_name: b.name, p_email: b.email, p_token: b.token ?? null,
  });
  if (error) throw error;
}

export type EventSales = { tickets: number; revenue: number; orders: number; sold_seats: number; daily: number[] };

export async function fetchSales(slug: string): Promise<EventSales> {
  const { data, error } = await supabase.rpc("event_sales", { p_slug: slug });
  if (error) throw error;
  return data as EventSales;
}

/** A customer cancels their own booking: they prove it's theirs with the email they booked with. */
export const customerCancelBooking = (ref: string, email: string) =>
  call<{ ok: true }>("customer_cancel_booking", { p_ref: ref, p_email: email });
