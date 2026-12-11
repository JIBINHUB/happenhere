"use client";

/** Built-in events plus the ones the owner put on sale in the dashboard (loaded from Supabase once per visit). */
import { createContext, useContext, useEffect, useState } from "react";
import { DbEvent, EVENTS, EventItem, dbToEvent } from "@/lib/data";
import { supabase } from "@/lib/supabase";

const EventsCtx = createContext<{ events: EventItem[]; ready: boolean }>({ events: EVENTS, ready: false });

export function EventsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState({ events: EVENTS, ready: false });
  useEffect(() => {
    supabase.rpc("public_events").then(({ data }) => {
      const extra = ((data as DbEvent[] | null) ?? []).filter((d) => !EVENTS.some((e) => e.slug === d.slug)).map(dbToEvent);
      setState({ events: [...EVENTS, ...extra], ready: true });
    }, () => setState((s) => ({ ...s, ready: true })));
  }, []);
  return <EventsCtx.Provider value={state}>{children}</EventsCtx.Provider>;
}

export const useEvents = () => useContext(EventsCtx).events;

/** One event by slug; `ready` is false while dashboard events are still loading. */
export function useEvent(slug?: string) {
  const { events, ready } = useContext(EventsCtx);
  const event = slug ? events.find((e) => e.slug === slug) : undefined;
  return { event, ready: ready || !!event };
}
