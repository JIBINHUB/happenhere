"use client";

/**
 * Profile sign-in, in the spirit of Instagram: one card to log in with email or username and password,
 * and a second card underneath to switch to sign up. Brittix colours and fonts.
 */
import { useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "./nav";
import { memberLogin, memberSignup, memberViaOrg, type Member } from "@/lib/member-api";
import { orgLogin } from "@/lib/org-api";
import type { ApiError } from "@/lib/admin-api";

const input =
  "h-12 w-full border-b border-white/15 bg-transparent px-0.5 text-[15px] text-white placeholder:text-white/40 outline-none transition-colors focus:border-white/70";

function message(e: ApiError, m?: string) {
  if (e === "password") return "That login or password isn't right. Check them and try again.";
  if (e === "locked") return "Too many tries. Wait a few minutes, then try again.";
  if (e === "network") return "Couldn't reach Brittix. Check your connection and try again.";
  if (m) return m.charAt(0).toUpperCase() + m.slice(1) + ".";
  return "Something went wrong. Try again.";
}

export function MemberAuth({ onIn }: { onIn: (token: string, m: Member) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [f, setF] = useState({ login: "", email: "", name: "", username: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f, v: string) => { setF({ ...f, [k]: v }); setError(""); };

  const ready = mode === "login"
    ? f.login.trim().length > 0 && f.password.length > 0
    : /\S+@\S+\.\S+/.test(f.email) && f.name.trim().length > 0 && /^[a-z0-9._]{3,30}$/.test(f.username) && f.password.length >= 8;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    const r = mode === "login" ? await memberLogin(f.login, f.password) : await memberSignup(f);
    if (!r.ok && mode === "login" && r.error === "password") {
      // not a customer login: try it as an organiser login (one login for Profile and the dashboard)
      const o = await orgLogin(f.login, f.password);
      if (o.ok) {
        localStorage.setItem("bx.org", o.data.token);
        window.dispatchEvent(new Event("bx:org"));
        const m = await memberViaOrg(o.data.token);
        setBusy(false);
        if (m.ok) return onIn(m.data.token, m.data.member);
        return setError(message(m.error, m.message));
      }
      setBusy(false);
      return setError(message(o.error === "blocked" ? "invalid" : o.error, o.error === "blocked" ? "this account is switched off. Ask Brittix" : undefined));
    }
    setBusy(false);
    if (!r.ok) return setError(message(r.error, r.message));
    onIn(r.data.token, r.data.member);
  };

  const flip = () => { setMode(mode === "login" ? "signup" : "login"); setError(""); setShow(false); };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-180px)] max-w-[340px] flex-col justify-center px-6 pb-16 pt-8">
      <div>
        <div className="flex justify-center"><Logo className="h-9 w-auto" /></div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.form
            key={mode}
            onSubmit={submit}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-10 space-y-3"
          >
            {mode === "signup" && (
              <p className="pb-1 text-center text-[14px] leading-snug text-white/55">Keep your tickets and parties in one place.</p>
            )}
            {mode === "login" ? (
              <input className={input} placeholder="Email or username" autoComplete="username" autoCapitalize="none" value={f.login} onChange={(e) => set("login", e.target.value)} aria-label="Email or username" />
            ) : (
              <>
                <input className={input} type="email" placeholder="Email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} aria-label="Email" />
                <input className={input} placeholder="Full name" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} aria-label="Full name" />
                <input className={input} placeholder="Username" autoComplete="username" autoCapitalize="none" value={f.username} onChange={(e) => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))} aria-label="Username" />
              </>
            )}
            <div className="relative">
              <input className={clsx(input, "pr-16")} type={show ? "text" : "password"} placeholder={mode === "signup" ? "Password (8+ characters)" : "Password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={(e) => set("password", e.target.value)} aria-label="Password" />
              {f.password && (
                <button type="button" onClick={() => setShow(!show)} className="absolute right-0.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-white/70 hover:text-white">{show ? "Hide" : "Show"}</button>
              )}
            </div>
            <button type="submit" disabled={!ready || busy} className={clsx("!mt-8 h-12 w-full rounded-full bg-white text-[15px] font-semibold text-[#111] transition-opacity", (!ready || busy) && "opacity-35")}>
              {busy ? "One moment…" : mode === "login" ? "Log in" : "Sign up"}
            </button>
            {error && <p role="alert" className="pt-1 text-center text-[13px] text-[#ff8a6a]">{error}</p>}
                        {mode === "signup" && <p className="pt-2 text-center text-[11.5px] leading-relaxed text-white/45">By signing up you agree to Brittix&apos;s terms and <a href="/privacy" className="underline">privacy policy</a>.</p>}
          </motion.form>
        </AnimatePresence>
      </div>
      <div className="mt-10 text-center text-[14px] text-white/55">
        {mode === "login" ? "New to Brittix? " : "Have an account? "}
        <button onClick={flip} className="font-semibold text-white underline-offset-4 hover:underline">{mode === "login" ? "Sign up" : "Log in"}</button>
      </div>
    </div>
  );
}
