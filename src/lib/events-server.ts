import { DbEvent, EventItem, dbToEvent, getEvent } from "@/lib/data";
import { supabase } from "@/lib/supabase";

/** An event from the database (built-in ones included). Falls back to the copy in the code if the database can't be reached. */
export async function findEvent(slug: string): Promise<EventItem | undefined> {
  try {
    const { data, error } = await supabase.rpc("public_events");
    if (!error) {
      const row = ((data as DbEvent[] | null) ?? []).find((d) => d.slug === slug);
      if (row) return row.removed ? undefined : dbToEvent(row);
    }
  } catch { /* database unreachable: use the code copy */ }
  return getEvent(slug);
}
