"use client";

/**
 * Owner dashboard (brittix.com/jibin). The PIN is checked by Supabase on every call and kept only
 * for this browser tab. Events, seat changes and customer bookings all live in Supabase.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { DbEvent, EVENTS, EventItem, dbToEvent } from "@/lib/data";
import {
  Booking, Organiser, StorageInfo, adminDeleteEvent, adminLogin, adminOverview, adminResetPassword, adminSaveEvent, adminSeats, adminSetOrganiser, adminSetSeats, adminStorage,
} from "@/lib/admin-api";
import { Customers, DashApi, DashboardFrame, Events, Overview, Seats, errorText } from "@/components/dashboard";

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

const TABS = ["overview", "events", "seats", "customers", "organisers", "storage"] as const;
type Tab = (typeof TABS)[number];

function Dashboard({ pin, onSignOut }: { pin: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [dbEvents, setDbEvents] = useState<DbEvent[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [organisers, setOrganisers] = useState<Organiser[]>([]);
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
    uploadAuth: { "x-owner-pin": pin },
  }), [pin]);

  // Built-in events plus the ones made in dashboards (hidden ones too)
  const allEvents = useMemo<EventItem[]>(() => [...EVENTS, ...dbEvents.map(dbToEvent)], [dbEvents]);
  const eventName = (slug: string) => {
    const e = allEvents.find((x) => x.slug === slug);
    return e ? `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}` : slug;
  };
  const ownerOf = (e: DbEvent) => {
    const o = organisers.find((x) => x.id === e.organiser_id);
    return o ? (o.company || o.name) : "You";
  };
  const waiting = organisers.filter((o) => o.status === "pending").length;

  return (
    <DashboardFrame label="Brittix owner" title="Dashboard" tabs={TABS} tab={tab} setTab={setTab} onSignOut={onSignOut} error={error} loaded={loaded}>
      {waiting > 0 && tab !== "organisers" && (
        <button type="button" onClick={() => setTab("organisers")} className="mb-5 w-full rounded-[16px] bg-sun/15 px-4 py-3 text-left text-[14px] text-sun">
          {waiting} organiser{waiting > 1 ? "s are" : " is"} waiting for approval. Tap to review.
        </button>
      )}
      {tab === "overview" && <Overview bookings={bookings} events={allEvents} dbCount={dbEvents.length} eventName={eventName} />}
      {tab === "events" && <Events api={api} dbEvents={dbEvents} reload={reload} showBuiltIn ownerOf={ownerOf} defaultOrganiser="Brittix" />}
      {tab === "seats" && <Seats api={api} events={allEvents.filter((e) => e.seating === "reserved")} />}
      {tab === "customers" && <Customers bookings={bookings} eventName={eventName} />}
      {tab === "storage" && <Storage pin={pin} />}
      {tab === "organisers" && <Organisers pin={pin} organisers={organisers} dbEvents={dbEvents} bookings={bookings} reload={reload} />}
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

function Organisers({ pin, organisers, dbEvents, bookings, reload }: { pin: string; organisers: Organiser[]; dbEvents: DbEvent[]; bookings: Booking[]; reload: () => Promise<void> }) {
  const [msg, setMsg] = useState("");
  const setStatus = async (o: Organiser, status: Organiser["status"]) => {
    if (status === "blocked" && !confirm(`Block ${o.name}? They'll be logged out and their events disappear from the website.`)) return;
    const r = await adminSetOrganiser(pin, o.id, status);
    setMsg(r.ok ? `${o.name} is now ${STATUS_LABEL[status].toLowerCase()}.` : errorText(r.error, r.message));
    reload();
  };
  const reset = async (o: Organiser) => {
    const p = prompt(`New password for ${o.name} (at least 8 characters). Tell them the new password yourself.`);
    if (!p) return;
    const r = await adminResetPassword(pin, o.id, p);
    setMsg(r.ok ? `Password changed for ${o.name}.` : errorText(r.error, r.message));
  };
  const stats = (id: string) => {
    const slugs = new Set(dbEvents.filter((e) => e.organiser_id === id).map((e) => e.slug));
    const own = bookings.filter((b) => slugs.has(b.event_slug));
    return { events: slugs.size, tickets: own.reduce((n, b) => n + b.quantity, 0), revenue: own.reduce((n, b) => n + b.total_pence, 0) };
  };
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-fg-3">Organisers sign up at <b className="text-fg">brittix.com/organise</b>. Approve them here before their events can go on sale.</p>
      {msg && <p className="text-[14px] text-track-fg">{msg}</p>}
      <div className="card overflow-hidden rounded-[22px]">
        {organisers.length === 0 ? <p className="p-5 text-[14px] text-fg-3">No organisers yet.</p> : (
          <ul className="divide-y divide-white/8">
            {organisers.map((o) => {
              const s = stats(o.id);
              return (
                <li key={o.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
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
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------- Storage ---------- */

const MB = 1024 * 1024, GB = 1024 * MB;
// Free allowances: Supabase free plan database and Cloudflare R2 free tier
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

function Storage({ pin }: { pin: string }) {
  const [db, setDb] = useState<StorageInfo | null>(null);
  const [r2, setR2] = useState<{ bytes: number; files: number } | null | undefined>(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    adminStorage(pin).then((r) => (r.ok ? setDb(r.data) : setError(errorText(r.error))));
    fetch("/api/storage", { headers: { "x-owner-pin": pin }, cache: "no-store" })
      .then((r) => r.json()).then((j: { r2?: { bytes: number; files: number } | null }) => setR2(j.r2 ?? null)).catch(() => setR2(null));
  }, [pin]);
  if (error) return <p className="text-flame-2">{error}</p>;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {db ? (
        <Meter title="Database (Supabase)" used={db.db_bytes} limit={DB_LIMIT} note="Events, bookings, customers, seats and organisers. Free plan allowance.">
          <ul className="mt-4 divide-y divide-white/8 text-[13.5px]">
            {db.tables.map((t) => (
              <li key={t.name} className="flex justify-between py-2"><span>{t.name} <span className="num text-fg-3">· {t.rows} rows</span></span><span className="num text-fg-2">{size(t.bytes)}</span></li>
            ))}
          </ul>
        </Meter>
      ) : <div className="card rounded-[22px] p-5 text-fg-3">Loading database…</div>}
      {r2 === undefined ? <div className="card rounded-[22px] p-5 text-fg-3">Loading R2…</div>
        : r2 ? (
          <Meter title="Images (Cloudflare R2)" used={r2.bytes} limit={R2_LIMIT} note="Event posters and photos uploaded in the dashboards. Free tier allowance.">
            <p className="num mt-4 text-[13.5px]">{r2.files} image{r2.files === 1 ? "" : "s"} stored</p>
          </Meter>
        ) : (
          <div className="card rounded-[22px] p-5">
            <p className="text-[16px] font-semibold">Images (Cloudflare R2)</p>
            <p className="mt-3 text-[14px] text-fg-2">R2 isn&apos;t switched on yet. Until it is, uploaded posters are saved inside the database.</p>
          </div>
        )}
      <p className="text-[12.5px] text-fg-3 lg:col-span-2">The website&apos;s own photos (about 13 MB) are part of the site itself on Cloudflare and don&apos;t use either allowance.</p>
    </div>
  );
}
