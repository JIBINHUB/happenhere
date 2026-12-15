import { REQUESTS } from "@/lib/data";
import { organisers, performers, tourArtists, towns } from "@/lib/people";
import { publicEvents } from "@/lib/public-events";
import { SITE, abs, fullTitle, londonIso, ukPlace } from "@/lib/seo";

/** Every public page of brittix.com, for the sitemap.xml Google reads and the /sitemap page people see */
export type Entry = { loc: string; freq: string; priority: string; lastmod?: string; images?: { loc: string; title: string; caption?: string }[]; label: string; group: string; note?: string; picture?: string };

export async function siteEntries(): Promise<Entry[]> {
  const events = await publicEvents();
  const today = new Date().toISOString().slice(0, 10);
  const pages: Entry[] = [
    { loc: `${SITE}/`, freq: "daily", priority: "1.0", lastmod: today, label: "Home", group: "Start here", note: "What's on across the UK" },
    { loc: `${SITE}/discover`, freq: "daily", priority: "0.9", lastmod: today, label: "Discover events", group: "Start here", note: "Search gigs, comedy, cinema and more" },
    { loc: `${SITE}/whats-on`, freq: "daily", priority: "0.8", lastmod: today, label: "What's on near you", group: "Start here", note: "Events by UK town" },
    { loc: `${SITE}/host`, freq: "monthly", priority: "0.6", label: "Host a party", group: "Do more", note: "Free invites, RSVPs and a countdown" },
    { loc: `${SITE}/organise`, freq: "monthly", priority: "0.7", label: "Sell tickets", group: "Do more", note: "Zero initial Brittix commission" },
    { loc: `${SITE}/make-it-happen`, freq: "weekly", priority: "0.6", label: "Make it happen", group: "Do more", note: "Request and vote for events" },
    { loc: `${SITE}/privacy`, freq: "yearly", priority: "0.2", label: "Privacy & cookies", group: "Do more" },
  ];
  const evs: Entry[] = [...events]
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((e) => {
      const p = ukPlace(e);
      const pics = [...new Set([e.cover, e.thumb, e.poster].filter(Boolean) as string[])];
      return {
        loc: `${SITE}/events/${e.slug}`, freq: "daily", priority: e.onSale ? "0.9" : "0.7", lastmod: today,
        images: pics.map((src) => ({ loc: abs(src), title: `${fullTitle(e)}, ${e.venue}, ${e.city}`, caption: e.description.slice(0, 200) })),
        label: fullTitle(e), group: `${p.town} · ${p.region}`,
        note: `${londonIso(e.startsAt).slice(0, 10)} · ${e.venue}${p.postcode ? `, ${p.postcode}` : ""}${e.onSale ? "" : " · coming soon"}`,
      };
    });
  const townPages: Entry[] = towns(events).map((t) => ({
    loc: `${SITE}/whats-on/${t.slug}`, freq: "daily", priority: "0.8", lastmod: today, label: `What's on in ${t.name}`,
    group: "Towns and cities", note: `${t.events.length} ${t.events.length === 1 ? "event" : "events"} · ${ukPlace(t.events[0]).region}`,
    images: [{ loc: abs(t.events[0].thumb ?? t.events[0].cover), title: `Events in ${t.name}` }],
  }));
  const ours = performers(events);
  const people: Entry[] = [
    ...ours.map((p) => ({
      loc: `${SITE}/performers/${p.slug}`, freq: "weekly", priority: "0.7", lastmod: today, label: p.name, group: "Who's taking the stage",
      note: `${p.role ? `${p.role} · ` : ""}${p.events.length ? p.events.map((e) => e.city).join(", ") : "UK"}`,
      ...(p.photo ? { images: [{ loc: abs(p.photo), title: `${p.name} live in the UK` }] } : {}),
    })),
    ...tourArtists().filter((a) => !ours.some((p) => p.slug === a.slug)).map((a) => ({
      loc: `${SITE}/performers/${a.slug}`, freq: "weekly", priority: "0.6", lastmod: today, label: a.name, group: "Artists on tour in the UK",
      note: `${a.tour} · ${a.venue}, ${a.city}`,
      ...(a.img ? { images: [{ loc: abs(a.img), title: `${a.name} UK tour` }] } : {}),
    })),
    ...organisers(events).map((o) => ({
      loc: `${SITE}/organisers/${o.slug}`, freq: "weekly", priority: "0.6", lastmod: today, label: o.name, group: "Organisers",
      note: `${o.events.length} ${o.events.length === 1 ? "event" : "events"}${o.verified ? " · verified" : ""}`,
    })),
  ];
  const reqs: Entry[] = REQUESTS.map((r) => ({ loc: `${SITE}/make-it-happen/${r.id}`, freq: "weekly", priority: "0.5", label: r.title, group: "Community requests" }));

  return [...pages, ...evs, ...townPages, ...people, ...reqs];
}
