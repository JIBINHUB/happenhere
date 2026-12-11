"use client";

/**
 * Owner dashboard (brittix.com/jibin). The PIN is checked by Supabase on every call and kept only
 * for this browser tab. Events, seat changes and customer bookings all live in Supabase.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { DbEvent, EVENTS, EventItem, buildLayout, dbToEvent, fmtDate, fmtTime, gbp, performancesFor } from "@/lib/data";
import { AdminError, Booking, SeatRow, adminDeleteEvent, adminLogin, adminOverview, adminSaveEvent, adminSeats, adminSetSeats } from "@/lib/admin-api";

const PIN_KEY = "bx.owner";
const money = (p: number) => (p ? gbp(p) : "£0");
const errorText = (e: AdminError, m?: string) =>
  e === "locked" ? "Too many wrong PINs. Try again in 15 minutes." : e === "pin" ? "Wrong PIN." : e === "invalid" ? `Please check the details${m ? `: ${m}` : "."}` : "Couldn't reach the database. Check your connection.";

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

type Tab = "overview" | "events" | "seats" | "customers";

function Dashboard({ pin, onSignOut }: { pin: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [dbEvents, setDbEvents] = useState<DbEvent[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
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
    setLoaded(true);
  }, [pin, onSignOut]);

  useEffect(() => {
    reload();
    const id = setInterval(reload, 30000);
    return () => clearInterval(id);
  }, [reload]);

  // Built-in events plus the ones made here (hidden ones too)
  const allEvents = useMemo<EventItem[]>(() => [...EVENTS, ...dbEvents.map(dbToEvent)], [dbEvents]);
  const eventName = (slug: string) => {
    const e = allEvents.find((x) => x.slug === slug);
    return e ? `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}` : slug;
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-40 pt-8 md:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Brittix owner</p>
          <h1 className="font-display mt-1 text-[32px] leading-[1.05] md:text-[44px]">Dashboard</h1>
        </div>
        <button type="button" onClick={onSignOut} className="rounded-full bg-tint px-4 py-2 text-[13px] hover:bg-tint-2">Lock</button>
      </header>

      <nav className="no-scrollbar mt-6 flex gap-2 overflow-x-auto" aria-label="Dashboard sections">
        {(["overview", "events", "seats", "customers"] as Tab[]).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
            className={clsx("shrink-0 rounded-full px-5 py-2.5 text-[14px] font-medium capitalize transition-colors", tab === t ? "bg-white text-[#111]" : "bg-tint text-fg-2 hover:bg-tint-2")}>
            {t}
          </button>
        ))}
      </nav>

      {error && <p role="alert" className="mt-4 rounded-[16px] bg-flame/15 px-4 py-3 text-[14px] text-flame-2">{error}</p>}
      {!loaded && !error && <p className="mt-10 text-fg-3">Loading…</p>}

      {loaded && (
        <div className="mt-6">
          {tab === "overview" && <Overview bookings={bookings} events={allEvents} dbCount={dbEvents.length} eventName={eventName} />}
          {tab === "events" && <Events pin={pin} dbEvents={dbEvents} reload={reload} />}
          {tab === "seats" && <Seats pin={pin} events={allEvents.filter((e) => e.seating === "reserved")} />}
          {tab === "customers" && <Customers bookings={bookings} eventName={eventName} />}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card rounded-[22px] p-5">
      <p className="label">{label}</p>
      <p className="num mt-2 text-[30px] font-semibold leading-none">{value}</p>
      {note && <p className="mt-2 text-[12.5px] text-fg-3">{note}</p>}
    </div>
  );
}

/* ---------- Overview ---------- */

