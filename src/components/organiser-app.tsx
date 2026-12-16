"use client";

/**
 * Organiser dashboard at brittix.com/dashboard: log in or create an account (/dashboard?new=1 opens sign up), then the dashboard. The owner
 * approves them in /jibin. Supabase checks the login token on every call and only returns their own events.
 */
import { DashboardSkeleton } from "@/components/skeletons";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "./nav";
import clsx from "clsx";
import { DbEvent, EventItem, dbToEvent } from "@/lib/data";
import type { Booking, Organiser, Perm } from "@/lib/admin-api";
import { orgUpdateProgramme, orgChangePassword, orgDeleteEvent, orgLogin, orgLogoutAll, orgLogout, orgMe, orgOverview, orgSaveEvent, orgScan, orgScanStats, orgSeats, orgSetSeats, orgSignup } from "@/lib/org-api";
import { Scanner, type ScanApi } from "@/components/ticket-scanner";
import { MEMBER_KEY, memberViaOrg, rememberAvatar } from "@/lib/member-api";
import { Customers, DashApi, DashboardFrame, Events, Field, Overview, Seats, errorText, inputCls } from "@/components/dashboard";

const TOKEN_KEY = "bx.org";

export function OrganiserApp() {
  const startSignup = useSearchParams().get("new") === "1";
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
    router.replace("/dashboard"); // after logging out, show the log in (not sign up)
  }, [router]);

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

  if (checking) return <DashboardSkeleton />;
  if (!token || !me) return <AuthScreen startSignup={startSignup} onIn={(t, o) => {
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

// Same minimal look as the Profile log in: logo, underline fields, one white button
const line = "h-12 w-full border-b border-white/15 bg-transparent px-0.5 text-[15px] text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/70";

function AuthScreen({ onIn, startSignup }: { onIn: (token: string, o: Organiser) => void; startSignup: boolean }) {
  const [mode, setMode] = useState<"login" | "signup">(startSignup ? "signup" : "login");
  const [f, setF] = useState({ name: "", company: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const set = (k: keyof typeof f, v: string) => { setF({ ...f, [k]: v }); setError(""); };
  const ready = mode === "login"
    ? f.email.trim().length > 0 && f.password.length > 0
    : f.name.trim().length > 0 && /\S+@\S+\.\S+/.test(f.email) && f.password.length >= 8;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    const r = mode === "login" ? await orgLogin(f.email, f.password) : await orgSignup(f);
    setBusy(false);
    if (r.ok) onIn(r.data.token, r.data.organiser);
    else setError(errorText(r.error, r.message));
  };
  const flip = () => { setMode(mode === "login" ? "signup" : "login"); setError(""); setShow(false); };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-180px)] max-w-[340px] flex-col justify-center px-6 pb-16 pt-8">
      <div className="flex justify-center"><Logo className="h-9 w-auto" /></div>
      <form key={mode} onSubmit={submit} className="bx-fade mt-10 space-y-3">
        {mode === "signup" && (
          <>
            <p className="pb-1 text-center text-[14px] leading-snug text-white/55">Sell tickets with seats, see every customer.</p>
            <input className={line} placeholder="Your name" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} aria-label="Your name" />
            <input className={line} placeholder="Company or promoter name (optional)" autoComplete="organization" value={f.company} onChange={(e) => set("company", e.target.value)} aria-label="Company or promoter name" />
          </>
        )}
        <input className={line} type={mode === "signup" ? "email" : "text"} placeholder={mode === "signup" ? "Email" : "Email or login ID"} autoCapitalize="none"
          autoComplete={mode === "signup" ? "email" : "username"} value={f.email} onChange={(e) => set("email", e.target.value)} aria-label={mode === "signup" ? "Email" : "Email or login ID"} />
        {mode === "signup" && <input className={line} type="tel" placeholder="Phone (optional)" autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} aria-label="Phone" />}
        <div className="relative">
          <input className={clsx(line, "pr-16")} type={show ? "text" : "password"} placeholder={mode === "signup" ? "Password (8+ characters)" : "Password"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={(e) => set("password", e.target.value)} aria-label="Password" />
          {f.password && <button type="button" onClick={() => setShow(!show)} className="absolute right-0.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-white/70 hover:text-white">{show ? "Hide" : "Show"}</button>}
        </div>
        <button type="submit" disabled={!ready || busy} className={clsx("!mt-8 h-12 w-full rounded-full bg-white text-[15px] font-semibold text-[#111] transition-opacity", (!ready || busy) && "opacity-35")}>
          {busy ? "One moment…" : mode === "login" ? "Log in" : "Create account"}
        </button>
        {error && <p role="alert" className="pt-1 text-center text-[13px] text-[#ff8a6a]">{error}</p>}
        {mode === "login" && <p className="pt-2 text-center text-[12px] text-white/40">Forgot your password? Ask Brittix to set a new one.</p>}
        {mode === "signup" && <p className="pt-2 text-center text-[11.5px] leading-relaxed text-white/45">Brittix checks new accounts before events go live. By signing up you agree to the <a href="/privacy" className="underline">privacy policy</a>.</p>}
      </form>
      <div className="mt-10 text-center text-[14px] text-white/55">
        {mode === "login" ? "New here? " : "Have an account? "}
        <button type="button" onClick={flip} className="font-semibold text-white underline-offset-4 hover:underline">{mode === "login" ? "Create an account" : "Log in"}</button>
      </div>
    </div>
  );
}

