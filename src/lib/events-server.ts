import { DbEvent, EventItem, dbToEvent, getEvent } from "@/lib/data";
import { supabase } from "@/lib/supabase";

/** A built-in event, or one the owner put on sale in the dashboard. */
export async function findEvent(slug: string): Promise<EventItem | undefined> {
  const built = getEvent(slug);
  if (built) return built;
  const { data } = await supabase.rpc("public_events");
  const row = ((data as DbEvent[] | null) ?? []).find((d) => d.slug === slug);
  return row ? dbToEvent(row) : undefined;
}
