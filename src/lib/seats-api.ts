import { supabase } from "@/lib/supabase";

/** Seats that are sold or held by someone else for this performance. */
export async function fetchTaken(slug: string, performance: string): Promise<Set<string>> {
  const { data, error } = await supabase.rpc("taken_seats", { p_slug: slug, p_perf: performance });
  if (error) throw error;
  return new Set((data as string[] | null) ?? []);
}

/** Hold seats for 8 minutes. Returns the seats someone else already has (empty means all held). */
/** Live seat changes: sold or held seats, and seats the owner opened up again. */
export async function fetchOverrides(slug: string, performance: string): Promise<{ sold: Set<string>; open: Set<string> }> {
  const { data, error } = await supabase.rpc("seat_overrides", { p_slug: slug, p_perf: performance });
  if (error) throw error;
  const rows = (data as { seat_id: string; state: string }[] | null) ?? [];
  return { sold: new Set(rows.filter((r) => r.state === "sold").map((r) => r.seat_id)), open: new Set(rows.filter((r) => r.state === "open").map((r) => r.seat_id)) };
}

export async function holdSeats(slug: string, performance: string, seats: string[], token: string): Promise<string[]> {
  const { data, error } = await supabase.rpc("hold_seats", { p_slug: slug, p_perf: performance, p_seats: seats, p_token: token });
  if (error) throw error;
  return (data as string[] | null) ?? [];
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