function Waiting({ me, onRefresh, onSignOut }: { me: Organiser; onRefresh: () => void; onSignOut: () => void }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-180px)] max-w-[360px] flex-col justify-center px-6 pb-16 text-center">
      <div className="flex justify-center"><Logo className="h-9 w-auto" /></div>
      <h1 className="mt-10 text-[22px] font-semibold tracking-[-0.02em]">Thanks, {me.name.split(" ")[0]}</h1>
      <p className="mt-3 text-[14.5px] leading-relaxed text-white/60">Your account is waiting for approval from Brittix. Once it&apos;s approved you can create events, set up seats and see your customers here.</p>
      <button type="button" onClick={onRefresh} className="mt-8 h-12 w-full rounded-full bg-white text-[15px] font-semibold text-[#111]">Check again</button>
      <button type="button" onClick={onSignOut} className="mt-4 text-[13.5px] text-white/55 hover:text-white">Log out</button>
    </div>
  );
}

/* ---------- Dashboard ---------- */

const TABS = ["overview", "events", "seats", "customers", "scan", "account"] as const;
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
  // door scanning: their own events, and events Brittix let them scan
  const scanApi = useMemo<ScanApi>(() => ({ scan: (s, c) => orgScan(token, s, c), stats: (s) => orgScanStats(token, s) }), [token]);
  const scannable = useMemo(() => events.filter((e) => dbEvents.some((d) => d.slug === e.slug && d.organiser_id === me.id) || access[e.slug]?.includes("scan_tickets")), [events, dbEvents, access, me.id]);

  return (
    <DashboardFrame label={me.company || me.name} title="Your dashboard" tabs={TABS} tab={tab} setTab={setTab} onSignOut={onSignOut} signOutLabel="Log out" error={error} loaded={loaded}>
      {tab === "overview" && <Overview bookings={bookings} events={events} dbCount={dbEvents.filter((e) => e.organiser_id === me.id).length} eventName={eventName} />}
      {tab === "events" && <Events api={api} dbEvents={dbEvents} reload={reload} managed={managed} defaultOrganiser={me.company || me.name} access={access} me={me.id} />}
      {tab === "seats" && <Seats api={api} events={events.filter((e) => e.seating === "reserved")} dbEvents={dbEvents} reload={reload} access={access} />}
      {tab === "account" && <Account token={token} me={me} onSignOut={onSignOut} />}
      {tab === "customers" && <Customers bookings={bookings} eventName={eventName} access={access} />}
      {tab === "scan" && <Scanner api={scanApi} events={scannable} />}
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
