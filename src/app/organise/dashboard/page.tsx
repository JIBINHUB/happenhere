"use client";

/**
 * Organiser dashboard (brittix.com/organise/dashboard). Organisers sign up with email + password; the owner
 * approves them in /jibin. Supabase checks the login token on every call and only returns their own events.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { DbEvent, EventItem, dbToEvent } from "@/lib/data";
import type { Booking, Organiser, Perm } from "@/lib/admin-api";
import { orgDeleteEvent, orgLogin, orgLogout, orgMe, orgOverview, orgSaveEvent, orgSeats, orgSetSeats, orgSignup } from "@/lib/org-api";
import { Customers, DashApi, DashboardFrame, Events, Field, Overview, Seats, errorText, inputCls } from "@/components/dashboard";

const TOKEN_KEY = "bx.org";

export default function OrganiserDashboard() {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Organiser | null>(null);
  const [checking, setChecking] = useState(true);

  const signOut = useCallback(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) orgLogout(t);
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setMe(null);
  }, []);

  const check = useCallback(async (t: string) => {
    const r = await orgMe(t);
    if (r.ok) { setToken(t); setMe(r.data.organiser); }
    else if (r.error === "session") { localStorage.removeItem(TOKEN_KEY); setToken(null); setMe(null); }
    setChecking(false);
  }, []);

  useEffect(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) check(t); else setChecking(false);
  }, [check]);

  if (checking) return <p className="mx-auto max-w-[1240px] px-4 pt-16 text-fg-3 md:px-8">Loading…</p>;
  if (!token || !me) return <AuthScreen onIn={(t, o) => { localStorage.setItem(TOKEN_KEY, t); setToken(t); setMe(o); }} />;
  if (me.status !== "approved") return <Waiting me={me} onRefresh={() => check(token)} onSignOut={signOut} />;
  return <Dashboard token={token} me={me} onSignOut={signOut} />;
}

/* ---------- Log in / create account ---------- */

function AuthScreen({ onIn }: { onIn: (token: string, o: Organiser) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [f, setF] = useState({ name: "", company: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });

  const submit = async () => {
    setError("");
    if (mode === "signup" && f.password.length < 8) return setError("Choose a password with at least 8 characters.");
    setBusy(true);
    const r = mode === "login" ? await orgLogin(f.email, f.password) : await orgSignup(f);
    setBusy(false);
    if (r.ok) onIn(r.data.token, r.data.organiser);
    else setError(errorText(r.error, r.message));
  };

  return (
    <div className="mx-auto grid min-h-[78vh] max-w-[440px] place-items-center px-4 py-10">
      <form className="card w-full space-y-4 rounded-[26px] p-6 md:p-8" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div>
          <p className="label">Brittix for organisers</p>
          <h1 className="font-display mt-2 text-[30px] leading-[1.05]">{mode === "signup" ? "Start selling tickets" : "Welcome back"}</h1>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-tint p-1" role="tablist">
          {(["signup", "login"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); }}
              className={clsx("h-10 rounded-full text-[14px] font-medium", mode === m ? "bg-white text-[#111]" : "text-fg-2")}>
              {m === "signup" ? "Create account" : "Log in"}
            </button>
          ))}
        </div>
        {mode === "signup" && (
          <>
            <Field label="Your name *"><input className={inputCls} required autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Company or promoter name"><input className={inputCls} autoComplete="organization" value={f.company} onChange={(e) => set("company", e.target.value)} placeholder="Shown on your events" /></Field>
          </>
        )}
        <Field label={mode === "signup" ? "Email *" : "Email or login ID"}>
          <input type={mode === "signup" ? "email" : "text"} className={inputCls} required autoCapitalize="none" autoComplete={mode === "signup" ? "email" : "username"} value={f.email} onChange={(e) => set("email", e.target.value)} />
        </Field>
        {mode === "signup" && <Field label="Phone"><input type="tel" className={inputCls} autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>}
        <Field label={mode === "signup" ? "Password * (8+ characters)" : "Password"}>
          <input type="password" className={inputCls} required autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={(e) => set("password", e.target.value)} />
        </Field>
        {error && <p role="alert" className="text-[14px] text-flame-2">{error}</p>}
        <button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-flame text-[15px] font-semibold text-white hover:bg-flame-2 disabled:opacity-50">
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
        </button>
        {mode === "login" && <p className="text-center text-[12.5px] text-fg-3">Forgot your password? Ask Brittix to set a new one.</p>}
      </form>
    </div>
  );
}