function Overview({ bookings, events, dbCount, eventName }: { bookings: Booking[]; events: EventItem[]; dbCount: number; eventName: (s: string) => string }) {
  const revenue = bookings.reduce((n, b) => n + b.total_pence, 0);
  const tickets = bookings.reduce((n, b) => n + b.quantity, 0);
  const today = new Date().toDateString();
  const todays = bookings.filter((b) => new Date(b.created_at).toDateString() === today);
  const bySlug = new Map<string, { revenue: number; tickets: number }>();
  bookings.forEach((b) => {
    const x = bySlug.get(b.event_slug) ?? { revenue: 0, tickets: 0 };
    bySlug.set(b.event_slug, { revenue: x.revenue + b.total_pence, tickets: x.tickets + b.quantity });
  });
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Money taken" value={money(revenue)} note={`${money(todays.reduce((n, b) => n + b.total_pence, 0))} today`} />
        <Stat label="Tickets sold" value={String(tickets)} note={`${todays.reduce((n, b) => n + b.quantity, 0)} today`} />
        <Stat label="Orders" value={String(bookings.length)} />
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
                  <span className="num shrink-0 text-fg-2">{v.tickets} tickets · {money(v.revenue)}</span>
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

/** Shrinks a chosen photo to at most 1400px wide JPEG so it can be stored with the event. */
function shrinkImage(file: File): Promise<string> {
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
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    im.src = url;
  });
}

