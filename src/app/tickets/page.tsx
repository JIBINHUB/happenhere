"use client";

/**
 * Your Brittix profile, laid out like a social profile: avatar, name and bio you can edit, counts,
 * highlight circles that filter by kind of night out, and tabs for tickets, nights you went to,
 * parties you host, saved events and events you joined from stories.
 *
 * Customers have no account yet, so everything comes from what this browser remembers
 * (tickets booked here, the party made on /host, saves, follows and story choices).
 */
import Link from "next/link";
import clsx from "clsx";
import { useEffect, useMemo, useState } from "react";
import { fmtDate, fmtTime, type EventItem } from "@/lib/data";
import { useEvents } from "@/lib/events";
import { useBooking, type IssuedTicket } from "@/lib/booking";
import { Photo, Pill } from "@/components/ui";
import { IBookmark, IClock, IParty, IPlus, ITicket, IX, ICheck } from "@/components/icons";

type Tab = "tickets" | "went" | "hosting" | "saved" | "joined";
type Profile = { name: string; bio: string };
type MyParty = { title: string; cover: string; date?: string; time?: string; href: string };

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const IRepost = ({ size = 22, className }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3l3 3-3 3" /><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20" /><path d="M7 21l-3-3 3-3" /><path d="M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4" />
  </svg>
);

const TABS: { id: Tab; label: string; Icon: (p: { size?: number; className?: string; bold?: boolean }) => React.ReactNode }[] = [
  { id: "tickets", label: "Tickets", Icon: ITicket },
  { id: "went", label: "Went", Icon: IClock },
  { id: "hosting", label: "Hosting", Icon: IParty },
  { id: "saved", label: "Saved", Icon: IBookmark },
  { id: "joined", label: "Joined", Icon: IRepost },
];

/** A playful level from how many nights out are on the profile. */
const level = (n: number) => (n === 0 ? "New face" : n < 3 ? "Getting started" : n < 6 ? "Regular" : n < 12 ? "Night owl" : "Legend");

/** "Today", "Tomorrow", "In 5 days", or the date. */
function countdown(iso: string) {
  const day = 86_400_000;
  const d = Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / day);
  return d <= 0 ? "Today" : d === 1 ? "Tomorrow" : d < 30 ? `In ${d} days` : fmtDate(iso, { day: "numeric", month: "short" });
}

