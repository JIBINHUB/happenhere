"use client";

/**
 * Dashboard screens shared by the owner dashboard (/jibin, PIN) and the organiser dashboard
 * (/dashboard, email login). Each page passes its own `api`, which Supabase checks on every call.
 */
import { DashboardSkeleton } from "@/components/skeletons";
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { DbEvent, EventItem, SeatMapV2, buildLayout, dbToEvent, fmtDate, fmtTime, gbp, performancesFor } from "@/lib/data";
import type { ApiError, Booking, Perm, Res, SeatRow, SeatState } from "@/lib/admin-api";
import { SeatDesigner, builtinMap, startingMap } from "@/components/seat-designer";
import { ICheck, IRows, ISeat, IUndo, IWheelchair, IX } from "@/components/icons";

export type ProgrammePatch = { seat_map?: SeatMapV2; layout?: { removed: string[]; accessible: string[] }; cover?: string; thumb?: string; poster?: string; lineup_photos?: Record<number, string>; prices?: Record<string, number> };

export type DashApi = {
  saveEvent: (e: DbEvent) => Promise<Res<unknown>>;
  deleteEvent: (slug: string) => Promise<Res<unknown>>;
  seats: (slug: string, perf: string) => Promise<Res<{ seats: SeatRow[] }>>;
  setSeats: (slug: string, perf: string, seats: string[], state: SeatState) => Promise<Res<{ changed?: string[]; skipped?: string[] }>>;
  /** Pictures, prices of a built-in event (e.g. Magic Star Night) */
  updateProgramme: (slug: string, patch: ProgrammePatch) => Promise<Res<unknown>>;
  /** Headers that prove who is uploading an image (owner PIN or organiser token). */
  uploadAuth: Record<string, string>;
};

/** Uploads an image to R2 and returns its address, or null if storage isn't available. */
async function uploadImage(blob: Blob, auth: Record<string, string>): Promise<string | null> {
  try {
    const r = await fetch("/api/images", { method: "POST", headers: { "content-type": blob.type, ...auth }, body: blob });
    return r.ok ? ((await r.json()) as { url: string }).url : null;
  } catch {
    return null;
  }
}
const blobToDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result)); f.onerror = rej; f.readAsDataURL(b); });

export const money = (p: number | null) => (p == null ? "—" : p ? gbp(p) : "£0");
/** What this login may do on an event. `undefined` access map = the owner, who may do everything. */
export type Access = Record<string, Perm[]> | undefined;
export const can = (access: Access, slug: string, perm: Perm) => !access || !!access[slug]?.includes(perm);
const live = (b: Booking) => b.status !== "cancelled";
export const errorText = (e: ApiError, m?: string) =>
  e === "locked" ? "Too many tries. Please wait 15 minutes and try again."
  : e === "pin" ? "Wrong PIN."
  : e === "password" ? "Wrong email or password."
  : e === "taken" ? "There's already an account with this email. Log in instead."
  : e === "blocked" ? "This account has been switched off. Contact Brittix."
  : e === "session" ? "You've been logged out. Please log in again."
  : e === "invalid" ? `Please check the details${m ? `: ${m}` : "."}`
  : "Couldn't reach the database. Check your connection.";

/** Page frame with the title, sign-out button and section tabs. */
export function DashboardFrame<T extends string>({ label, title, tabs, tab, setTab, onSignOut, signOutLabel = "Lock", error, loaded, minimal, children }: {
  label: string; title: string; tabs: readonly T[]; tab: T; setTab: (t: T) => void; onSignOut: () => void; signOutLabel?: string;
  error: string; loaded: boolean; minimal?: boolean; children: React.ReactNode;
}) {
  // Quiet version for the owner dashboard: small title, text tabs with a thin line under the chosen one
  if (minimal) return (
    <div className="bx-quiet mx-auto max-w-[1180px] px-5 pb-40 pt-10 md:px-10">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{title} <span className="text-[13px] font-normal text-fg-3">{label}</span></h1>
        <button type="button" onClick={onSignOut} className="rounded-full px-4 py-2 text-[13px]">{signOutLabel}</button>
      </header>
      {/* Section tabs in the same liquid glass as the bottom bar, with the bright lens on the chosen one */}
      <div className="liquid-dock mt-6 rounded-full p-1.5">
        <nav className="no-scrollbar relative flex gap-1 overflow-x-auto" aria-label="Dashboard sections">
          {tabs.map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} data-tab
              className={clsx("relative shrink-0 rounded-full px-4 py-2.5 text-[13.5px] font-medium capitalize transition-colors", tab === t ? "liquid-lens text-white" : "text-fg-3 hover:text-white/85")}>
              {t}
            </button>
          ))}
        </nav>
      </div>
      {error && <p role="alert" className="mt-5 text-[14px] text-flame-2">{error}</p>}
      {!loaded && !error && <div className="mt-8"><DashboardSkeleton bare /></div>}
      {loaded && <div className="mt-8">{children}</div>}
    </div>
  );
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-40 pt-8 md:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">{label}</p>
          <h1 className="font-display mt-1 text-[32px] leading-[1.05] md:text-[44px]">{title}</h1>
        </div>
        <button type="button" onClick={onSignOut} className="rounded-full bg-tint px-4 py-2 text-[13px] hover:bg-tint-2">{signOutLabel}</button>
      </header>
      <nav className="no-scrollbar mt-6 flex gap-2 overflow-x-auto" aria-label="Dashboard sections">
        {tabs.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
            className={clsx("shrink-0 rounded-full px-5 py-2.5 text-[14px] font-medium capitalize transition-colors", tab === t ? "bg-white text-[#111]" : "bg-tint text-fg-2 hover:bg-tint-2")}>
            {t}
          </button>
        ))}
      </nav>
      {error && <p role="alert" className="mt-4 rounded-[16px] bg-flame/15 px-4 py-3 text-[14px] text-flame-2">{error}</p>}
      {!loaded && !error && <div className="mt-8"><DashboardSkeleton bare /></div>}
      {loaded && <div className="mt-6">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card rounded-[22px] p-5">
      <p className="label">{label}</p>
      <p className="num mt-2 text-[30px] font-semibold leading-none">{value}</p>
      {note && <p className="mt-2 text-[12.5px] text-fg-3">{note}</p>}
    </div>
  );
}

/* ---------- Overview ---------- */

