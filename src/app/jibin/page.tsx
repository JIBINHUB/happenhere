"use client";

/**
 * Owner dashboard (brittix.com/jibin). The PIN is checked by Supabase on every call and kept only
 * for this browser tab. Events, seat changes and customer bookings all live in Supabase.
 */
import { RowsSkeleton } from "@/components/skeletons";
import { eventKeys } from "@/lib/event-files";
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { DbEvent, EventItem, fmtDate, fmtTime, mergeEvents } from "@/lib/data";
import {
  Booking, Organiser, StorageInfo, adminDeleteEvent, adminLogin, adminOverview, adminResetPassword, adminSaveEvent, adminSeats, adminSetOrganiser, adminSetSeats, adminStorage, adminCreateOrganiser, adminDeleteOrganiser, adminSetAccess, adminCancelBooking, adminActivity, adminUpdateProgramme, Grant, LogEntry, PERMS, PRESETS, Perm, presetOf,
} from "@/lib/admin-api";
import { adminScan, adminScanStats, adminStorageEvents, type EventStorage } from "@/lib/admin-api";
import { Scanner, type ScanApi } from "@/components/ticket-scanner";
import { OwnerAnalytics } from "@/components/owner-analytics";
import { img } from "@/lib/data";
import { Customers, DashApi, DashboardFrame, Events, Field, PurgeResult, Seats, errorText, inputCls } from "@/components/dashboard";

const PIN_KEY = "bx.owner";

export default function OwnerDashboard() {
  const [pin, setPin] = useState<string | null>(null);
  useEffect(() => setPin(sessionStorage.getItem(PIN_KEY)), []);
  const signOut = () => { sessionStorage.removeItem(PIN_KEY); setPin(null); };
  if (!pin) return <PinGate onOk={(p) => { sessionStorage.setItem(PIN_KEY, p); setPin(p); }} />;
  return <Dashboard pin={pin} onSignOut={signOut} />;
}

/* ---------- PIN screen ---------- */

