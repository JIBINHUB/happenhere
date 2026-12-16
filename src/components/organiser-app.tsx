"use client";

/**
 * Organiser dashboard, shown at brittix.com/login and /dashboard (login only) and /organise/dashboard (sign up too). Organisers sign up with email + password; the owner
 * approves them in /jibin. Supabase checks the login token on every call and only returns their own events.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { DbEvent, EventItem, dbToEvent } from "@/lib/data";
import type { Booking, Organiser, Perm } from "@/lib/admin-api";
import { orgUpdateProgramme, orgChangePassword, orgDeleteEvent, orgLogin, orgLogoutAll, orgLogout, orgMe, orgOverview, orgSaveEvent, orgSeats, orgSetSeats, orgSignup } from "@/lib/org-api";
import { MEMBER_KEY, memberViaOrg, rememberAvatar } from "@/lib/member-api";
import { Customers, DashApi, DashboardFrame, Events, Field, Overview, Seats, errorText, inputCls } from "@/components/dashboard";

const TOKEN_KEY = "bx.org";

/** loginOnly: a plain login page (accounts are made by Brittix or on /organise/dashboard) */
export function OrganiserApp({ loginOnly = false }: { loginOnly?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Organiser | null>(null);
  const [checking, setChecking] = useState(true);

  const signOut = useCallback(() => {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) orgLogout(t);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(MEMBER_KEY); // one login: Profile logs out too
    rememberAvatar(null);
    window.dispatchEvent(new Event("bx:org"));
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

  // Logged in on /login: move to the dashboard address
  useEffect(() => { if (token && me && path === "/login") router.replace("/dashboard"); }, [token, me, path, router]);

  if (checking) return <p className="mx-auto max-w-[1240px] px-4 pt-16 text-fg-3 md:px-8">Loading…</p>;
  if (!token || !me) return <AuthScreen loginOnly={loginOnly} onIn={(t, o) => {
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setMe(o);
    window.dispatchEvent(new Event("bx:org"));
    // one login: the organiser's Profile is logged in too
    if (!localStorage.getItem(MEMBER_KEY)) void memberViaOrg(t).then((r) => { if (r.ok) { localStorage.setItem(MEMBER_KEY, r.data.token); rememberAvatar(r.data.member.avatar); } });
  }} />;
  if (me.status !== "approved") return <Waiting me={me} onRefresh={() => check(token)} onSignOut={signOut} />;
  return <Dashboard token={token} me={me} onSignOut={signOut} />;
}

/* ---------- Log in / create account ---------- */

function AuthScreen({ onIn, loginOnly }: { onIn: (token: string, o: Organiser) => void; loginOnly: boolean }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [f, setF] = useState({ name: "", company: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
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
          <h1 className="font-display mt-2 text-[30px] leading-[1.05]">{mode === "signup" ? "Start selling tickets" : loginOnly ? "Log in to your dashboard" : "Welcome back"}</h1>
          {loginOnly && <p className="mt-2 text-[14px] text-fg-2">See your event, tickets, seats and customers.</p>}
        </div>
        {!loginOnly && <div className="grid grid-cols-2 gap-1 rounded-full bg-tint p-1" role="tablist">
          {(["signup", "login"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); }}
              className={clsx("h-10 rounded-full text-[14px] font-medium", mode === m ? "bg-white text-[#111]" : "text-fg-2")}>
              {m === "signup" ? "Create account" : "Log in"}
            </button>
          ))}
        </div>}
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
          <div className="relative">
            <input type={showPw ? "text" : "password"} className={clsx(inputCls, "pr-20")} required autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={(e) => set("password", e.target.value)} />
            <button type="button" onClick={() => setShowPw(!showPw)} aria-pressed={showPw} className="absolute inset-y-0 right-2 my-auto h-8 rounded-full px-3 text-[12.5px] text-fg-2 hover:bg-white/10">{showPw ? "Hide" : "Show"}</button>
          </div>
        </Field>
        {error && <p role="alert" className="text-[14px] text-flame-2">{error}</p>}
        <button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-flame text-[15px] font-semibold text-white hover:bg-flame-2 disabled:opacity-50">
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
        </button>
        {mode === "login" && <p className="text-center text-[12.5px] text-fg-3">Forgot your password? Ask Brittix to set a new one.</p>}
        {loginOnly && <p className="text-center text-[12.5px] text-fg-3">New organiser? <Link href="/organise/dashboard" className="underline">Create an account</Link></p>}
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

const TABS = ["overview", "events", "seats", "customers", "account"] as const;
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
    updateProgramme: (s, patch) => orgUpdateProgramme(token, s, patch),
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
      {tab === "account" && <Account token={token} me={me} onSignOut={onSignOut} />}
      {tab === "customers" && <Customers bookings={bookings} eventName={eventName} access={access} />}
    </DashboardFrame>
  );
}

/* ---------- Account ---------- */

function Account({ token, me, onSignOut }: { token: string; me: Organiser; onSignOut: () => void }) {
  const [f, setF] = useState({ old: "", next: "", again: "" });
  const [msg, setMsg] = useState("");
  const change = async () => {
    if (f.next !== f.again) return setMsg("The two new passwords don't match.");
    const r = await orgChangePassword(token, f.old, f.next);
    if (!r.ok) return setMsg(r.error === "password" ? "Your current password isn't right." : errorText(r.error, r.message));
    setF({ old: "", next: "", again: "" });
    setMsg("Password changed. Other phones and computers have been logged out.");
  };
  const everywhere = async () => {
    if (!confirm("Log out on every phone and computer, including this one?")) return;
    await orgLogoutAll(token);
    onSignOut();
  };
  return (
    <div className="max-w-[640px] space-y-4">
      <div className="card rounded-[22px] p-5">
        <p className="label">Logged in as</p>
        <p className="mt-1 text-[17px] font-semibold">{me.name}{me.company && <span className="font-normal text-fg-3"> · {me.company}</span>}</p>
        <p className="text-[14px] text-fg-2">Login: {me.email}</p>
      </div>
      <form className="card space-y-3 rounded-[22px] p-5" onSubmit={(e) => { e.preventDefault(); change(); }}>
        <p className="text-[17px] font-semibold">Change password</p>
        <Field label="Current password"><input type="password" className={inputCls} required autoComplete="current-password" value={f.old} onChange={(e) => setF({ ...f, old: e.target.value })} /></Field>
        <Field label="New password (8+ characters)"><input type="password" className={inputCls} required minLength={8} autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
        <Field label="New password again"><input type="password" className={inputCls} required autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} /></Field>
        {msg && <p role="status" className="text-[14px] text-track-fg">{msg}</p>}
        <button type="submit" className="h-12 w-full rounded-full bg-white text-[15px] font-semibold text-[#111]">Change password</button>
      </form>
      <div className="card flex flex-wrap items-center justify-between gap-3 rounded-[22px] p-5">
        <p className="text-[14px] text-fg-2">Lost a phone, or logged in on someone else&apos;s computer?</p>
        <button type="button" onClick={everywhere} className="rounded-full px-4 py-2 text-[14px] text-flame-2 hover:bg-flame/10">Log out everywhere</button>
      </div>
    </div>
  );
}
