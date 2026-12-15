"use client";

/**
 * Visit measurement.
 *
 * - Microsoft Clarity (visitor counts, heatmaps, session replays) runs with consent DENIED: no cookies.
 * - Google Analytics 4 (property "Brittix", G-QGQQ50XZ7E) uses Google Consent Mode v2. Until the visitor
 *   says yes, it sends cookieless pings only (UK rules need consent before analytics cookies). When they
 *   tap "Allow", full analytics with cookies is switched on. The choice is kept on the device and can be
 *   changed on the Privacy page.
 *
 * Neither loads on a developer's own machine, unless localStorage "bx-ga-test" is set (for testing).
 */
import { useEffect, useState } from "react";
import Link from "next/link";

const CLARITY_ID = "zmwv1oy3dn";
export const GA_ID = "G-QGQQ50XZ7E";
const CHOICE_KEY = "bx-cookie-choice";

type Fn = ((...args: unknown[]) => void) & { q?: unknown[] };
type W = Window & { clarity?: Fn; gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] };

const isLocal = () => /^(localhost|127\.|\[::1\])/.test(location.hostname) && !localStorage.getItem("bx-ga-test");

export function getChoice(): "granted" | "denied" | null {
  try {
    const v = localStorage.getItem(CHOICE_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/** Save the visitor's cookie choice and tell Google straight away */
export function setChoice(v: "granted" | "denied") {
  try { localStorage.setItem(CHOICE_KEY, v); } catch {}
  (window as W).gtag?.("consent", "update", { analytics_storage: v });
  window.dispatchEvent(new Event("bx-cookie-choice"));
}

/** Send an event to Google Analytics (does nothing when it isn't loaded) */
export function track(name: string, params: Record<string, unknown> = {}) {
  (window as W).gtag?.("event", name, params);
}

function loadGoogle() {
  const w = window as W;
  if (w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  // gtag must push the real `arguments` object
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function gtag() { w.dataLayer!.push(arguments); };
  const choice = getChoice();
  w.gtag("consent", "default", {
    analytics_storage: choice === "granted" ? "granted" : "denied",
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  });
  w.gtag("js", new Date());
  // Page changes inside the site are counted by GA's "browser history" page views (enhanced measurement)
  w.gtag("config", GA_ID, { anonymize_ip: true });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

function loadClarity() {
  const w = window as W;
  if (w.clarity) return;
  const queue: Fn = (...args: unknown[]) => { (queue.q = queue.q || []).push(args); };
  w.clarity = queue;
  w.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
  document.head.appendChild(s);
}

export function Analytics() {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (isLocal()) return;
    loadGoogle();
    loadClarity();
    if (!getChoice()) setAsk(true);
  }, []);
  if (!ask) return null;
  const choose = (v: "granted" | "denied") => { setChoice(v); setAsk(false); };
  return (
    <div role="dialog" aria-label="Cookie choice" className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-[520px] rounded-[22px] border border-white/10 bg-[#15153f]/95 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl md:bottom-28">
      <p className="text-[14px] leading-snug text-fg-2">
        Can we use analytics cookies to see how Brittix is used and make it better? No adverts.{" "}
        <Link href="/privacy" className="underline decoration-white/30 underline-offset-2">Privacy &amp; cookies</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose("granted")} className="h-10 flex-1 rounded-full bg-white text-[14px] font-semibold text-[#111]">Allow</button>
        <button type="button" onClick={() => choose("denied")} className="h-10 flex-1 rounded-full bg-tint text-[14px] font-semibold hover:bg-tint-2">No thanks</button>
      </div>
    </div>
  );
}

/** For the Privacy page: shows the current choice and lets the visitor change it */
export function CookieSettings() {
  const [v, setV] = useState<"granted" | "denied" | null>(null);
  useEffect(() => {
    const read = () => setV(getChoice());
    read();
    window.addEventListener("bx-cookie-choice", read);
    return () => window.removeEventListener("bx-cookie-choice", read);
  }, []);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-[14px] text-fg-3">Your choice: {v === "granted" ? "analytics cookies allowed" : v === "denied" ? "no analytics cookies" : "not chosen yet"}</span>
      <button type="button" onClick={() => setChoice("granted")} disabled={v === "granted"} className="h-9 rounded-full bg-white px-4 text-[13px] font-semibold text-[#111] disabled:opacity-40">Allow</button>
      <button type="button" onClick={() => setChoice("denied")} disabled={v === "denied"} className="h-9 rounded-full bg-tint px-4 text-[13px] font-semibold disabled:opacity-40">No thanks</button>
    </div>
  );
}