function PinGate({ onOk }: { onOk: (pin: string) => void }) {
  const [digits, setDigits] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = useCallback(async (p: string) => {
    setBusy(true);
    const r = await adminLogin(p);
    setBusy(false);
    if (r.ok) onOk(p);
    else { setError(errorText(r.error)); setDigits(""); }
  }, [onOk]);

  const press = (k: string) => {
    if (busy) return;
    setError("");
    if (k === "del") return setDigits((d) => d.slice(0, -1));
    const next = (digits + k).slice(0, 4);
    setDigits(next);
    if (next.length === 4) submit(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("del");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="grid min-h-dvh place-items-center px-6 pb-24">
      <div className="w-full max-w-[320px] text-center">
        <p className="label">Brittix owner</p>
        <h1 className="font-display mt-2 text-[30px] leading-[1.05]">Enter your PIN</h1>
        <div className="mt-8 flex justify-center gap-4" aria-live="polite" aria-label={`${digits.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={clsx("h-3.5 w-3.5 rounded-full transition-colors", i < digits.length ? "bg-flame" : "bg-white/15", error && "bg-flame-2/60")} />
          ))}
        </div>
        <p role="alert" className="mt-4 h-5 text-[13px] text-flame-2">{busy ? <span className="text-fg-3">Checking…</span> : error}</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k) =>
            k === "" ? <span key="blank" /> : (
              <button key={k} type="button" onClick={() => press(k)} aria-label={k === "del" ? "Delete" : k}
                className="num grid h-16 place-items-center rounded-[20px] bg-tint text-[24px] font-medium transition-colors hover:bg-tint-2 active:bg-white/20">
                {k === "del" ? "⌫" : k}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Dashboard ---------- */

const TABS = ["overview", "events", "seats", "customers", "scan", "organisers", "activity", "storage"] as const;
type Tab = (typeof TABS)[number];

function Dashboard({ pin, onSignOut }: { pin: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [dbEvents, setDbEvents] = useState<DbEvent[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [organisers, setOrganisers] = useState<Organiser[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const r = await adminOverview(pin);
    if (!r.ok) {
      if (r.error === "pin") return onSignOut();
      return setError(errorText(r.error));
    }
    setError("");
    setDbEvents(r.data.events);
    setBookings(r.data.bookings);
    setOrganisers(r.data.organisers ?? []);
    setGrants(r.data.grants ?? []);
    setRemoved(r.data.removed ?? []);
    setLoaded(true);
  }, [pin, onSignOut]);

  useEffect(() => {
    reload();
    const id = setInterval(reload, 30000);
    return () => clearInterval(id);
  }, [reload]);

  const api = useMemo<DashApi>(() => ({
    saveEvent: (e) => adminSaveEvent(pin, e),
    deleteEvent: (s) => adminDeleteEvent(pin, s),
    seats: (s, p) => adminSeats(pin, s, p),
    setSeats: (s, p, ids, st) => adminSetSeats(pin, s, p, ids, st),
    updateProgramme: (s, patch) => adminUpdateProgramme(pin, s, patch),
    uploadAuth: { "x-owner-pin": pin },
  }), [pin]);

  // Every event in the database (built-in ones included, hidden ones too), with the code copy for any not in it
  const allEvents = useMemo<EventItem[]>(() => mergeEvents([...dbEvents, ...removed.map((slug) => ({ slug, removed: true }) as DbEvent)]), [dbEvents, removed]);
  const eventName = (slug: string) => {
    const e = allEvents.find((x) => x.slug === slug);
    return e ? `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}` : slug;
  };
  const ownerOf = (e: DbEvent) => {
    const o = organisers.find((x) => x.id === e.organiser_id);
    return o ? (o.company || o.name) : e.builtin ? "Brittix" : "You";
  };
  const cancelBooking = async (b: Booking) => {
    if (!confirm(`Cancel booking ${b.ref} for ${b.name} (${b.seats.length ? b.seats.join(", ") : b.label})? Its seats go back on sale straight away. This can't be undone.`)) return;
    const r = await adminCancelBooking(pin, b.ref);
    if (!r.ok) alert(errorText(r.error, r.message));
    reload();
  };
  const purge = async (slug: string): Promise<PurgeResult> => {
    const r = await fetch("/api/events/purge", { method: "POST", headers: { "x-owner-pin": pin, "content-type": "application/json" }, body: JSON.stringify({ slug, confirm: slug }) }).catch(() => null);
    const d = r ? await r.json().catch(() => null) : null;
    return r?.ok && d?.ok ? d : { ok: false, error: d?.error ?? "Couldn't reach Brittix. Check the connection and try again." };
  };
  const waiting = organisers.filter((o) => o.status === "pending").length;
  const scanApi = useMemo<ScanApi>(() => ({ scan: (s, c) => adminScan(pin, s, c), stats: (s) => adminScanStats(pin, s) }), [pin]);

  return (
    <DashboardFrame minimal label="Owner" title="Brittix" tabs={TABS} tab={tab} setTab={setTab} onSignOut={onSignOut} error={error} loaded={loaded}>
      {waiting > 0 && tab !== "organisers" && (
        <button type="button" onClick={() => setTab("organisers")} className="mb-5 w-full rounded-[16px] bg-sun/15 px-4 py-3 text-left text-[14px] text-sun">
          {waiting} organiser{waiting > 1 ? "s are" : " is"} waiting for approval. Tap to review.
        </button>
      )}
      {tab === "overview" && <OwnerAnalytics bookings={bookings} events={allEvents} organisers={organisers.length} />}
      {tab === "events" && <Events api={api} dbEvents={dbEvents} reload={reload} ownerOf={ownerOf} defaultOrganiser="Brittix" purge={purge} bookingsFor={(s) => bookings.filter((b) => b.event_slug === s).length} />}
      {tab === "seats" && <Seats api={api} events={allEvents.filter((e) => e.seating === "reserved")} dbEvents={dbEvents} reload={reload} />}
      {tab === "customers" && <Customers bookings={bookings} eventName={eventName} onCancel={cancelBooking} />}
      {tab === "activity" && <Activity pin={pin} eventName={eventName} />}
      {tab === "storage" && <Storage pin={pin} events={allEvents} />}
      {tab === "scan" && <Scanner api={scanApi} events={allEvents} />}
      {tab === "organisers" && <Organisers pin={pin} organisers={organisers} grants={grants} dbEvents={dbEvents} bookings={bookings} reload={reload} eventName={eventName} />}
    </DashboardFrame>
  );
}

/* ---------- Organisers ---------- */

const STATUS_STYLE: Record<Organiser["status"], string> = {
  pending: "bg-sun/20 text-sun",
  approved: "bg-track text-track-fg",
  blocked: "bg-flame/20 text-flame-2",
};
const STATUS_LABEL: Record<Organiser["status"], string> = { pending: "Waiting", approved: "Approved", blocked: "Blocked" };

function Organisers({ pin, organisers, grants, dbEvents, bookings, reload, eventName }: { pin: string; organisers: Organiser[]; grants: Grant[]; dbEvents: DbEvent[]; bookings: Booking[]; reload: () => Promise<void>; eventName: (s: string) => string }) {
  const [msg, setMsg] = useState("");
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", company: "", login: "", password: "" });
  const create = async () => {
    const r = await adminCreateOrganiser(pin, f);
    if (!r.ok) return setMsg(errorText(r.error, r.message));
    setMsg(`Login made for ${f.name}. Now give them their event below. They log in at brittix.com/login.`);
    setF({ name: "", company: "", login: "", password: "" });
    setAdding(false);
    reload();
  };
  const setAccess = async (o: Organiser, slug: string, perms: Perm[]) => {
    if (!perms.length && !confirm(`Remove ${o.name}'s access to ${eventName(slug)}?`)) return;
    const r = await adminSetAccess(pin, o.id, slug, perms);
    if (!r.ok) setMsg(errorText(r.error, r.message));
    reload();
  };
  const removeAccount = async (o: Organiser) => {
    if (!confirm(`Delete ${o.name}'s account (${o.email})? They are signed out on every device and can't log in again. This can't be undone. Their own events are hidden and kept for you, with their bookings.`)) return;
    const r = await adminDeleteOrganiser(pin, o.id);
    setMsg(r.ok ? `${o.name}'s account was deleted.` : errorText(r.error, r.message));
    reload();
  };
  const setStatus = async (o: Organiser, status: Organiser["status"]) => {
    if (status === "blocked" && !confirm(`Block ${o.name}? They'll be logged out and their events disappear from the website.`)) return;
    const r = await adminSetOrganiser(pin, o.id, status);
    setMsg(r.ok ? `${o.name} is now ${STATUS_LABEL[status].toLowerCase()}.` : errorText(r.error, r.message));
    reload();
  };
  const reset = async (o: Organiser) => {
    const p = prompt(`New password for ${o.name} (at least 4 characters). Tell them the new password yourself.`);
    if (!p) return;
    const r = await adminResetPassword(pin, o.id, p);
    setMsg(r.ok ? `Password changed for ${o.name}.` : errorText(r.error, r.message));
  };
  const stats = (id: string) => {
    const slugs = new Set([...dbEvents.filter((e) => e.organiser_id === id).map((e) => e.slug), ...grants.filter((g) => g.organiser_id === id).map((g) => g.slug)]);
    const own = bookings.filter((b) => slugs.has(b.event_slug) && b.status !== "cancelled");
    return { events: slugs.size, tickets: own.reduce((n, b) => n + b.quantity, 0), revenue: own.reduce((n, b) => n + (b.total_pence ?? 0), 0) };
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-fg-3">Organisers sign up at <b className="text-fg">brittix.com/organise</b>, or you make a login for them here.</p>
        <button type="button" onClick={() => setAdding(!adding)} className="rounded-full bg-flame px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-flame-2">{adding ? "Cancel" : "+ Make a login"}</button>
      </div>
      {adding && (
        <form className="card grid grid-cols-1 gap-3 rounded-[22px] p-5 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create(); }}>
          <Field label="Name *"><input className={inputCls} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Devon Star Limited" /></Field>
          <Field label="Company"><input className={inputCls} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field>
          <Field label="Login (email or ID) *"><input className={inputCls} required autoCapitalize="none" autoComplete="off" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} /></Field>
          <Field label="Password * (4+ characters)"><input className={inputCls} required autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <p className="text-[12.5px] text-fg-3 md:col-span-2">The login is ready straight away (no approval needed). Then use “Give access to an event” to give them full control of their party. They log in at brittix.com/login.</p>
          <button type="submit" className="h-12 rounded-full bg-white text-[15px] font-semibold text-[#111] md:col-span-2">Make login</button>
        </form>
      )}
      {msg && <p className="text-[14px] text-track-fg">{msg}</p>}
      <div className="card overflow-hidden rounded-[22px]">
        {organisers.length === 0 ? <p className="p-5 text-[14px] text-fg-3">No organisers yet.</p> : (
          <ul className="divide-y divide-white/8">
            {organisers.map((o) => {
              const s = stats(o.id);
              return (
                <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                  <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                    <p className="truncate text-[15px] font-medium">{o.name}{o.company && <span className="text-fg-3"> · {o.company}</span>}</p>
                    <p className="truncate text-[12.5px] text-fg-3">
                      <a href={`mailto:${o.email}`} className="underline decoration-white/30">{o.email}</a>{o.phone && ` · ${o.phone}`} · joined {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <p className="num mt-0.5 text-[12.5px] text-fg-2">{s.events} event{s.events === 1 ? "" : "s"} · {s.tickets} tickets · {s.revenue ? `£${(s.revenue / 100).toFixed(2)}` : "£0"}</p>
                  </div>
                  <span className={clsx("rounded-full px-3 py-1 text-[12px] font-semibold", STATUS_STYLE[o.status])}>{STATUS_LABEL[o.status]}</span>
                  {o.status !== "approved" && <button type="button" onClick={() => setStatus(o, "approved")} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#111]">Approve</button>}
                  {o.status !== "blocked" && <button type="button" onClick={() => setStatus(o, "blocked")} className="rounded-full px-3 py-1.5 text-[13px] text-flame-2 hover:bg-flame/10">Block</button>}
                  <button type="button" onClick={() => reset(o)} className="rounded-full bg-tint px-3.5 py-1.5 text-[13px] hover:bg-tint-2">New password</button>
                  <button type="button" onClick={() => removeAccount(o)} className="rounded-full px-3 py-1.5 text-[13px] text-flame-2 hover:bg-flame/10">Delete account</button>
                  <AccessEditor organiser={o} grants={grants.filter((g) => g.organiser_id === o.id)} dbEvents={dbEvents} eventName={eventName} setAccess={setAccess} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Which events an organiser can manage, and what they may do on each. */
function AccessEditor({ organiser: o, grants, dbEvents, eventName, setAccess }: {
  organiser: Organiser; grants: Grant[]; dbEvents: DbEvent[]; eventName: (s: string) => string; setAccess: (o: Organiser, slug: string, perms: Perm[]) => Promise<void>;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const own = dbEvents.filter((e) => e.organiser_id === o.id);
  const free = dbEvents.filter((e) => e.organiser_id !== o.id && !grants.some((g) => g.slug === e.slug));
  return (
    <div className="w-full space-y-2">
      <p className="label">Event access</p>
      {own.length > 0 && <p className="text-[12.5px] text-fg-3">Their own events (full control): {own.map((e) => e.title).join(", ")}</p>}
      {grants.map((g) => {
        const preset = presetOf(g.perms);
        return (
          <div key={g.slug} className="rounded-[16px] bg-tint p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 basis-full truncate text-[14px] font-medium sm:flex-1 sm:basis-auto">{eventName(g.slug)}</p>
              <select className="h-9 rounded-full bg-white/10 px-3 text-[13px]" value={preset} aria-label={`Access level for ${eventName(g.slug)}`}
                onChange={(e) => { const p = PRESETS.find((x) => x.id === e.target.value); if (p) setAccess(o, g.slug, p.perms); else setOpen(g.slug); }}>
                {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                <option value="custom">Custom</option>
              </select>
              <button type="button" onClick={() => setOpen(open === g.slug ? null : g.slug)} className="rounded-full px-3 py-1.5 text-[12.5px] text-fg-2 hover:bg-white/10">{open === g.slug ? "Done" : "Permissions"}</button>
              <button type="button" onClick={() => setAccess(o, g.slug, [])} className="rounded-full px-3 py-1.5 text-[12.5px] text-flame-2 hover:bg-flame/10">Remove</button>
            </div>
            {open === g.slug ? (
              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {PERMS.map(([id, label]) => (
                  <label key={id} className="flex items-center gap-2 text-[13px]">
                    <input type="checkbox" className="h-4 w-4 accent-[#ff5a24]" checked={g.perms.includes(id)}
                      onChange={(e) => setAccess(o, g.slug, e.target.checked ? [...g.perms, id] : g.perms.filter((x) => x !== id))} />
                    {label}
                  </label>
                ))}
                <p className="text-[12px] text-fg-3 sm:col-span-2">Deleting the event always stays with you.</p>
              </div>
            ) : <p className="mt-1 text-[12px] text-fg-3">{PRESETS.find((p) => p.id === preset)?.note ?? `${g.perms.length} permissions`}</p>}
          </div>
        );
      })}
      {free.length > 0 && (
        <select className="h-10 w-full max-w-full rounded-full bg-tint px-4 text-[13px] sm:w-auto" value="" aria-label={`Give ${o.name} access to an event`}
          onChange={(e) => e.target.value && setAccess(o, e.target.value, PRESETS[2].perms)}>
          <option value="">+ Give access to an event…</option>
          {free.map((e) => <option key={e.slug} value={e.slug}>{e.title} {e.subtitle} · {fmtDate(e.starts_at)}</option>)}
        </select>
      )}
    </div>
  );
}

/* ---------- Activity ---------- */

const ACTION: Record<string, string> = {
  "event.create": "Made an event", "event.edit": "Edited an event", "event.delete": "Deleted an event", "event.programme": "Changed pictures or prices", "event.seatplan": "Changed the seat plan",
  "seats.sold": "Marked seats sold", "seats.open": "Made seats available", "seats.reset": "Reset seats to the plan",
  "booking.cancel": "Cancelled a booking", "access.set": "Changed event access",
  "account.password": "Changed their password", "account.approved": "Approved an account", "account.blocked": "Blocked an account", "account.pending": "Set an account to waiting", "account.delete": "Deleted an account",
};

/** Plain-words summary of what changed */
function describe(l: LogEntry) {
  const a = l.after ?? {}, b = l.before ?? {};
  if (l.action.startsWith("seats.")) {
    const seats = (a.seats as string[] | undefined) ?? [], skipped = (a.skipped as string[] | undefined) ?? [];
    return `${seats.join(", ") || "none"}${a.performance ? ` · show ${fmtDate(String(a.performance))} ${fmtTime(String(a.performance))}` : ""}${skipped.length ? ` · not changed (customers'): ${skipped.join(", ")}` : ""}`;
  }
  if (l.action === "access.set") return `${String(a.organiser ?? b.organiser)}: ${(a.perms as string[] | null)?.length ? presetName(a.perms as Perm[]) : "access removed"}`;
  if (l.action === "event.purge") return `${String(a.title ?? "Event")} deleted completely · ${a.bookings ?? 0} bookings, ${a.seats ?? 0} seat records, ${a.scans ?? 0} scans`;
  if (l.action === "booking.cancel") return `${String(b.ref)} · ${String(b.name)} · ${((b.seats as string[]) ?? []).join(", ")}`;
  if (l.action.startsWith("account.")) return String(b.login ?? "");
  if (l.action === "event.edit") {
    const keys = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]) && k !== "created_at");
    return keys.length ? keys.map((k) => `${k.replace(/_/g, " ")}: ${short(b[k])} → ${short(a[k])}`).join(" · ") : "no changes";
  }
  return "";
}
const presetName = (perms: Perm[]) => PRESETS.find((p) => p.id === presetOf(perms))?.name ?? `custom (${perms.length} permissions)`;
const short = (v: unknown) => { const t = v == null || v === "" ? "empty" : String(v); return t.length > 40 ? `${t.slice(0, 40)}…` : t; };

function Activity({ pin, eventName }: { pin: string; eventName: (s: string) => string }) {
  const [log, setLog] = useState<LogEntry[] | null>(null);
  const [err, setErr] = useState("");
  const [who, setWho] = useState("");
  useEffect(() => { adminActivity(pin).then((r) => (r.ok ? setLog(r.data.log) : setErr(errorText(r.error, r.message)))); }, [pin]);
  if (err) return <p className="text-flame-2">{err}</p>;
  if (!log) return <RowsSkeleton rows={6} />;
  const people = [...new Set(log.map((l) => l.actor))];
  const list = who ? log.filter((l) => l.actor === who) : log;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-[14px] text-fg-3">Every change made in a dashboard: who, which event, what changed and when. Customer bookings aren&apos;t listed here.</p>
        <select className="h-10 rounded-full bg-tint px-4 text-[13px]" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Who">
          <option value="">Everyone</option>
          {people.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>
      <div className="card overflow-hidden rounded-[22px]">
        {list.length === 0 ? <p className="p-5 text-[14px] text-fg-3">Nothing yet.</p> : (
          <ul className="divide-y divide-white/8">
            {list.map((l) => (
              <li key={l.id} className="px-5 py-3.5">
                <p className="text-[14px]"><b className="font-semibold">{l.actor}</b> · {ACTION[l.action] ?? l.action}{l.event_slug && <> · <span className="text-fg-2">{eventName(l.event_slug)}</span></>}</p>
                <p className="mt-0.5 break-words text-[12.5px] text-fg-3"><span className="num">{new Date(l.at).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>{describe(l) && ` · ${describe(l)}`}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------- Storage ---------- */

const MB = 1024 * 1024, GB = 1024 * MB;
// Free allowances: live database (500 MB) and Leaf Storage (10 GB)
const DB_LIMIT = 500 * MB, R2_LIMIT = 10 * GB;
const size = (b: number) => (b >= GB ? `${(b / GB).toFixed(2)} GB` : b >= MB ? `${(b / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function Meter({ title, used, limit, note, children }: { title: string; used: number; limit: number; note: string; children?: React.ReactNode }) {
  const pct = Math.min(100, (used / limit) * 100);
  return (
    <div className="card rounded-[22px] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[16px] font-semibold">{title}</p>
        <p className="num text-[13px] text-fg-3">{pct < 0.1 ? "<0.1" : pct.toFixed(1)}% used</p>
      </div>
      <p className="num mt-3 text-[28px] font-semibold leading-none">{size(limit - used)} <span className="text-[15px] font-normal text-fg-3">left</span></p>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10" role="meter" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label={`${title} used`}>
        <div className={clsx("h-full rounded-full", pct > 85 ? "bg-flame" : "bg-track-fg")} style={{ width: `${Math.max(pct, 0.6)}%` }} />
      </div>
      <p className="num mt-2 text-[13px] text-fg-2">{size(used)} used of {size(limit)}</p>
      <p className="mt-1 text-[12.5px] text-fg-3">{note}</p>
      {children}
    </div>
  );
}

type Part = { bytes: number; files: number };
type Leaf = Record<string, Part>;

/** Database tables in plain words, grouped like a photo app keeps them */
const DB_GROUPS: { title: string; note: string; tables: Record<string, string> }[] = [
  { title: "Accounts", note: "Customer logins", tables: { members: "Customer accounts", member_sessions: "Logged-in devices", member_attempts: "Wrong-password log" } },
  { title: "Saved things", note: "Tickets, saved events, follows, parties, profiles", tables: { member_data: "Saved per account" } },
  { title: "Events and tickets", note: "What's on sale and who booked", tables: { events: "Events", bookings: "Bookings", seat_status: "Seats sold or held" } },
  { title: "Organisers", note: "Dashboard logins", tables: { organisers: "Organiser accounts", organiser_events: "Event access", org_sessions: "Logged-in devices", org_attempts: "Wrong-password log" } },
  { title: "Parties", note: "Parties shown on Brittix", tables: { public_parties: "Listed parties", party_loves: "Loves" } },
  { title: "Owner and security", note: "This dashboard", tables: { admin_settings: "Owner settings", admin_attempts: "Wrong-PIN log", activity_log: "Activity log" } },
];
const R2_KINDS: [string, string][] = [
  ["photos", "Website photos"], ["smallPhotos", "Small photo copies"], ["people", "People photos"], ["smallPeople", "Small people copies"],
  ["artists", "Artist photos"], ["posters", "Event posters"], ["uploads", "Posters uploaded in dashboards"], ["avatars", "Profile pictures"], ["backups", "Data backups"], ["other", "Other files"],
];

function Flow() {
  const steps = [
    ["Database", "Brittix database", "Accounts, passwords, follows, tickets, saved things, events and bookings. Small facts and the address of each picture."],
    ["Picture storage", "Brittix storage", "Every photo and poster file, in full size and small copies."],
    ["Fast delivery", "Brittix network", "Pictures are cached close to each visitor, so pages load quickly everywhere."],
  ];
  return (
    <div className="card rounded-[22px] p-5 lg:col-span-2">
      <p className="text-[16px] font-semibold">How Brittix stores things</p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {steps.map(([t, where, what], i) => (
          <li key={t} className="rounded-[16px] bg-white/[0.05] p-4">
            <p className="label">{i + 1} · {t}</p>
            <p className="mt-1.5 text-[14.5px] font-semibold">{where}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-fg-3">{what}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PerEvent({ events, files, rows }: { events: EventItem[]; files: { key: string; bytes: number }[] | null; rows: EventStorage[] | null }) {
  const [open, setOpen] = useState(false);
  const byKey = new Map((files ?? []).map((f) => [f.key, f.bytes]));
  const used = new Set<string>();
  const list = events.map((e) => {
    const keys = eventKeys(e);
    (files ?? []).forEach((f) => f.key.startsWith(`site/events/${e.slug}/`) && keys.add(f.key));
    let picBytes = 0, pics = 0;
    keys.forEach((k) => { const b = byKey.get(k); if (b != null) { picBytes += b; pics++; used.add(k); } });
    const r = rows?.find((x) => x.slug === e.slug);
    const dataBytes = r ? r.event_bytes + r.booking_bytes + r.seat_bytes : 0;
    return { e, pics, picBytes, dataBytes, bookings: r?.booking_rows ?? 0, seats: r?.seat_rows ?? 0, total: picBytes + dataBytes };
  }).sort((a, b) => b.total - a.total);
  const shared = (files ?? []).filter((f) => !used.has(f.key));
  const sharedBytes = shared.reduce((n, f) => n + f.bytes, 0);
  const max = Math.max(1, ...list.map((x) => x.total));
  const shown = open ? list : list.slice(0, 6);
  return (
    <div className="card rounded-[22px] p-5 lg:col-span-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[16px] font-semibold">Each event</p>
          <p className="mt-1 text-[13px] text-fg-3">Its pictures in Brittix storage, and its details, bookings and seats in the database.</p>
        </div>
        <p className="flex items-center gap-4 text-[12px] text-fg-3">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[image:var(--aurora)]" />Pictures</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky" />Data</span>
        </p>
      </div>
      {files === null && rows === null ? <div className="mt-4"><RowsSkeleton /></div> : (
        <ul className="mt-4 divide-y divide-white/8">
          {shown.map(({ e, pics, picBytes, dataBytes, bookings, seats, total }) => (
            <li key={e.slug} className="flex items-center gap-3 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(e.thumb || e.cover, 120)} alt="" className="h-11 w-11 shrink-0 rounded-[10px] bg-white/10 object-cover" onError={(ev) => { ev.currentTarget.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[14px] font-semibold">{e.title}</span>
                  <span className="num shrink-0 text-[13px] text-fg-2">{total ? size(total) : "—"}</span>
                </div>
                <div className="mt-1.5 flex h-[6px] overflow-hidden rounded-full bg-white/[0.06]" style={{ width: `${Math.max(4, (total / max) * 100)}%` }}>
                  <span className="h-full bg-[image:var(--aurora)]" style={{ width: `${total ? (picBytes / total) * 100 : 0}%` }} />
                  <span className="h-full bg-sky" style={{ width: `${total ? (dataBytes / total) * 100 : 0}%` }} />
                </div>
                <p className="num mt-1 truncate text-[11.5px] text-fg-3">
                  {pics ? `${pics} picture${pics === 1 ? "" : "s"} · ${size(picBytes)}` : "No pictures"}{files === null ? " (shown on brittix.com)" : ""} — data {size(dataBytes || 0)} · {bookings} booking{bookings === 1 ? "" : "s"} · {seats} seat record{seats === 1 ? "" : "s"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.length > 6 && <button type="button" onClick={() => setOpen(!open)} className="mt-2 text-[13px] text-fg-2 hover:text-white">{open ? "Show fewer" : `Show all ${list.length} events`}</button>}
      {files && <p className="num mt-3 border-t border-white/8 pt-3 text-[12.5px] text-fg-3">Shared site pictures (people, artists, home page and other photos not tied to one event): {shared.length.toLocaleString("en-GB")} files · {size(sharedBytes)}</p>}
    </div>
  );
}

function Storage({ pin, events }: { pin: string; events: EventItem[] }) {
  const [eventFiles, setEventFiles] = useState<{ key: string; bytes: number }[] | null>(null);
  const [perEvent, setPerEvent] = useState<EventStorage[] | null>(null);
  const [db, setDb] = useState<StorageInfo | null>(null);
  const [leaf, setLeaf] = useState<Leaf | null | undefined>(undefined);
  const [biggest, setBiggest] = useState<{ key: string; bytes: number }[]>([]);
  const [latest, setLatest] = useState<string | null>(null);
  const [backups, setBackups] = useState<{ key: string; bytes: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const auth = useMemo(() => ({ "x-owner-pin": pin }), [pin]);

  const load = useCallback(() => {
    adminStorage(pin).then((r) => (r.ok ? setDb(r.data) : setError(errorText(r.error))));
    adminStorageEvents(pin).then((r) => setPerEvent(r.ok ? r.data.events : []));
    fetch("/api/storage", { headers: auth, cache: "no-store" })
      .then((r) => r.json())
      .then((j: { r2?: Leaf | null; biggest?: { key: string; bytes: number }[]; latest?: string | null; files?: { key: string; bytes: number }[] }) => { setLeaf(j.r2 ?? null); setBiggest(j.biggest ?? []); setLatest(j.latest ?? null); setEventFiles(j.files ?? null); })
      .catch(() => setLeaf(null));
    fetch("/api/backup", { headers: auth, cache: "no-store" })
      .then((r) => r.json()).then((j: { backups?: { key: string; bytes: number }[] }) => setBackups(j.backups ?? [])).catch(() => {});
  }, [pin, auth]);
  useEffect(load, [load]);

  const backUp = async () => {
    setBusy(true);
    const r = await fetch("/api/backup", { method: "POST", headers: auth }).catch(() => null);
    setBusy(false);
    setMsg(r?.ok ? "Backup saved in Brittix storage." : "Couldn't make a backup. Please try again.");
    load();
  };
  const download = async (key: string) => {
    const r = await fetch(`/api/backup?key=${encodeURIComponent(key)}`, { headers: auth });
    if (!r.ok) return setMsg("Couldn't download that backup.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await r.blob());
    a.download = key.slice(8);
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const when = (key: string) => {
    const m = key.match(/brittix-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})/);
    return m ? new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}Z`).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : key;
  };

  if (error) return <p className="text-flame-2">{error}</p>;
  const used = leaf ? Object.values(leaf).reduce((n, p) => n + p.bytes, 0) : 0;
  const files = leaf ? Object.values(leaf).reduce((n, p) => n + p.files, 0) : 0;
  const known = new Set(DB_GROUPS.flatMap((g) => Object.keys(g.tables)));
  const byName = new Map((db?.tables ?? []).map((t) => [t.name, t]));
  const groups = [
    ...DB_GROUPS,
    { title: "Other", note: "", tables: Object.fromEntries((db?.tables ?? []).filter((t) => !known.has(t.name)).map((t) => [t.name, t.name])) },
  ].map((g) => {
    const rows = Object.entries(g.tables).map(([k, label]) => ({ label, t: byName.get(k) })).filter((r) => r.t);
    return { ...g, rows, bytes: rows.reduce((n, r) => n + r.t!.bytes, 0) };
  }).filter((g) => g.rows.length);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Flow />
      <PerEvent events={events} files={eventFiles} rows={perEvent} />
      {db ? (
        <Meter title="Brittix database" used={db.db_bytes} limit={DB_LIMIT} note={`${db.tables.length} tables. Free plan allowance 500 MB.`}>
          <div className="mt-4 space-y-3">
            {groups.map((g) => (
              <details key={g.title} className="group rounded-[14px] bg-white/[0.04] px-3.5 py-2.5" open={g.title === "Accounts" || g.title === "Saved things"}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span><span className="text-[14px] font-semibold">{g.title}</span>{g.note && <span className="block text-[12px] text-fg-3">{g.note}</span>}</span>
                  <span className="num shrink-0 text-[13px] text-fg-2">{size(g.bytes)}</span>
                </summary>
                <ul className="mt-2 divide-y divide-white/8 text-[13px]">
                  {g.rows.map(({ label, t }) => (
                    <li key={t!.name} className="flex justify-between py-1.5"><span>{label} <span className="num text-fg-3">· {t!.rows.toLocaleString("en-GB")} {t!.rows === 1 ? "row" : "rows"}</span></span><span className="num text-fg-3">{size(t!.bytes)}</span></li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </Meter>
      ) : <RowsSkeleton rows={2} />}
      {leaf === undefined ? <RowsSkeleton rows={2} />
        : leaf ? (
          <Meter title="Brittix storage" used={used} limit={R2_LIMIT} note={`${files.toLocaleString("en-GB")} pictures and files. Free plan allowance 10 GB.${latest ? ` Last upload ${new Date(latest).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.` : ""}`}>
            <ul className="mt-4 divide-y divide-white/8 text-[13.5px]">
              {R2_KINDS.filter(([k]) => leaf[k]).map(([k, name]) => (
                <li key={k} className="flex justify-between py-2"><span>{name} <span className="num text-fg-3">· {leaf[k].files} file{leaf[k].files === 1 ? "" : "s"}</span></span><span className="num text-fg-2">{size(leaf[k].bytes)}</span></li>
              ))}
            </ul>
            {biggest.length > 0 && (
              <>
                <p className="label mt-5">Biggest files</p>
                <ul className="mt-1.5 space-y-1 text-[12.5px]">
                  {biggest.map((b) => (
                    <li key={b.key} className="flex justify-between gap-3"><span className="truncate text-fg-3">{b.key}</span><span className="num shrink-0 text-fg-2">{size(b.bytes)}</span></li>
                  ))}
                </ul>
              </>
            )}
          </Meter>
        ) : (
          <div className="card rounded-[22px] p-5">
            <p className="text-[16px] font-semibold">Brittix storage</p>
            <p className="mt-3 text-[14px] text-fg-2">Picture storage isn&apos;t reachable here. It works on brittix.com.</p>
          </div>
        )}
      <div className="card rounded-[22px] p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[16px] font-semibold">Data backups</p>
            <p className="mt-1 text-[13px] text-fg-3">A full copy of events, bookings, customers, seats and organisers, saved in Brittix storage.</p>
          </div>
          <button type="button" onClick={backUp} disabled={busy || !leaf} className="rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#111] disabled:opacity-40">{busy ? "Backing up…" : "Back up now"}</button>
        </div>
        {msg && <p className="mt-3 text-[14px] text-track-fg">{msg}</p>}
        {backups.length === 0 ? <p className="mt-4 text-[14px] text-fg-3">No backups yet.</p> : (
          <ul className="mt-3 divide-y divide-white/8 text-[13.5px]">
            {backups.slice(0, 20).map((b) => (
              <li key={b.key} className="flex items-center justify-between gap-3 py-2.5">
                <span className="num">{when(b.key)} <span className="text-fg-3">· {size(b.bytes)}</span></span>
                <button type="button" onClick={() => download(b.key)} className="rounded-full bg-tint px-3.5 py-1.5 text-[13px] hover:bg-tint-2">Download</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
