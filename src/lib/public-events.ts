import { DbEvent, EVENTS, EventItem, dbToEvent } from "@/lib/data";
import { supabase } from "@/lib/supabase";

/** Every event customers can see (hidden ones are left out by the database), newest data first. Falls back to the code copy. */
export async function publicEvents(): Promise<EventItem[]> {
  try {
    const { data, error } = await supabase.rpc("public_events");
    if (!error && data) {
      const all = data as DbEvent[];
      const list = all.filter((d) => !d.removed).map(dbToEvent);
      if (list.length) return list;
      const removed = new Set(all.map((d) => d.slug));
      return EVENTS.filter((e) => !removed.has(e.slug));
    }
  } catch { /* database unreachable */ }
  return EVENTS;
}