export default function MyProfile() {
  const { tickets } = useBooking();
  const events = useEvents();
  const [tab, setTab] = useState<Tab>("tickets");
  const [kind, setKind] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile>({ name: "", bio: "" });
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [follows, setFollows] = useState(0);
  const [party, setParty] = useState<MyParty | null>(null);

  useEffect(() => {
    setProfile(read("bx.profile", { name: "", bio: "" }));
    setSaved(read("bx.saved", {}));
    setChoices(read("hh.story.choices", {}));
    setFollows(Object.values(read<Record<string, boolean>>("bx.follow", {})).filter(Boolean).length + Object.values(read<Record<string, boolean>>("bx.artists", {})).filter(Boolean).length);
    const p = read<MyParty | null>("bx.myParty", null);
    if (p?.href?.startsWith("/invite/") && typeof p.cover === "string") setParty(p);
  }, []);

  const bySlug = useMemo(() => new Map(events.map((e) => [e.slug, e])), [events]);
  const withEvent = (t: IssuedTicket) => ({ t, e: bySlug.get(t.eventSlug) });
  const now = Date.now();
  const mine = tickets.map(withEvent).filter((x): x is { t: IssuedTicket; e: EventItem } => !!x.e);
  const upcoming = mine.filter(({ t }) => new Date(t.performance).getTime() >= now - 6 * 3_600_000);
  const went = mine.filter(({ t }) => new Date(t.performance).getTime() < now - 6 * 3_600_000);
  const next = [...upcoming].sort((a, b) => +new Date(a.t.performance) - +new Date(b.t.performance))[0];
  const savedEvents = events.filter((e) => saved[e.slug]);
  const joinedEvents = events.filter((e) => choices[e.slug] === "joined");

  // highlight circles: one per kind of night out across everything on the profile
  const highlights = useMemo(() => {
    const seen = new Map<string, EventItem>();
    for (const e of [...mine.map((x) => x.e), ...savedEvents, ...joinedEvents]) if (!seen.has(e.category)) seen.set(e.category, e);
    return [...seen.entries()];
  }, [mine, savedEvents, joinedEvents]);

  const keep = (e: EventItem) => !kind || e.category === kind;
  const name = profile.name.trim() || "You";
  const saveProfile = (p: Profile) => {
    setProfile(p);
    try { localStorage.setItem("bx.profile", JSON.stringify(p)); } catch {}
  };

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-10 pt-8 sm:px-5">
      {/* the Brittix Pass: avatar, name, level and counts on a glowing pass with a tear line */}
      <section className="relative overflow-hidden rounded-[28px] border border-white/12 bg-[linear-gradient(140deg,rgb(123_47_247/.28),rgb(14_12_40/.75)_45%,rgb(240_18_180/.18))] p-5 shadow-[0_30px_70px_-30px_rgb(123_47_247/.6)] backdrop-blur-xl sm:p-6">
        <span aria-hidden className="bx-pass-sheen pointer-events-none absolute inset-0" />
        <div className="relative flex items-center gap-4 sm:gap-6">
          <div className="shrink-0 rounded-full bg-[image:var(--aurora)] p-[3px] shadow-[0_0_30px_-4px_rgb(240_18_180/.6)]">
            <div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-[#0c0b22] sm:h-[96px] sm:w-[96px]">
              <span className="font-display text-[32px] leading-none text-white sm:text-[40px]">{name[0].toUpperCase()}</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-white/55">Brittix Pass</p>
            <h1 className="mt-1 truncate text-[22px] font-semibold tracking-[-0.02em] sm:text-[26px]">{name}</h1>
            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff5ac0] shadow-[0_0_8px_#ff5ac0]" />
              {level(upcoming.length + went.length + (party ? 1 : 0))}
            </span>
          </div>
        </div>
        {/* tear line with notches */}
        <div aria-hidden className="relative -mx-5 my-4 sm:-mx-6">
          <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0a0920]" />
          <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0a0920]" />
          <span className="mx-5 block border-t border-dashed border-white/25 sm:mx-6" />
        </div>
        <dl className="relative grid grid-cols-4 text-center">
          {[
            ["Tickets", upcoming.length],
            ["Went", went.length],
            ["Hosted", party ? 1 : 0],
            ["Following", follows],
          ].map(([l, n], i) => (
            <div key={l} className={clsx(i > 0 && "border-l border-white/10")}>
              <dd className="num text-[20px] font-semibold leading-tight sm:text-[24px]">{n}</dd>
              <dt className="mt-0.5 text-[10.5px] uppercase tracking-[0.12em] text-white/55">{l}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* next up: the nearest ticket with a live countdown */}
      {next && <NextUp t={next.t} e={next.e} />}

      {/* bio + actions */}
      {editing ? (
        <ProfileForm initial={profile} onCancel={() => setEditing(false)} onSave={(p) => { saveProfile(p); setEditing(false); }} />
      ) : (
        <>
          <p className="mt-4 whitespace-pre-line text-[14px] leading-relaxed text-fg-2">{profile.bio.trim() || "Nights out, booked on Brittix."}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={() => setEditing(true)} className="h-10 rounded-[12px] bg-white/[0.09] text-[14px] font-medium transition-colors hover:bg-white/[0.14]">Edit profile</button>
            <Link href="/host" className="grid h-10 place-items-center rounded-[12px] bg-white/[0.09] text-[14px] font-medium transition-colors hover:bg-white/[0.14]">Host a party</Link>
          </div>
        </>
      )}

      {/* highlights: tap one to show just that kind of night out */}
      <div className="no-scrollbar -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        <Link href="/discover" className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center">
          <span className="grid h-[64px] w-[64px] place-items-center rounded-full border border-dashed border-white/35 text-white/80"><IPlus size={24} /></span>
          <span className="w-full truncate text-[11.5px] text-fg-2">Find more</span>
        </Link>
        {highlights.map(([cat, e]) => {
          const on = kind === cat;
          return (
            <button key={cat} onClick={() => setKind(on ? null : cat)} aria-pressed={on} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center">
              <span className={clsx("rounded-full p-[2px] transition-colors", on ? "bg-[image:var(--aurora)]" : "bg-white/20")}>
                <Photo id={e.thumb ?? e.cover} alt="" w={160} h={160} className="h-[60px] w-[60px] rounded-full ring-2 ring-[#0c0b22]" />
              </span>
              <span className={clsx("w-full truncate text-[11.5px]", on ? "font-semibold text-white" : "text-fg-2")}>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* tabs: a floating glass pill, the highlight slides to the chosen one */}
      <div className="sticky top-3 z-20 mt-6">
        <div role="tablist" aria-label="Profile" className="relative grid grid-cols-5 rounded-full border border-white/12 bg-[rgb(10_9_30/.55)] p-1 shadow-[0_16px_40px_-18px_rgb(0_0_0/.8)] backdrop-blur-xl">
          <span
            aria-hidden
            className="absolute bottom-1 top-1 rounded-full bg-white/[0.13] shadow-[inset_0_0_0_1px_rgb(255_255_255/.14)] transition-[left] duration-500 ease-[cubic-bezier(.34,1.3,.64,1)]"
            style={{ width: "calc((100% - 8px) / 5)", left: `calc(4px + (100% - 8px) / 5 * ${TABS.findIndex((x) => x.id === tab)})` }}
          />
          {TABS.map(({ id, label, Icon }) => {
            const on = tab === id;
            return (
              <button key={id} role="tab" aria-selected={on} onClick={() => setTab(id)} className={clsx("relative flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors", on ? "text-white" : "text-white/50 hover:text-white/80")}>
                <Icon size={20} bold={on} />
                <span className="text-[10px] font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        {tab === "tickets" && (
          <Grid empty={<Empty icon={<ITicket size={30} />} title="No tickets yet" text="Book a night out and your tickets with QR codes show up here." href="/discover" cta="Find an event" />}>
            {upcoming.filter(({ e }) => keep(e)).map(({ t, e }) => (
              <Tile key={t.ref} href={`/tickets/${t.ref}`} e={e} badge={countdown(t.performance)} foot={`${fmtTime(t.performance)} · ${t.seats.length ? t.seats.join(", ") : t.label}`} stub />
            ))}
          </Grid>
        )}
        {tab === "went" && (
          <Grid tall empty={<Empty icon={<IClock size={30} />} title="No nights out yet" text="Events you've been to are kept here, like a scrapbook." href="/discover" cta="Find an event" />}>
            {went.filter(({ e }) => keep(e)).map(({ t, e }) => (
              <Tile key={t.ref} href={`/events/${e.slug}`} e={e} tall badge={<><ICheck size={12} /> Went</>} foot={fmtDate(t.performance, { day: "numeric", month: "short", year: "numeric" })} />
            ))}
          </Grid>
        )}
        {tab === "hosting" && (
          <Grid empty={null}>
            {party && (
              <Link href={party.href} className="group relative aspect-[4/5] overflow-hidden rounded-[16px] bg-ink-2 ring-1 ring-white/10">
                <Photo id={party.cover} alt="" w={500} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgb(0_0_0/.8))]" />
                <span className="absolute left-2 top-2 rounded-full bg-[linear-gradient(100deg,#7b2ff7,#f012b4)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-white">Host</span>
                <span className="absolute inset-x-2 bottom-2 text-left">
                  <span className="line-clamp-2 text-[13px] font-semibold leading-tight text-white">{party.title}</span>
                  {party.date && <span className="num mt-0.5 block text-[11px] text-white/70">{fmtDate(`${party.date}T${party.time ?? "20:00"}`, { day: "numeric", month: "short" })}</span>}
                </span>
              </Link>
            )}
            <Link href="/host" className="grid aspect-[4/5] place-items-center rounded-[16px] border border-dashed border-white/25 bg-white/[0.03] text-center transition-colors hover:bg-white/[0.07]">
              <span className="flex flex-col items-center gap-2 px-2">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10"><IPlus size={22} /></span>
                <span className="text-[13px] font-semibold">{party ? "Host another" : "Host a party"}</span>
                <span className="text-[11px] text-fg-3">Invite, RSVPs, free</span>
              </span>
            </Link>
          </Grid>
        )}
        {tab === "saved" && (
          <Grid empty={<Empty icon={<IBookmark size={30} />} title="Nothing saved" text="Tap the bookmark on any event to keep it here for later." href="/" cta="Browse events" />}>
            {savedEvents.filter(keep).map((e) => (
              <Tile key={e.slug} href={`/events/${e.slug}`} e={e} badge={countdown(e.startsAt)} foot={e.city} />
            ))}
          </Grid>
        )}
        {tab === "joined" && (
          <Grid empty={<Empty icon={<IRepost size={30} />} title="No joined events" text="Events you join from stories on the home page show up here." href="/" cta="Watch stories" />}>
            {joinedEvents.filter(keep).map((e) => (
              <Tile key={e.slug} href={`/events/${e.slug}`} e={e} badge={<><IRepost size={12} /> Joined</>} foot={fmtDate(e.startsAt, { day: "numeric", month: "short" })} />
            ))}
          </Grid>
        )}
      </div>

      {/* Way in for organisers: their dashboard shows their event, seats and every ticket sold */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/10 bg-white/[0.04] p-5">
        <div>
          <p className="text-[16px] font-semibold">Running an event?</p>
          <p className="mt-1 text-[13.5px] text-fg-2">Organisers log in here to see their event, seats and customers.</p>
        </div>
        <Pill href="/organise/dashboard" variant="white" className="whitespace-nowrap">Organiser login</Pill>
      </div>
    </div>
  );
}

function NextUp({ t, e }: { t: IssuedTicket; e: EventItem }) {
  const [left, setLeft] = useState(() => +new Date(t.performance) - Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setLeft(+new Date(t.performance) - Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [t.performance]);
  const s = Math.max(0, Math.floor(left / 1000));
  const parts: [number, string][] = [[Math.floor(s / 86400), "days"], [Math.floor((s % 86400) / 3600), "hrs"], [Math.floor((s % 3600) / 60), "min"], [s % 60, "sec"]];
  return (
    <Link href={`/tickets/${t.ref}`} className="group relative mt-4 flex items-center gap-4 overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.05] p-3 pr-4 backdrop-blur-md transition-colors hover:bg-white/[0.08]">
      <Photo id={e.thumb ?? e.cover} alt="" w={200} h={200} className="h-[72px] w-[72px] shrink-0 rounded-[16px]" />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#ff8fd6]">Next up</p>
        <p className="mt-0.5 truncate text-[15px] font-semibold">{e.title}</p>
        <div className="num mt-1.5 flex gap-2.5" aria-label={`Starts in ${parts[0][0]} days ${parts[1][0]} hours`}>
          {parts.map(([n, u]) => (
            <span key={u} className="text-[11px] text-white/55"><b className="mr-0.5 text-[15px] font-semibold text-white">{String(n).padStart(2, "0")}</b>{u}</span>
          ))}
        </div>
      </div>
      <span className="hidden shrink-0 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-black sm:block">Show ticket</span>
    </Link>
  );
}

/** Three across, edge to edge, like a profile grid. Shows `empty` when it has nothing in it. */
function Grid({ children, empty, tall }: { children: React.ReactNode; empty: React.ReactNode; tall?: boolean }) {
  const items = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  if (!items.length && empty) return <>{empty}</>;
  return <div className={clsx("grid grid-cols-3 gap-1.5 sm:gap-2", tall && "sm:grid-cols-4")}>{items}</div>;
}

function Tile({ href, e, badge, foot, tall, stub }: { href: string; e: EventItem; badge: React.ReactNode; foot: string; tall?: boolean; stub?: boolean }) {
  return (
    <Link href={href} className={clsx("group relative overflow-hidden rounded-[16px] bg-ink-2 ring-1 ring-white/10", tall ? "aspect-[9/16]" : "aspect-[4/5]")}>
      <Photo id={e.thumb ?? e.cover} alt="" w={500} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/.3)_0%,transparent_30%,transparent_50%,rgb(0_0_0/.85)_100%)]" />
      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-md">{badge}</span>
      {/* ticket stub notches */}
      {stub && (
        <>
          <span aria-hidden className="absolute -left-2 top-[62%] h-4 w-4 rounded-full bg-[#0b0a1f]" />
          <span aria-hidden className="absolute -right-2 top-[62%] h-4 w-4 rounded-full bg-[#0b0a1f]" />
          <span aria-hidden className="absolute inset-x-3 top-[calc(62%+7px)] border-t border-dashed border-white/35" />
        </>
      )}
      <span className="absolute inset-x-2 bottom-2 text-left">
        <span className="line-clamp-2 text-[12.5px] font-semibold leading-tight text-white sm:text-[13.5px]">{e.title}</span>
        <span className="num mt-0.5 block truncate text-[10.5px] text-white/70 sm:text-[11.5px]">{foot}</span>
      </span>
    </Link>
  );
}

function Empty({ icon, title, text, href, cta }: { icon: React.ReactNode; title: string; text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-white/70 text-white">{icon}</span>
      <p className="mt-4 text-[19px] font-semibold">{title}</p>
      <p className="mt-1.5 max-w-[300px] text-[13.5px] text-fg-2">{text}</p>
      <Link href={href} className="mt-4 text-[14px] font-semibold text-[#8fb2ff] hover:text-white">{cta}</Link>
    </div>
  );
}

function ProfileForm({ initial, onSave, onCancel }: { initial: Profile; onSave: (p: Profile) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial.name);
  const [bio, setBio] = useState(initial.bio);
  return (
    <form
      className="mt-4 space-y-2 rounded-[18px] border border-white/10 bg-white/[0.04] p-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        onSave({ name: name.slice(0, 40), bio: bio.slice(0, 150) });
      }}
    >
      <input value={name} onChange={(ev) => setName(ev.target.value)} maxLength={40} placeholder="Your name" aria-label="Name" className="h-11 w-full rounded-[12px] bg-white/[0.07] px-3 text-[15px] outline-none placeholder:text-white/40 focus:bg-white/[0.11]" />
      <textarea value={bio} onChange={(ev) => setBio(ev.target.value)} maxLength={150} rows={2} placeholder="Bio: what nights out are you into?" aria-label="Bio" className="w-full resize-none rounded-[12px] bg-white/[0.07] px-3 py-2.5 text-[14px] outline-none placeholder:text-white/40 focus:bg-white/[0.11]" />
      <div className="flex items-center justify-between">
        <span className="num text-[11px] text-fg-3">{bio.length}/150 · saved on this device</span>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} aria-label="Cancel" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.08]"><IX size={18} /></button>
          <button type="submit" className="h-9 rounded-full bg-white px-4 text-[14px] font-semibold text-black">Save</button>
        </div>
      </div>
    </form>
  );
}
