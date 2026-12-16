"use client";

/** Events from the database (built-in ones included), with the copy in the website code used until it loads or if it can't. */
import { createContext, useContext, useEffect, useState } from "react";
import { DbEvent, EVENTS, EventItem, mergeEvents } from "@/lib/data";
import { supabase } from "@/lib/supabase";

const EventsCtx = createContext<{ events: EventItem[]; ready: boolean }>({ events: EVENTS, ready: false });

export function EventsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState({ events: EVENTS, ready: false });
  useEffect(() => {
    supabase.rpc("public_events").then(({ data }) => {
      setState({ events: mergeEvents((data as DbEvent[] | null) ?? []), ready: true });
    }, () => setState((s) => ({ ...s, ready: true })));
  }, []);
  return <EventsCtx.Provider value={state}>{children}</EventsCtx.Provider>;
}

export const useEvents = () => useContext(EventsCtx).events;
/** false until the events from the database have arrived */
export const useEventsReady = () => useContext(EventsCtx).ready;

/** One event by slug; `ready` is false while dashboard events are still loading. */
export function useEvent(slug?: string) {
  const { events, ready } = useContext(EventsCtx);
  const event = slug ? events.find((e) => e.slug === slug) : undefined;
  return { event, ready: ready || !!event };
}