function Events({ pin, dbEvents, reload }: { pin: string; dbEvents: DbEvent[]; reload: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const edit = (e: DbEvent) => {
    const { date, time } = isoToLondon(e.starts_at);
    setDraft({
      slug: e.slug, title: e.title, subtitle: e.subtitle, category: e.category, city: e.city, venue: e.venue, address: e.address,
      date, time, seating: e.seating, price: String(e.price_pence / 100), vipPrice: e.vip_price_pence != null ? String(e.vip_price_pence / 100) : "",
      capacity: String(e.capacity), organiser: e.organiser, description: e.description, image: e.image, onSale: !!e.on_sale,
    });
    setMsg("");
  };

  const toRow = (d: Draft): DbEvent => ({
    slug: d.slug ?? slugify(`${d.title} ${d.city} ${d.date.slice(0, 4)}`),
    title: d.title.trim(), subtitle: d.subtitle.trim(), category: d.category, city: d.city.trim(), venue: d.venue.trim(), address: d.address.trim(),
    starts_at: londonToIso(d.date, d.time), seating: d.seating,
    price_pence: Math.round(Number(d.price) * 100), vip_price_pence: d.seating === "reserved" && d.vipPrice !== "" ? Math.round(Number(d.vipPrice) * 100) : null,
    capacity: Math.max(1, Math.round(Number(d.capacity) || 1)), organiser: d.organiser.trim(), description: d.description.trim(), image: d.image, on_sale: d.onSale,
  });

  const save = async () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.city.trim() || !draft.venue.trim() || !draft.date || draft.price === "") return setMsg("Add a title, city, venue, date and price.");
    if (!draft.slug && dbEvents.some((e) => e.slug === toRow(draft).slug)) return setMsg("An event with this name, city and year already exists.");
    setSaving(true);
    const r = await adminSaveEvent(pin, toRow(draft));
    setSaving(false);
    if (!r.ok) return setMsg(errorText(r.error, r.message));
    setDraft(null);
    setMsg("Saved.");
    reload();
  };

  const toggle = async (e: DbEvent) => {
    const r = await adminSaveEvent(pin, { ...e, on_sale: !e.on_sale });
    if (!r.ok) setMsg(errorText(r.error, r.message));
    reload();
  };

  const remove = async (e: DbEvent) => {
    if (!confirm(`Delete "${e.title}"? Bookings already made are kept.`)) return;
    const r = await adminDeleteEvent(pin, e.slug);
    if (!r.ok) setMsg(errorText(r.error));
    reload();
  };

  if (draft) return <EventForm draft={draft} setDraft={setDraft} save={save} saving={saving} msg={msg} cancel={() => { setDraft(null); setMsg(""); }} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-fg-3">Events you make here appear on the website when they&apos;re <b className="text-fg">On sale</b>.</p>
        <button type="button" onClick={() => { setDraft({ ...emptyDraft }); setMsg(""); }} className="rounded-full bg-flame px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-flame-2">+ New event</button>
      </div>
      {msg && <p className="text-[14px] text-track-fg">{msg}</p>}

      <div className="card overflow-hidden rounded-[22px]">
        <p className="border-b border-hair px-5 py-4 text-[16px] font-semibold">Your events</p>
        {dbEvents.length === 0 ? <p className="px-5 py-5 text-[14px] text-fg-3">No events yet. Press “New event” to make one.</p> : (
          <ul className="divide-y divide-white/8">
            {dbEvents.map((e) => (
              <li key={e.slug} className="flex flex-wrap items-center gap-4 px-5 py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.image || "/photos/sm/party-arena.jpg"} alt="" className="h-14 w-14 shrink-0 rounded-[14px] object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{e.title} {e.subtitle}</p>
                  <p className="num truncate text-[12.5px] text-fg-3">{fmtDate(e.starts_at, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {fmtTime(e.starts_at)} · {e.venue}, {e.city} · {e.seating === "reserved" ? "Seated" : "Standing"} · {money(e.price_pence)}</p>
                </div>
                <button type="button" onClick={() => toggle(e)} aria-pressed={!!e.on_sale}
                  className={clsx("rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold", e.on_sale ? "bg-track text-track-fg" : "bg-white/10 text-fg-3")}>
                  {e.on_sale ? "On sale" : "Hidden"}
                </button>
                {e.on_sale && <a href={`/events/${e.slug}`} target="_blank" rel="noreferrer" className="text-[13px] underline">View</a>}
                <button type="button" onClick={() => edit(e)} className="rounded-full bg-tint px-3.5 py-1.5 text-[13px] hover:bg-tint-2">Edit</button>
                <button type="button" onClick={() => remove(e)} className="rounded-full px-3 py-1.5 text-[13px] text-flame-2 hover:bg-flame/10">Delete</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card overflow-hidden rounded-[22px]">
        <p className="border-b border-hair px-5 py-4 text-[16px] font-semibold">Built-in events <span className="text-[13px] font-normal text-fg-3">(part of the website code)</span></p>
        <ul className="divide-y divide-white/8">
          {EVENTS.map((e) => (
            <li key={e.slug} className="flex items-center gap-4 px-5 py-3">
              <p className="min-w-0 flex-1 truncate text-[14px]">{e.title} {e.subtitle}</p>
              <span className="num shrink-0 text-[12.5px] text-fg-3">{fmtDate(e.startsAt)} · {e.onSale ? "On sale" : "Coming soon"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
const inputCls = "h-12 w-full rounded-[16px] border border-hair bg-tint px-4 text-[15px] outline-none placeholder:text-fg-3 focus:border-white/40";

function EventForm({ draft, setDraft, save, saving, msg, cancel }: { draft: Draft; setDraft: (d: Draft) => void; save: () => void; saving: boolean; msg: string; cancel: () => void }) {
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
        <Field label="Category">
          <select className={inputCls} value={draft.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Organiser"><input className={inputCls} value={draft.organiser} onChange={(e) => set("organiser", e.target.value)} placeholder="Brittix" /></Field>
        <Field label="Venue *"><input className={inputCls} value={draft.venue} onChange={(e) => set("venue", e.target.value)} placeholder="The Quad Theatre" /></Field>
        <Field label="City *"><input className={inputCls} value={draft.city} onChange={(e) => set("city", e.target.value)} placeholder="Plymouth" /></Field>
        <Field label="Address" className="md:col-span-2"><input className={inputCls} value={draft.address} onChange={(e) => set("address", e.target.value)} placeholder="Street, postcode" /></Field>
        <Field label="Date *"><input type="date" className={inputCls} value={draft.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label="Start time (UK) *"><input type="time" className={inputCls} value={draft.time} onChange={(e) => set("time", e.target.value)} /></Field>
        <Field label="Tickets">
          <select className={inputCls} value={draft.seating} onChange={(e) => set("seating", e.target.value as Draft["seating"])}>
            <option value="reserved">Seated (seat map)</option>
            <option value="general">Standing / general admission</option>
          </select>
        </Field>
        <Field label={draft.seating === "reserved" ? "Number of seats *" : "Number of tickets *"}><input type="number" min={1} className={inputCls} value={draft.capacity} onChange={(e) => set("capacity", e.target.value)} /></Field>
        <Field label="Ticket price £ *"><input type="number" min={0} step="0.01" className={inputCls} value={draft.price} onChange={(e) => set("price", e.target.value)} placeholder="15" /></Field>
        {draft.seating === "reserved" && (
          <Field label="VIP price £ (front 2 rows, optional)"><input type="number" min={0} step="0.01" className={inputCls} value={draft.vipPrice} onChange={(e) => set("vipPrice", e.target.value)} placeholder="Leave empty for no VIP" /></Field>
        )}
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
                try { set("image", await shrinkImage(f)); } catch { /* unreadable file: keep the old picture */ }
                setImgBusy(false);
              }} />
            {imgBusy && <span className="text-[13px] text-fg-3">Preparing…</span>}
            {draft.image && <button type="button" onClick={() => set("image", "")} className="text-[13px] text-fg-3 underline">Remove</button>}
          </div>
        </Field>
      </div>
      <label className="flex items-center gap-3 text-[15px]">
        <input type="checkbox" checked={draft.onSale} onChange={(e) => set("onSale", e.target.checked)} className="h-5 w-5 accent-[#ff5a24]" />
        On sale (show it on the website)
      </label>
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
  free: "Available", plan: "Sold before Brittix", customer: "Sold to a customer", owner: "Marked sold by you", held: "Held at checkout", opened: "Opened by you",
};

function Seats({ pin, events }: { pin: string; events: EventItem[] }) {
  const [slug, setSlug] = useState(events[0]?.slug ?? "");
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
    const r = await adminSeats(pin, event.slug, perf);
    if (r.ok) setRows(r.data.seats);
    else setMsg(errorText(r.error));
  }, [pin, event, perf]);
  useEffect(() => { setPicked(new Set()); setMsg(""); load(); }, [load]);

  if (!event) return <p className="text-fg-3">No seated events yet.</p>;

  const layout = buildLayout(event.seatPlan, event);
  const byId = new Map(rows.map((r) => [r.seat_id, r]));
  const view = (id: string, planSold: boolean): SeatView => {
    const r = byId.get(id);
    if (r?.status === "sold") return r.booking_ref === "OWNER" ? "owner" : "customer";
    if (r?.status === "held" && r.held_until && new Date(r.held_until) > new Date()) return "held";
    if (r?.owner_open) return "opened";
    return planSold ? "plan" : "free";
  };
  const counts: Record<SeatView, number> = { free: 0, plan: 0, customer: 0, owner: 0, held: 0, opened: 0 };
  layout.forEach((sec) => sec.rows.forEach((row) => row.seats.forEach((s) => { if (s) counts[view(s.id, s.state !== "available")]++; })));

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const apply = async (state: "sold" | "open" | "reset") => {
    const ids = [...picked];
    const customers = ids.filter((id) => view(id, false) === "customer");
    if (customers.length && state !== "sold" && !confirm(`${customers.join(", ")} ${customers.length > 1 ? "were" : "was"} bought by a customer. Make ${customers.length > 1 ? "them" : "it"} available anyway? Their booking stays in Customers.`)) return;
    setBusy(true);
    const r = await adminSetSeats(pin, event.slug, perf, ids, state);
    setBusy(false);
    if (!r.ok) return setMsg(errorText(r.error));
    setMsg(`${ids.length} seat${ids.length > 1 ? "s" : ""} ${state === "sold" ? "marked sold" : state === "open" ? "made available" : "reset to the venue plan"}.`);
    setPicked(new Set());
    load();
  };
  const pickedInfo = [...picked].map((id) => byId.get(id)).filter((r): r is SeatRow => !!r && !!r.name);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[2fr_1fr]">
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
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-fg-2">
        {(Object.keys(SEAT_LABELS) as SeatView[]).map((k) => (
          <li key={k} className="flex items-center gap-2"><span className={clsx("h-4 w-4 rounded-[5px]", SEAT_COLORS[k])} />{SEAT_LABELS[k]} <span className="num text-fg-3">{counts[k]}</span></li>
        ))}
      </ul>

      <div className="card no-scrollbar overflow-x-auto rounded-[22px] p-5">
        <div className="mx-auto w-max space-y-6">
          {layout.map((sec, si) => (
            <div key={si}>
              <p className="label mb-2">{sec.title ?? event.tiers.find((t) => t.id === sec.tierId)?.name ?? sec.tierId}</p>
              <div className="space-y-1.5">
                {sec.rows.map((row) => (
                  <div key={row.row} className="flex items-center gap-1">
                    <span className="num w-7 shrink-0 text-[11px] text-fg-3">{row.row}</span>
                    {row.seats.map((s, i) => {
                      if (!s) return <span key={`gap${i}`} className="w-3" />;
                      const v = view(s.id, s.state !== "available");
                      const r = byId.get(s.id);
                      return (
                        <button key={s.id} type="button" onClick={() => toggle(s.id)} aria-pressed={picked.has(s.id)}
                          title={`${s.id} · ${SEAT_LABELS[v]}${r?.name ? ` · ${r.name} (${r.email})` : ""}`}
                          className={clsx("num grid h-7 w-7 shrink-0 place-items-center rounded-[7px] text-[9.5px] transition-transform", SEAT_COLORS[v], picked.has(s.id) && "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#14143a]")}>
                          {s.number}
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

      <div className="sticky bottom-24 z-10 rounded-[22px] bg-[#1b1b55]/95 p-4 shadow-2xl backdrop-blur md:bottom-6">
        <p className="text-[14px]">{picked.size ? <><b>{picked.size}</b> selected: <span className="num text-fg-2">{[...picked].join(", ")}</span></> : <span className="text-fg-3">Tap seats to select them.</span>}</p>
        {pickedInfo.length > 0 && (
          <ul className="mt-2 space-y-1 text-[13px] text-fg-2">
            {pickedInfo.map((r) => <li key={r.seat_id}><span className="num">{r.seat_id}</span> · {r.name} · {r.email} · <span className="num">{r.booking_ref}</span></li>)}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!picked.size || busy} onClick={() => apply("sold")} className="rounded-full bg-flame px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-40">Mark sold</button>
          <button type="button" disabled={!picked.size || busy} onClick={() => apply("open")} className="rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-[#111] disabled:opacity-40">Make available</button>
          <button type="button" disabled={!picked.size || busy} onClick={() => apply("reset")} className="rounded-full bg-tint px-4 py-2.5 text-[14px] disabled:opacity-40">Reset to venue plan</button>
          {picked.size > 0 && <button type="button" onClick={() => setPicked(new Set())} className="px-3 py-2.5 text-[14px] text-fg-3">Clear</button>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Customers ---------- */

function Customers({ bookings, eventName }: { bookings: Booking[]; eventName: (s: string) => string }) {
  const [q, setQ] = useState("");
  const list = bookings.filter((b) => {
    const t = q.trim().toLowerCase();
    return !t || [b.name, b.email, b.ref, eventName(b.event_slug), b.seats.join(" ")].some((x) => x.toLowerCase().includes(t));
  });
  const download = () => {
    const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const head = ["Booking ref", "Name", "Email", "Event", "Show", "Seats / tickets", "Quantity", "Total £", "Booked at"];
    const lines = list.map((b) => [b.ref, b.name, b.email, eventName(b.event_slug), `${fmtDate(b.performance)} ${fmtTime(b.performance)}`, b.seats.length ? b.seats.join(" ") : b.label, b.quantity, (b.total_pence / 100).toFixed(2), new Date(b.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" })].map(cell).join(","));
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
        <button type="button" onClick={download} disabled={!list.length} className="rounded-full bg-tint px-4 py-3 text-[14px] hover:bg-tint-2 disabled:opacity-40">Download CSV</button>
        <span className="num text-[13px] text-fg-3">{list.length} of {bookings.length}</span>
      </div>
      <div className="card no-scrollbar overflow-x-auto rounded-[22px]">
        {list.length === 0 ? <p className="p-5 text-[14px] text-fg-3">{bookings.length ? "No matches." : "No customers yet."}</p> : (
          <table className="w-full min-w-[860px] text-left text-[13.5px]">
            <thead className="label">
              <tr className="border-b border-hair">
                {["Name", "Email", "Event", "Show", "Seats", "Total", "Ref", "Booked"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {list.map((b) => (
                <tr key={b.ref}>
                  <td className="px-4 py-3 font-medium">{b.name}</td>
                  <td className="px-4 py-3"><a href={`mailto:${b.email}`} className="underline decoration-white/30">{b.email}</a></td>
                  <td className="max-w-[220px] truncate px-4 py-3">{eventName(b.event_slug)}</td>
                  <td className="num whitespace-nowrap px-4 py-3">{fmtDate(b.performance, { day: "numeric", month: "short" })} · {fmtTime(b.performance)}</td>
                  <td className="num px-4 py-3">{b.seats.length ? b.seats.join(", ") : b.label}</td>
                  <td className="num px-4 py-3">{money(b.total_pence)}</td>
                  <td className="num whitespace-nowrap px-4 py-3 text-fg-3">{b.ref}</td>
                  <td className="num whitespace-nowrap px-4 py-3 text-fg-3">{new Date(b.created_at).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
