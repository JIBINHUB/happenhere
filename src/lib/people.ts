import { EventItem } from "@/lib/data";
import { STARS, type Artist } from "@/lib/artists";

/** "Magician Samraj" → "magician-samraj"; "Devon Star Limited" → "devon-star-limited" */
export const toSlug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

export type Performer = { slug: string; name: string; role?: string; photo?: string; bio?: string; events: EventItem[] };
export type Organiser = { slug: string; name: string; avatar?: string; verified: boolean; bio?: string; events: EventItem[] };
export type Town = { slug: string; name: string; events: EventItem[] };

/**
 * Stars and organisers whose Brittix page stays up for good, even when none of their events is on sale
 * (or an event is deleted), so searches for their names keep finding Brittix. Add a line to keep someone.
 */
export const KEEP_PERFORMERS: { name: string; role: string; photo: string; bio: string }[] = [
  { name: "Magician Samraj", role: "Magician", photo: "/events/magic-star-night/lineup-samraj.jpg", bio: "Magician Samraj, the master of illusions, brings his magic show to UK audiences." },
  { name: "Anwar Sadath", role: "Playback singer", photo: "/events/magic-star-night/lineup-anwar.jpg", bio: "Playback singer Anwar Sadath performs live for UK audiences." },
  { name: "Soniya", role: "Idea Star Singer winner", photo: "/events/magic-star-night/lineup-soniya.jpg", bio: "Soniya, Idea Star Singer winner, sings live for UK audiences." },
];
export const KEEP_ORGANISERS: { name: string; bio: string }[] = [
  { name: "Devon Star Limited", bio: "Devon Star Limited brings family entertainment shows to the South West of England, in association with Mallu S Wheels UK." },
];

const byDate = (a: EventItem, b: EventItem) => a.startsAt.localeCompare(b.startsAt);

/** Everyone in any public event's line-up, each with their shows */
export function performers(events: EventItem[]): Performer[] {
  const map = new Map<string, Performer>(KEEP_PERFORMERS.map((k) => [toSlug(k.name), { slug: toSlug(k.name), ...k, events: [] }]));
  for (const e of events) for (const a of e.lineup ?? []) {
    const slug = toSlug(a.name);
    if (!slug) continue;
    const p = map.get(slug) ?? { slug, name: a.name, role: a.role, photo: a.photo, events: [] };
    p.role ??= a.role; p.photo ??= a.photo;
    if (!p.events.includes(e)) p.events.push(e);
    map.set(slug, p);
  }
  return [...map.values()].map((p) => ({ ...p, events: p.events.sort(byDate) }));
}

/** Every organiser of a public event, each with their events */
export function organisers(events: EventItem[]): Organiser[] {
  const map = new Map<string, Organiser>(KEEP_ORGANISERS.map((k) => [toSlug(k.name), { slug: toSlug(k.name), ...k, verified: true, events: [] }]));
  for (const e of events) {
    const slug = toSlug(e.host.name);
    if (!slug) continue;
    const o = map.get(slug) ?? { slug, name: e.host.name, avatar: e.host.avatar, verified: e.host.verified, events: [] };
    o.avatar ??= e.host.avatar;
    o.events.push(e);
    map.set(slug, o);
  }
  return [...map.values()].map((o) => ({ ...o, events: o.events.sort(byDate) }));
}

/** Every town with public events */
export function towns(events: EventItem[]): Town[] {
  const map = new Map<string, Town>();
  for (const e of events) {
    const slug = toSlug(e.city);
    const t = map.get(slug) ?? { slug, name: e.city, events: [] };
    t.events.push(e);
    map.set(slug, t);
  }
  return [...map.values()].map((t) => ({ ...t, events: t.events.sort(byDate) })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Big-name UK tours from the home page row ("Artists on tour in the UK"), sold elsewhere */
export const tourArtists = (): (Artist & { slug: string })[] => STARS.map((a) => ({ ...a, slug: toSlug(a.name) }));