function Waiting({ me, onRefresh, onSignOut }: { me: Organiser; onRefresh: () => void; onSignOut: () => void }) {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-[480px] place-items-center px-4 py-10 text-center">
      <div className="card w-full rounded-[26px] p-8">
        <p className="label">Brittix for organisers</p>
        <h1 className="font-display mt-2 text-[28px] leading-[1.1]">Thanks, {me.name.split(" ")[0]}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-fg-2">
          Your account is waiting for approval from Brittix. Once it&apos;s approved you can create events, set up seats and see your customers here.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={onRefresh} className="rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#111]">Check again</button>
          <button type="button" onClick={onSignOut} className="rounded-full bg-tint px-5 py-2.5 text-[14px]">Log out</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Dashboard ---------- */

const TABS = ["overview", "events", "seats", "customers"] as const;
type Tab = (typeof TABS)[number];

function Dashboard({ token, me, onSignOut }: { token: string; me: Organiser; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [dbEvents, setDbEvents] = useState<DbEvent[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [access, setAccess] = useState<Record<string, Perm[]>>({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const r = await orgOverview(token);
    if (!r.ok) {
      if (r.error === "session") return onSignOut();
      return setError(errorText(r.error));
    }
    setError("");
    setDbEvents(r.data.events);
    setAccess(r.data.access ?? {});
    setBookings(r.data.bookings);
    setLoaded(true);
  }, [token, onSignOut]);

  useEffect(() => {
    reload();
    const id = setInterval(reload, 30000);
    return () => clearInterval(id);
  }, [reload]);

  const api = useMemo<DashApi>(() => ({
    saveEvent: (e) => orgSaveEvent(token, e),
    deleteEvent: (s) => orgDeleteEvent(token, s),
    seats: (s, p) => orgSeats(token, s, p),
    setSeats: (s, p, ids, st) => orgSetSeats(token, s, p, ids, st),
    uploadAuth: { "x-org-token": token },
  }), [token]);

  // Every event this login can see: ones Brittix gave them (e.g. Magic Star Night) and ones they made.
  // `access` says what they may do on each; Supabase checks it again on every call.
  const events = useMemo<EventItem[]>(() => dbEvents.map(dbToEvent), [dbEvents]);
  const managed = useMemo(() => dbEvents.filter((e) => e.organiser_id !== me.id).map(dbToEvent), [dbEvents, me.id]);
  const eventName = (slug: string) => {
    const e = events.find((x) => x.slug === slug);
    return e ? `${e.title}${e.subtitle ? ` ${e.subtitle}` : ""}` : slug;
  };

  return (
    <DashboardFrame label={me.company || me.name} title="Your dashboard" tabs={TABS} tab={tab} setTab={setTab} onSignOut={onSignOut} signOutLabel="Log out" error={error} loaded={loaded}>
      {tab === "overview" && <Overview bookings={bookings} events={events} dbCount={dbEvents.filter((e) => e.organiser_id === me.id).length} eventName={eventName} />}
      {tab === "events" && <Events api={api} dbEvents={dbEvents} reload={reload} managed={managed} defaultOrganiser={me.company || me.name} access={access} me={me.id} />}
      {tab === "seats" && <Seats api={api} events={events.filter((e) => e.seating === "reserved")} dbEvents={dbEvents} reload={reload} access={access} />}
      {tab === "customers" && <Customers bookings={bookings} eventName={eventName} access={access} />}
    </DashboardFrame>
  );
}