export function Overview({ bookings: all, events, dbCount, eventName }: { bookings: Booking[]; events: EventItem[]; dbCount: number; eventName: (s: string) => string }) {
  // Cancelled bookings don't count towards money or tickets
  const bookings = all.filter(live);
  const cancelled = all.length - bookings.length;
  const seesMoney = bookings.every((b) => b.total_pence != null);
  const revenue = seesMoney ? bookings.reduce((n, b) => n + (b.total_pence ?? 0), 0) : null;
  const tickets = bookings.reduce((n, b) => n + b.quantity, 0);
  const today = new Date().toDateString();
  const todays = bookings.filter((b) => new Date(b.created_at).toDateString() === today);
  const bySlug = new Map<string, { revenue: number; tickets: number }>();
  bookings.forEach((b) => {
    const x = bySlug.get(b.event_slug) ?? { revenue: 0, tickets: 0 };
    bySlug.set(b.event_slug, { revenue: x.revenue + (b.total_pence ?? 0), tickets: x.tickets + b.quantity });
  });
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Money taken" value={money(revenue)} note={seesMoney ? `${money(todays.reduce((n, b) => n + (b.total_pence ?? 0), 0))} today · no card payments yet` : "Not shown for this login"} />
        <Stat label="Tickets sold" value={String(tickets)} note={`${todays.reduce((n, b) => n + b.quantity, 0)} today`} />
        <Stat label="Orders" value={String(bookings.length)} note={cancelled ? `${cancelled} cancelled` : undefined} />
        <Stat label="Events" value={String(events.length)} note={`${dbCount} made here`} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card rounded-[22px] p-5">
          <p className="text-[16px] font-semibold">Sales by event</p>
          {bySlug.size === 0 ? <p className="mt-3 text-[14px] text-fg-3">No sales yet.</p> : (
            <ul className="mt-3 divide-y divide-white/8">
              {[...bySlug].sort((a, b) => b[1].revenue - a[1].revenue).map(([slug, v]) => (
                <li key={slug} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span className="min-w-0 truncate">{eventName(slug)}</span>
                  <span className="num shrink-0 text-fg-2">{v.tickets} tickets{seesMoney && ` · ${money(v.revenue)}`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card rounded-[22px] p-5">
          <p className="text-[16px] font-semibold">Latest orders</p>
          {bookings.length === 0 ? <p className="mt-3 text-[14px] text-fg-3">No orders yet.</p> : (
            <ul className="mt-3 divide-y divide-white/8">
              {bookings.slice(0, 6).map((b) => (
                <li key={b.ref} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{b.name}</span>
                    <span className="block truncate text-[12.5px] text-fg-3">{eventName(b.event_slug)} · {b.seats.length ? b.seats.join(", ") : b.label}</span>
                  </span>
                  <span className="num shrink-0 text-fg-2">{money(b.total_pence)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Events ---------- */

const CATEGORIES = ["Music", "Comedy", "Film", "Family", "Social", "Food", "Theatre", "Club night"];
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

type Draft = {
  slug?: string; title: string; subtitle: string; category: string; city: string; venue: string; address: string;
  date: string; time: string; seating: "reserved" | "general"; price: string; vipPrice: string; capacity: string;
  organiser: string; description: string; image: string; onSale: boolean;
  /** builtin: prices and seats come from the event's own design. granted: an organiser editing an event Brittix gave them (text only). */
  limited?: "builtin" | "granted";
  /** Seats and prices come from a designed seat layout */
  mapped?: { capacity: number; price_pence: number };
};
const emptyDraft: Draft = { title: "", subtitle: "", category: "Music", city: "", venue: "", address: "", date: "", time: "19:00", seating: "reserved", price: "", vipPrice: "", capacity: "120", organiser: "", description: "", image: "", onSale: false };

// Date and time are entered as UK time and stored in UTC
function londonToIso(date: string, time: string) {
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(guess);
  const h = Number(parts.find((p) => p.type === "hour")?.value), m = Number(parts.find((p) => p.type === "minute")?.value);
  const offset = (h * 60 + m - (guess.getUTCHours() * 60 + guess.getUTCMinutes()) + 1440) % 1440;
  return new Date(guess.getTime() - (offset > 720 ? offset - 1440 : offset) * 60000).toISOString();
}
function isoToLondon(iso: string) {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", ...o }).format(d);
  return { date: f({ year: "numeric", month: "2-digit", day: "2-digit" }), time: f({ hour: "2-digit", minute: "2-digit", hour12: false }) };
}

/** Shrinks a chosen photo to a JPEG at most 1400px wide before it is uploaded. */
function shrinkImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const scale = Math.min(1, 1400 / im.width);
      const c = document.createElement("canvas");
      c.width = Math.round(im.width * scale);
      c.height = Math.round(im.height * scale);
      c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("bad image"))), "image/jpeg", 0.8);
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    im.src = url;
  });
}

export type PurgeResult = { ok: true; bookings: number; seats: number; scans: number; history: number; files: number; storageError?: string } | { ok: false; error: string };

export function Events({ api, dbEvents, reload, managed = [], defaultOrganiser = "", ownerOf, access, me, purge, bookingsFor }: {
  api: DashApi; dbEvents: DbEvent[]; reload: () => Promise<void>; defaultOrganiser?: string; ownerOf?: (e: DbEvent) => string;
  /** Owner dashboard only: delete an event completely (database and storage) */
  purge?: (slug: string) => Promise<PurgeResult>;
  /** Owner dashboard only: how many bookings an event has, shown before deleting it */
  bookingsFor?: (slug: string) => number;
  /** Built-in events this organiser manages (full programme details shown) */
  managed?: EventItem[];
  /** Organiser dashboards: permissions per event, and the organiser's id (their own events allow everything) */
  access?: Access; me?: string;
}) {
  const isOwner = !access;
  const mine = (e: DbEvent) => isOwner || (!!me && e.organiser_id === me);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [purging, setPurging] = useState<DbEvent | null>(null);

  const edit = (e: DbEvent) => {
    const { date, time } = isoToLondon(e.starts_at);
    setDraft({
      slug: e.slug, title: e.title, subtitle: e.subtitle, category: e.category, city: e.city, venue: e.venue, address: e.address,
      date, time, seating: e.seating, price: String(e.price_pence / 100), vipPrice: e.vip_price_pence != null ? String(e.vip_price_pence / 100) : "",
      capacity: String(e.capacity), organiser: e.organiser, description: e.description, image: e.image, onSale: !!e.on_sale,
      limited: !mine(e) ? "granted" : e.builtin ? "builtin" : undefined,
      mapped: e.seat_map?.sections?.length ? { capacity: e.capacity, price_pence: e.price_pence } : undefined,
    });
    setMsg("");
  };

  const toRow = (d: Draft): DbEvent => d.mapped && d.seating === "reserved" ? { ...plainRow(d), capacity: d.mapped.capacity, price_pence: d.mapped.price_pence, vip_price_pence: null } : plainRow(d);
  const plainRow = (d: Draft): DbEvent => ({
    slug: d.slug ?? slugify(`${d.title} ${d.city} ${d.date.slice(0, 4)}`),
    title: d.title.trim(), subtitle: d.subtitle.trim(), category: d.category, city: d.city.trim(), venue: d.venue.trim(), address: d.address.trim(),
    starts_at: londonToIso(d.date, d.time), seating: d.seating,
    price_pence: Math.round(Number(d.price) * 100), vip_price_pence: d.seating === "reserved" && d.vipPrice !== "" ? Math.round(Number(d.vipPrice) * 100) : null,
    capacity: Math.max(1, Math.round(Number(d.capacity) || 1)), organiser: d.organiser.trim(), description: d.description.trim(), image: d.image, on_sale: d.onSale,
  });

  const save = async () => {
    if (!draft) return;
    const usesMap = (!!draft.mapped && draft.seating === "reserved") || !!draft.limited;
    if (!draft.title.trim() || !draft.city.trim() || !draft.venue.trim() || !draft.date || (!usesMap && draft.price === "")) return setMsg("Add a title, city, venue, date and price.");
    if (!draft.slug && dbEvents.some((e) => e.slug === toRow(draft).slug)) return setMsg("An event with this name, city and year already exists.");
    setSaving(true);
    const r = await api.saveEvent(toRow(draft));
    setSaving(false);
    if (!r.ok) return setMsg(errorText(r.error, r.message));
    setDraft(null);
    setMsg(!draft.slug && draft.seating === "reserved" ? "Saved. Open Seats to design its seat layout." : "Saved.");
    reload();
  };

  const toggle = async (e: DbEvent) => {
    const r = await api.saveEvent({ ...e, on_sale: !e.on_sale });
    if (!r.ok) setMsg(errorText(r.error, r.message));
    reload();
  };

  const remove = async (e: DbEvent) => {
    if (!confirm(`Delete "${e.title}"? Bookings already made are kept.`)) return;
    const r = await api.deleteEvent(e.slug);
    if (!r.ok) setMsg(errorText(r.error, r.message));
    reload();
  };

  if (draft) {
    const row = draft.limited ? dbEvents.find((e) => e.slug === draft.slug) : undefined;
    return (
      <div className="space-y-5">
        <EventForm upload={(b) => uploadImage(b, api.uploadAuth)} draft={draft} setDraft={setDraft} save={save} saving={saving} msg={msg} cancel={() => { setDraft(null); setMsg(""); }} />
        {row?.details && <ProgrammeEditor row={row} api={api} reload={reload} canPrices={can(access, row.slug, "change_prices")} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-fg-3">Events you make here appear on the website when they&apos;re <b className="text-fg">On sale</b>.</p>
        <button type="button" onClick={() => { setDraft({ ...emptyDraft, organiser: defaultOrganiser }); setMsg(""); }} className="rounded-full bg-flame px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-flame-2">+ New event</button>
      </div>
      {msg && <p className="text-[14px] text-track-fg">{msg}</p>}

      {managed.map((e) => <Programme key={e.slug} e={e} />)}

      <div className="card overflow-hidden rounded-[22px]">
        <p className="border-b border-hair px-5 py-4 text-[16px] font-semibold">{isOwner ? "All events" : "Your events"}</p>
        {dbEvents.length === 0 ? <p className="px-5 py-5 text-[14px] text-fg-3">No events yet. Press “New event” to make one.</p> : (
          <ul className="divide-y divide-white/8">
            {dbEvents.map((e) => {
              const ev = dbToEvent(e);
              const off = e.builtin ? "Coming soon" : "Hidden";
              return (
              <li key={e.slug} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ev.thumb ?? (e.image || "/photos/sm/party-arena.jpg")} alt="" className="h-14 w-14 shrink-0 rounded-[14px] object-cover" />
                <div className="min-w-0 flex-1 basis-[calc(100%-72px)] sm:basis-0">
                  <p className="truncate text-[15px] font-medium">{e.title} {e.subtitle}
                    {e.builtin && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 align-middle text-[11.5px] font-normal text-fg-2">Built-in</span>}
                    {ownerOf && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 align-middle text-[11.5px] font-normal text-fg-2">{ownerOf(e)}</span>}</p>
                  <p className="num truncate text-[12.5px] text-fg-3">{fmtDate(e.starts_at, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {fmtTime(e.starts_at)} · {e.venue}, {e.city} · {e.seating === "reserved" ? "Seated" : "Standing"} · from {money(Math.min(...ev.tiers.map((t) => t.pricePence)))}</p>
                </div>
                {/* buttons: their own row on phones, beside the details on wider screens */}
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                {mine(e) ? (
                  <button type="button" onClick={() => toggle(e)} aria-pressed={!!e.on_sale}
                    className={clsx("rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold", e.on_sale ? "bg-track text-track-fg" : "bg-white/10 text-fg-3")}>
                    {e.on_sale ? "On sale" : off}
                  </button>
                ) : <span className={clsx("rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold", e.on_sale ? "bg-track text-track-fg" : "bg-white/10 text-fg-3")}>{e.on_sale ? "On sale" : off}</span>}
                {(e.on_sale || e.builtin) && <a href={`/events/${e.slug}`} target="_blank" rel="noreferrer" className="rounded-full px-3.5 py-1.5 text-[13px]">View</a>}
                {(mine(e) || can(access, e.slug, "edit_details")) && <button type="button" onClick={() => edit(e)} className="rounded-full bg-tint px-3.5 py-1.5 text-[13px] hover:bg-tint-2">Edit</button>}
                {purge ? <button type="button" onClick={() => setPurging(e)} className="ml-auto rounded-full px-3.5 py-1.5 text-[13px] text-flame-2 sm:ml-0">Delete</button>
                  : mine(e) && !e.builtin && <button type="button" onClick={() => remove(e)} className="rounded-full px-3 py-1.5 text-[13px] text-flame-2 hover:bg-flame/10">Delete</button>}
                </div>
              </li>
              );
            })}
          </ul>
        )}
      </div>

      {purging && purge && (
        <PurgeSheet e={purging} bookings={bookingsFor?.(purging.slug) ?? 0} purge={purge}
          close={(done) => { setPurging(null); if (done) { setMsg(done); reload(); } }} />
      )}
    </div>
  );
}

/** Delete an event completely: says exactly what goes, and asks for DELETE to be typed first. */
function PurgeSheet({ e, bookings, purge, close }: { e: DbEvent; bookings: number; purge: (slug: string) => Promise<PurgeResult>; close: (done?: string) => void }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ready = typed.trim().toUpperCase() === "DELETE" && !busy;
  const go = async () => {
    if (!ready) return;
    setBusy(true); setErr("");
    const r = await purge(e.slug);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    const n = (x: number, one: string) => `${x} ${one}${x === 1 ? "" : "s"}`;
    close(`“${e.title}” is deleted completely: ${n(r.bookings, "booking")}, ${n(r.seats, "seat record")}, ${n(r.scans, "ticket scan")}, ${n(r.history, "history entry")} and ${n(r.files, "picture")} removed.${r.storageError ? ` ${r.storageError}.` : ""}`);
  };
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={`Delete ${e.title} completely`}
      onClick={(ev) => { if (ev.target === ev.currentTarget && !busy) close(); }}>
      <div className="w-full max-w-[440px] rounded-t-[28px] border border-white/10 bg-[#141018] p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px]">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-flame/15 text-[22px] text-flame-2" aria-hidden>🗑</div>
        <h2 className="mt-4 text-[22px] font-semibold tracking-[-0.02em]">Delete “{e.title}” completely?</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-2">This removes it from the website, the database and storage. It can&apos;t be undone.</p>
        <ul className="mt-4 space-y-1.5 rounded-[16px] bg-white/[0.04] p-4 text-[13.5px] text-fg-2">
          <li>• The event, its seat plan and organiser access</li>
          <li className={bookings ? "font-semibold text-flame-2" : ""}>• {bookings === 0 ? "No bookings" : `${bookings} booking${bookings === 1 ? "" : "s"}, with their tickets and scans`}</li>
          <li>• Its history in Activity</li>
          <li>• Its pictures in storage (shared site photos stay)</li>
          {e.builtin && <li>• Its built-in copy in the website</li>}
        </ul>
        {bookings > 0 && <p className="mt-3 text-[13px] text-flame-2">Customers with these bookings will lose their tickets. Refund anyone who paid first.</p>}
        <label className="mt-5 block text-[13px] text-fg-3">Type <b className="text-fg">DELETE</b> to confirm
          <input value={typed} onChange={(ev) => setTyped(ev.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false}
            onKeyDown={(ev) => { if (ev.key === "Enter") go(); }}
            className="mt-2 w-full rounded-[14px] border border-white/10 bg-black/40 px-4 py-3 text-[16px] tracking-[0.12em] outline-none focus:border-flame/60" />
        </label>
        {err && <p className="mt-3 text-[13.5px] text-flame-2">{err}</p>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => close()} disabled={busy} className="rounded-full bg-tint py-3 text-[15px] font-medium hover:bg-tint-2">Keep it</button>
          <button type="button" onClick={go} disabled={!ready} className="rounded-full bg-flame py-3 text-[15px] font-semibold text-white disabled:opacity-35">{busy ? "Deleting…" : "Delete forever"}</button>
        </div>
      </div>
    </div>
  );
}

/** Full programme details of a built-in event, for the organiser who runs it. */
function Programme({ e }: { e: EventItem }) {
  return (
    <div className="card overflow-hidden rounded-[22px]">
      <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={e.poster ?? e.cover} alt="" className="h-56 w-full object-cover md:h-full" />
        <div className="space-y-4 p-5 md:p-6">
          <div>
            <p className="label">Your programme</p>
            <p className="mt-1 text-[22px] font-semibold leading-tight">{e.title} {e.subtitle}</p>
            <p className="num mt-1 text-[14px] text-fg-2">{fmtDate(e.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {fmtTime(e.startsAt)}</p>
            <p className="text-[14px] text-fg-2">{e.venue} · {e.address}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {e.tiers.map((t) => (
              <span key={t.id} className="rounded-full bg-tint px-3.5 py-1.5 text-[13px]">{t.name} <b className="num">{gbp(t.pricePence)}</b>{t.note && <span className="text-fg-3"> · {t.note}</span>}</span>
            ))}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-[13px] md:grid-cols-3">
            <div><dt className="label">Organiser</dt><dd className="mt-0.5">{e.host.name}</dd></div>
            <div><dt className="label">Age</dt><dd className="mt-0.5">{e.ageRule}</dd></div>
            <div><dt className="label">Status</dt><dd className="mt-0.5">{e.onSale ? "On sale" : "Coming soon"}</dd></div>
          </dl>
          <p className="line-clamp-4 text-[14px] leading-relaxed text-fg-2">{e.description}</p>
          <div className="flex flex-wrap gap-2">
            <a href={`/events/${e.slug}`} target="_blank" rel="noreferrer" className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#111]">Open event page</a>
            {e.seating === "reserved" && <a href={`/events/${e.slug}/seats`} target="_blank" rel="noreferrer" className="rounded-full bg-tint px-4 py-2 text-[13px] hover:bg-tint-2">Open seat page</a>}
            {e.poster && <a href={e.poster} target="_blank" rel="noreferrer" className="rounded-full bg-tint px-4 py-2 text-[13px] hover:bg-tint-2">Programme poster</a>}
            {e.seatPlanImage && <a href={e.seatPlanImage} target="_blank" rel="noreferrer" className="rounded-full bg-tint px-4 py-2 text-[13px] hover:bg-tint-2">Venue seating plan</a>}
          </div>
          <p className="text-[12px] text-fg-3">To change the text, date, pictures or prices, press <b className="text-fg-2">Edit</b> next to this event in the list below.</p>
        </div>
      </div>
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
export const inputCls = "h-12 w-full rounded-[16px] border border-hair bg-tint px-4 text-[15px] outline-none placeholder:text-fg-3 focus:border-white/40";

/** Pictures and ticket prices of a built-in event. Each change is saved straight away. */
function ProgrammeEditor({ row, api, reload, canPrices }: { row: DbEvent; api: DashApi; reload: () => Promise<void>; canPrices: boolean }) {
  const d = row.details!;
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>(() => Object.fromEntries(d.tiers.map((t) => [t.id, String(t.pricePence / 100)])));
  const send = async (patch: ProgrammePatch, done: string) => {
    const r = await api.updateProgramme(row.slug, patch);
    setMsg(r.ok ? done : errorText(r.error, r.message));
    if (r.ok) await reload();
  };
  const pick = async (key: string, file: File | undefined, patch: (url: string) => ProgrammePatch) => {
    if (!file) return;
    setBusy(key);
    try {
      const url = await uploadImage(await shrinkImage(file), api.uploadAuth);
      if (!url) setMsg("Couldn't upload the picture. Please try again.");
      else await send(patch(url), "Picture changed. It shows on the website now.");
    } catch { setMsg("That file isn't a picture we can use."); }
    setBusy(null);
  };
  const pics: { key: string; label: string; src?: string; patch: (u: string) => ProgrammePatch }[] = [
    { key: "cover", label: "Main poster (top of the event page)", src: row.image || d.cover, patch: (u) => ({ cover: u }) },
    { key: "thumb", label: "Card picture (home page, tickets)", src: d.thumb ?? d.cover, patch: (u) => ({ thumb: u }) },
    ...(d.poster ? [{ key: "poster", label: "Programme poster", src: d.poster, patch: (u: string) => ({ poster: u }) }] : []),
    ...(d.lineup ?? []).map((l, i) => ({ key: `lineup${i}`, label: l.name, src: l.photo, patch: (u: string) => ({ lineup_photos: { [i]: u } }) })),
  ];
  return (
    <div className="card space-y-5 rounded-[22px] p-5 md:p-7">
      <div>
        <p className="text-[20px] font-semibold">Pictures{canPrices && " and prices"}</p>
        <p className="mt-1 text-[13.5px] text-fg-3">Changes are saved as soon as you make them.</p>
      </div>
      {msg && <p role="status" className="rounded-[14px] bg-tint px-4 py-3 text-[14px]">{msg}</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {pics.map((p) => (
          <label key={p.key} className="group block cursor-pointer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.src ? <img src={p.src} alt="" className="aspect-[3/4] w-full rounded-[16px] object-cover" /> : <span className="grid aspect-[3/4] place-items-center rounded-[16px] bg-tint text-fg-3">No picture</span>}
            <span className="mt-2 block text-[13px] leading-snug">{p.label}</span>
            <span className="mt-1 inline-block rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-[#111] group-hover:bg-white/90">{busy === p.key ? "Uploading…" : "Change"}</span>
            <input type="file" accept="image/*" className="sr-only" disabled={!!busy} onChange={(e) => { pick(p.key, e.target.files?.[0], p.patch); e.target.value = ""; }} />
          </label>
        ))}
      </div>
      {canPrices && (
        <form className="space-y-3 border-t border-hair pt-5" onSubmit={(e) => {
          e.preventDefault();
          send({ prices: Object.fromEntries(d.tiers.map((t) => [t.id, Math.round(Number(prices[t.id]) * 100)])) }, "Prices saved. New bookings use them straight away.");
        }}>
          <p className="text-[16px] font-semibold">Ticket prices</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {d.tiers.map((t) => (
              <Field key={t.id} label={`${t.name} £${t.note ? ` · ${t.note}` : ""}`}>
                <input type="number" min={0} step="0.01" required className={inputCls} value={prices[t.id] ?? ""} onChange={(e) => setPrices({ ...prices, [t.id]: e.target.value })} />
              </Field>
            ))}
          </div>
          <p className="text-[12.5px] text-fg-3">Tickets already booked keep the price they were bought at.</p>
          <button type="submit" className="h-11 rounded-full bg-white px-6 text-[14px] font-semibold text-[#111]">Save prices</button>
        </form>
      )}
    </div>
  );
}

function EventForm({ upload, draft, setDraft, save, saving, msg, cancel }: { upload: (b: Blob) => Promise<string | null>; draft: Draft; setDraft: (d: Draft) => void; save: () => void; saving: boolean; msg: string; cancel: () => void }) {
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...draft, [k]: v });
  const [imgBusy, setImgBusy] = useState(false);
  return (
    <form className="card space-y-5 rounded-[22px] p-5 md:p-7" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="flex items-center justify-between">
        <p className="text-[20px] font-semibold">{draft.slug ? "Edit event" : "New event"}</p>
        <button type="button" onClick={cancel} className="text-[14px] text-fg-3 hover:text-fg">Cancel</button>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Title *"><input className={inputCls} value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="Magic Star Night" /></Field>
        <Field label="Subtitle"><input className={inputCls} value={draft.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="Family Entertainment Show" /></Field>
        {draft.limited !== "granted" && <>
        <Field label="Category">
          <select className={inputCls} value={draft.category} onChange={(e) => set("category", e.target.value)}>{[...new Set([draft.category, ...CATEGORIES])].map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Organiser"><input className={inputCls} value={draft.organiser} onChange={(e) => set("organiser", e.target.value)} placeholder="Brittix" /></Field>
        </>}
        <Field label="Venue *"><input className={inputCls} value={draft.venue} onChange={(e) => set("venue", e.target.value)} placeholder="The Quad Theatre" /></Field>
        <Field label="City *"><input className={inputCls} value={draft.city} onChange={(e) => set("city", e.target.value)} placeholder="Plymouth" /></Field>
        <Field label="Address" className="md:col-span-2"><input className={inputCls} value={draft.address} onChange={(e) => set("address", e.target.value)} placeholder="Street, postcode" /></Field>
        <Field label="Date *"><input type="date" className={inputCls} value={draft.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label="Start time (UK) *"><input type="time" className={inputCls} value={draft.time} onChange={(e) => set("time", e.target.value)} /></Field>
        {draft.limited ? (
          <p className="self-end rounded-[16px] bg-tint px-4 py-3 text-[13.5px] text-fg-2 md:col-span-2">
            Ticket prices and seats for this event come from its venue plan, so they aren&apos;t changed here.{draft.limited === "granted" && " Ask Brittix to change them."}
          </p>
        ) : <>
        <Field label="Tickets">
          <select className={inputCls} value={draft.seating} onChange={(e) => set("seating", e.target.value as Draft["seating"])}>
            <option value="reserved">Seated (seat map)</option>
            <option value="general">Standing / general admission</option>
          </select>
        </Field>
        {draft.mapped && draft.seating === "reserved" ? (
          <p className="self-end rounded-[16px] bg-tint px-4 py-3 text-[13.5px] text-fg-2">
            <b className="num text-fg">{draft.mapped.capacity}</b> seats from the seat layout. Change seats and prices in <b className="text-fg">Seats → Design seat layout</b>.
          </p>
        ) : <>
        <Field label={draft.seating === "reserved" ? "Number of seats *" : "Number of tickets *"}><input type="number" min={1} className={inputCls} value={draft.capacity} onChange={(e) => set("capacity", e.target.value)} /></Field>
        <Field label="Ticket price £ *"><input type="number" min={0} step="0.01" className={inputCls} value={draft.price} onChange={(e) => set("price", e.target.value)} placeholder="15" /></Field>
        </>}
        {draft.seating === "reserved" && !draft.mapped && (
          <Field label="VIP price £ (front 2 rows, optional)"><input type="number" min={0} step="0.01" className={inputCls} value={draft.vipPrice} onChange={(e) => set("vipPrice", e.target.value)} placeholder="Leave empty for no VIP" /></Field>
        )}
        </>}
        <Field label="Description" className="md:col-span-2">
          <textarea className={clsx(inputCls, "h-28 py-3")} value={draft.description} onChange={(e) => set("description", e.target.value)} placeholder="What's the event about?" />
        </Field>
        <Field label="Poster or photo" className="md:col-span-2">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {draft.image && <img src={draft.image} alt="" className="h-20 w-20 rounded-[14px] object-cover" />}
            <input type="file" accept="image/*" className="text-[13px] text-fg-2 file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-[13px] file:font-semibold file:text-[#111]"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setImgBusy(true);
                try {
                  const blob = await shrinkImage(f);
                  // Stored in R2; if R2 can't be reached the picture is kept inside the event instead
                  set("image", (await upload(blob)) ?? (await blobToDataUrl(blob)));
                } catch { /* unreadable file: keep the old picture */ }
                setImgBusy(false);
              }} />
            {imgBusy && <span className="text-[13px] text-fg-3">Preparing…</span>}
            {draft.image && <button type="button" onClick={() => set("image", "")} className="text-[13px] text-fg-3 underline">Remove</button>}
          </div>
        </Field>
      </div>
      {<label className="flex items-center gap-3 text-[15px]">
        <input type="checkbox" checked={draft.onSale} onChange={(e) => set("onSale", e.target.checked)} className="h-5 w-5 accent-[#ff5a24]" />
        {draft.limited === "builtin" ? "On sale (off shows it as coming soon)" : "On sale (show it on the website)"}
      </label>}
      {msg && <p role="alert" className="text-[14px] text-flame-2">{msg}</p>}
      <button type="submit" disabled={saving || imgBusy} className="h-12 w-full rounded-full bg-flame text-[15px] font-semibold text-white hover:bg-flame-2 disabled:opacity-50">{saving ? "Saving…" : "Save event"}</button>
    </form>
  );
}

/* ---------- Seats ---------- */

type SeatView = "free" | "plan" | "customer" | "owner" | "held" | "opened";
const SEAT_COLORS: Record<SeatView, string> = {
  free: "border border-white/45 text-fg-2",
  plan: "bg-white/15 text-fg-3",
  customer: "bg-tickets text-white",
  owner: "bg-flame text-white",
  held: "bg-sun text-[#111]",
  opened: "border-2 border-track-fg text-track-fg",
};
const SEAT_LABELS: Record<SeatView, string> = {
  free: "Available", plan: "Sold before Brittix", customer: "Sold to a customer", owner: "Marked sold by hand", held: "Held at checkout", opened: "Opened by hand",
};

export function Seats({ api, events, dbEvents = [], reload, access }: { api: DashApi; events: EventItem[]; dbEvents?: DbEvent[]; reload?: () => Promise<void>; access?: Access }) {
  const [slug, setSlug] = useState(events[0]?.slug ?? "");
  const [designing, setDesigning] = useState(false);
  const event = events.find((e) => e.slug === slug) ?? events[0];
  const perfs = useMemo(() => (event ? performancesFor(event) : []), [event]);
  const [perf, setPerf] = useState(perfs[0] ?? "");
  useEffect(() => setPerf(perfs[0] ?? ""), [perfs]);
  const [rows, setRows] = useState<SeatRow[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!event || !perf) return;
    const r = await api.seats(event.slug, perf);
    if (r.ok) setRows(r.data.seats);
    else setMsg(errorText(r.error));
  }, [api, event, perf]);
  // Clear the selection when the event or show changes, not when the data reloads after a save
  useEffect(() => { setPicked(new Set()); setMsg(""); }, [slug, perf]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => setDesigning(false), [slug]);

  if (!event) return <p className="text-fg-3">No seated events yet. Make one in Events and choose “Seated”.</p>;
  // Layouts are designed only for dashboard-made events; built-in events keep their venue plan
  // The seat builder: for events made in a dashboard, and for built-in plans like Magic Star Night (same seat names)
  const dbEvent = dbEvents.find((e) => e.slug === event.slug && (!e.builtin || !!e.details) && can(access, e.slug, "manage_layout"));
  const canChange = can(access, event.slug, "block_seats");

  if (designing && dbEvent) {
    const builtin = !!dbEvent.builtin;
    // Seats customers have bought or are paying for right now can't disappear
    const locked = new Set(rows.filter((r) => (r.booking_ref && r.booking_ref !== "OWNER") || (r.status === "held" && r.held_until && new Date(r.held_until) > new Date())).map((r) => r.seat_id));
    const tier = (id: string) => event.tiers.find((t) => t.id === id);
    const zoneNotes: Record<string, string> = builtin ? Object.fromEntries(event.tiers.map((t) => [t.id,
      event.agePricing && t.id === "adult" ? `${gbp(t.pricePence)} adult · ${gbp(tier("child")?.pricePence ?? 0)} child` : gbp(t.pricePence)])) : {};
    return (
      <SeatDesigner key={dbEvent.slug} title={`${event.title} ${event.subtitle ?? ""}`.trim()} locked={locked}
        start={builtin ? builtinMap(event) : startingMap(dbEvent)}
        lockedZones={builtin ? new Set(event.tiers.map((t) => t.id)) : undefined} zoneNotes={zoneNotes}
        onClose={() => setDesigning(false)}
        onSave={async (map, total, minPrice) => {
          const r = builtin
            ? await api.updateProgramme(event.slug, { seat_map: map })
            : await api.saveEvent({ ...dbEvent, seat_map: map, capacity: total, price_pence: minPrice, vip_price_pence: null });
          if (!r.ok) return errorText(r.error, r.message);
          await reload?.();
          return null;
        }} />
    );
  }

  // Designed layouts and the Quad are drawn from the stage end: stage at the top, front row first
  const stageTop = event.seatPlan === "custom" || event.seatPlan === "quad";
  const built = buildLayout(event.seatPlan, event);
  const layout = stageTop ? [...built].reverse().map((sec) => ({ ...sec, rows: [...sec.rows].reverse() })) : built;
  const byId = new Map(rows.map((r) => [r.seat_id, r]));
  const view = (id: string, planSold: boolean): SeatView => {
    const r = byId.get(id);
    if (r?.status === "sold") return r.booking_ref === "OWNER" ? "owner" : "customer";
    if (r?.status === "held" && r.held_until && new Date(r.held_until) > new Date()) return "held";
    if (r?.owner_open) return "opened";
    return planSold ? "plan" : "free";
  };
  const counts: Record<SeatView, number> = { free: 0, plan: 0, customer: 0, owner: 0, held: 0, opened: 0 };
  layout.forEach((sec) => sec.rows.forEach((row) => row.seats.forEach((s) => { if (s && !s.hidden) counts[view(s.id, s.state !== "available")]++; })));

  /** Select a whole row or section; tapping again when all are chosen clears them */
  const pickMany = (ids: string[]) => setPicked((p) => {
    const n = new Set(p);
    if (ids.length && ids.every((id) => n.has(id))) ids.forEach((id) => n.delete(id)); else ids.forEach((id) => n.add(id));
    return n;
  });
  const selectable = canChange;
  const idsOf = (seats: (typeof layout)[number]["rows"][number]["seats"]) => seats.filter((s): s is NonNullable<typeof s> => !!s && !s.hidden).map((s) => s.id);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const apply = async (state: "sold" | "open" | "reset") => {
    const ids = [...picked];
    setBusy(true);
    const r = await api.setSeats(event.slug, perf, ids, state);
    setBusy(false);
    if (!r.ok) return setMsg(errorText(r.error, r.message));
    // Seats a customer bought or is paying for right now are never changed by hand
    const done = r.data.changed?.length ?? ids.length, skipped = r.data.skipped ?? [];
    setMsg(`${done} seat${done === 1 ? "" : "s"} ${state === "sold" ? "marked sold" : state === "open" ? "made available" : "reset to the venue plan"}.` +
      (skipped.length ? ` Not changed: ${skipped.join(", ")} (bought by a customer or held at checkout).` : ""));
    setPicked(new Set());
    load();
  };
  const pickedInfo = [...picked].map((id) => byId.get(id)).filter((r): r is SeatRow => !!r && !!r.name);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[2fr_1fr_auto]">
        <Field label="Event">
          <select className={inputCls} value={event.slug} onChange={(e) => setSlug(e.target.value)}>
            {events.map((e) => <option key={e.slug} value={e.slug}>{e.title} {e.subtitle ?? ""} · {fmtDate(e.startsAt)}</option>)}
          </select>
        </Field>
        <Field label="Show">
          <select className={inputCls} value={perf} onChange={(e) => setPerf(e.target.value)}>
            {perfs.map((p) => <option key={p} value={p}>{fmtDate(p, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(p)}</option>)}
          </select>
        </Field>
        {dbEvent ? (
          <button type="button" onClick={() => setDesigning(true)} className="flex h-12 items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-[#111] hover:bg-white/90"><IRows size={16} />Seat builder</button>
        ) : <p className="pb-3 text-[12.5px] text-fg-3">Venue plan built into the site</p>}
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-fg-2">
        {(Object.keys(SEAT_LABELS) as SeatView[]).map((k) => (
          <li key={k} className="flex items-center gap-2"><span className={clsx("h-4 w-4 rounded-[5px]", SEAT_COLORS[k])} />{SEAT_LABELS[k]} <span className="num text-fg-3">{counts[k]}</span></li>
        ))}
        <li className="flex items-center gap-2"><span className="grid h-4 w-4 place-items-center rounded-[5px] border border-tickets text-tickets"><IWheelchair size={11} /></span>Wheelchair space <span className="num text-fg-3">{layout.reduce((n, sec) => n + sec.rows.reduce((m, r) => m + r.seats.filter((x) => x?.accessible && !x.hidden).length, 0), 0)}</span></li>
      </ul>

      <div className="card no-scrollbar overflow-x-auto rounded-[22px] p-5">
        <div className="mx-auto w-max space-y-6">
          {stageTop && (
            <div className="mx-auto w-[min(520px,100%)]">
              <div className="brand-line h-[3px] rounded-full" />
              <p className="mt-2 text-center text-[11px] font-semibold uppercase tracking-[0.5em] text-fg-2">Stage</p>
            </div>
          )}
          {layout.map((sec, si) => (
            <div key={si}>
              <div className="mb-2 flex items-center gap-3">
                <p className="label">{sec.title ?? event.tiers.find((t) => t.id === sec.tierId)?.name ?? sec.tierId}</p>
                {selectable && (() => {
                  const ids = sec.rows.flatMap((r) => idsOf(r.seats));
                  const all = ids.length > 0 && ids.every((id) => picked.has(id));
                  return (
                    <button type="button" onClick={() => pickMany(ids)} aria-pressed={all}
                      className={clsx("flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium", all ? "bg-white text-[#111]" : "bg-tint text-fg-2 hover:text-white")}>
                      <IRows size={13} />{all ? "Section selected" : "Select section"}
                    </button>
                  );
                })()}
              </div>
              <div className="space-y-1.5">
                {sec.rows.map((row) => (
                  <div key={row.row} className="flex items-center justify-center gap-1">
                    {selectable ? (() => {
                      const ids = idsOf(row.seats);
                      const all = ids.length > 0 && ids.every((id) => picked.has(id));
                      return (
                        <button type="button" onClick={() => pickMany(ids)} aria-pressed={all} title={`Select row ${row.row}`} aria-label={`Select row ${row.row}`}
                          className={clsx("num mr-1 grid h-7 min-w-9 shrink-0 place-items-center rounded-full px-1.5 text-[11px] font-semibold", all ? "bg-white text-[#111]" : "bg-tint text-fg-2 hover:bg-white/20 hover:text-white")}>
                          {row.row}
                        </button>
                      );
                    })() : <span className="num w-7 shrink-0 text-[11px] text-fg-3">{row.row}</span>}
                    {row.seats.map((s, i) => {
                      if (!s) return <span key={`gap${i}`} className="w-3" />;
                      if (s.hidden) return <span key={s.id} className="h-7 w-7 shrink-0" />;
                      const v = view(s.id, s.state !== "available");
                      const r = byId.get(s.id);
                      return (
                        <button key={s.id} type="button" onClick={() => selectable && toggle(s.id)} aria-pressed={picked.has(s.id)}
                          title={`${s.id} · ${SEAT_LABELS[v]}${s.accessible ? " · wheelchair space" : ""}${r?.name ? ` · ${r.name} (${r.email})` : ""}`}
                          className={clsx("num grid h-7 w-7 shrink-0 place-items-center rounded-[7px] text-[9.5px] transition-transform", SEAT_COLORS[v], s.accessible && v === "free" && "border-tickets text-tickets", picked.has(s.id) && "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#14143a]")}>
                          {s.accessible ? <IWheelchair size={14} /> : s.number}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {msg && <p className="text-[14px] text-track-fg">{msg}</p>}

      {!canChange ? <p className="text-[13px] text-fg-3">This login can see the seats but not change them.</p> : <div className="sticky bottom-24 z-10 rounded-[22px] bg-[#1b1b55]/95 p-4 shadow-2xl backdrop-blur md:bottom-6">
        <SelectedLine picked={picked} hint="Tap seats, a row letter or “Select section”." />
        {pickedInfo.length > 0 && (
          <ul className="mt-2 space-y-1 text-[13px] text-fg-2">
            {pickedInfo.map((r) => <li key={r.seat_id}><span className="num">{r.seat_id}</span> · {r.name} · {r.email} · <span className="num">{r.booking_ref}</span></li>)}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <ToolButton icon={<ICheck size={17} />} tone="flame" disabled={!picked.size || busy} onClick={() => apply("sold")}>Mark sold</ToolButton>
          <ToolButton icon={<ISeat size={17} />} tone="white" disabled={!picked.size || busy} onClick={() => apply("open")}>Make available</ToolButton>
          <ToolButton icon={<IUndo size={17} />} disabled={!picked.size || busy} onClick={() => apply("reset")}>Reset to venue plan</ToolButton>
          {picked.size > 0 && <ToolButton icon={<IX size={15} />} ghost onClick={() => setPicked(new Set())}>Clear</ToolButton>}
        </div>
      </div>}
    </div>
  );
}

function SelectedLine({ picked, hint }: { picked: Set<string>; hint: string }) {
  if (!picked.size) return <p className="text-[14px] text-fg-3">{hint}</p>;
  const ids = [...picked];
  return (
    <p className="text-[14px]"><b>{ids.length}</b> seat{ids.length === 1 ? "" : "s"} selected: <span className="num text-fg-2">{ids.slice(0, 24).join(", ")}{ids.length > 24 ? ` and ${ids.length - 24} more` : ""}</span></p>
  );
}

function ToolButton({ icon, children, tone, ghost, disabled, onClick }: { icon: React.ReactNode; children: React.ReactNode; tone?: "flame" | "white" | "blue"; ghost?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className={clsx("flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-semibold disabled:opacity-40",
        ghost ? "text-fg-3 hover:text-white" : tone === "flame" ? "bg-flame text-white" : tone === "white" ? "bg-white text-[#111]" : tone === "blue" ? "bg-tickets text-white" : "bg-tint text-white")}>
      {icon}{children}
    </button>
  );
}

/* ---------- Customers ---------- */

const PAYMENT: Record<NonNullable<Booking["payment_status"]>, string> = { none: "No payment taken", pending: "Payment pending", paid: "Paid", refunded: "Refunded" };

export function Customers({ bookings, eventName, access, onCancel }: {
  bookings: Booking[]; eventName: (s: string) => string; access?: Access;
  /** Owner only: cancel a booking (frees its seats) */
  onCancel?: (b: Booking) => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "confirmed" | "cancelled">("all");
  const list = bookings.filter((b) => {
    const t = q.trim().toLowerCase();
    if (show !== "all" && (b.status ?? "confirmed") !== show) return false;
    return !t || [b.name, b.email, b.ref, eventName(b.event_slug), b.seats.join(" ")].some((x) => x.toLowerCase().includes(t));
  });
  // The list only holds what this login may see; download needs its own permission on every event in it
  const canDownload = list.every((b) => can(access, b.event_slug, "download_attendees"));
  const download = () => {
    const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const head = ["Booking ref", "Name", "Email", "Event", "Show", "Seats / tickets", "Quantity", "Total £", "Status", "Payment", "Booked at"];
    const lines = list.map((b) => [b.ref, b.name, b.email, eventName(b.event_slug), `${fmtDate(b.performance)} ${fmtTime(b.performance)}`, b.seats.length ? b.seats.join(" ") : b.label, b.quantity, b.total_pence == null ? "" : (b.total_pence / 100).toFixed(2), b.status ?? "confirmed", PAYMENT[b.payment_status ?? "none"], new Date(b.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" })].map(cell).join(","));
    const blob = new Blob([[head.map(cell).join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `brittix-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input className={clsx(inputCls, "max-w-md flex-1")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, seat or booking ref" />
        <select className={clsx(inputCls, "w-auto")} value={show} onChange={(e) => setShow(e.target.value as typeof show)} aria-label="Booking status">
          <option value="all">All bookings</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option>
        </select>
        {canDownload && <button type="button" onClick={download} disabled={!list.length} className="rounded-full bg-tint px-4 py-3 text-[14px] hover:bg-tint-2 disabled:opacity-40">Download CSV</button>}
        <span className="num text-[13px] text-fg-3">{list.length} of {bookings.length}</span>
      </div>
      <div className="card no-scrollbar overflow-x-auto rounded-[22px]">
        {list.length === 0 ? <p className="p-5 text-[14px] text-fg-3">{bookings.length ? "No matches." : "No customers yet."}</p> : (
          <table className="w-full min-w-[860px] text-left text-[13.5px]">
            <thead className="label">
              <tr className="border-b border-hair">
                {["Name", "Email", "Event", "Show", "Seats", "Total", "Status", "Ref", "Booked", ...(onCancel ? [""] : [])].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {list.map((b) => (
                <tr key={b.ref} className={clsx(b.status === "cancelled" && "opacity-55")}>
                  <td className="px-4 py-3 font-medium">{b.name}</td>
                  <td className="px-4 py-3">{b.email ? <a href={`mailto:${b.email}`} className="underline decoration-white/30">{b.email}</a> : <span className="text-fg-3">Hidden</span>}</td>
                  <td className="max-w-[220px] truncate px-4 py-3">{eventName(b.event_slug)}</td>
                  <td className="num whitespace-nowrap px-4 py-3">{fmtDate(b.performance, { day: "numeric", month: "short" })} · {fmtTime(b.performance)}</td>
                  <td className="num px-4 py-3">{b.seats.length ? b.seats.join(", ") : b.label}</td>
                  <td className="num px-4 py-3">{money(b.total_pence)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={clsx("rounded-full px-2.5 py-1 text-[12px] font-semibold", b.status === "cancelled" ? "bg-flame/15 text-flame-2" : "bg-track text-track-fg")}>{b.status === "cancelled" ? "Cancelled" : "Confirmed"}</span>
                    <span className="mt-1 block text-[11.5px] text-fg-3">{PAYMENT[b.payment_status ?? "none"]}</span>
                  </td>
                  <td className="num whitespace-nowrap px-4 py-3 text-fg-3">{b.ref}</td>
                  <td className="num whitespace-nowrap px-4 py-3 text-fg-3">{new Date(b.created_at).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  {onCancel && <td className="px-4 py-3">{b.status !== "cancelled" && <button type="button" onClick={() => onCancel(b)} className="whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] text-flame-2 hover:bg-flame/10">Cancel</button>}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
