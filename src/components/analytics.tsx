"use client";

/**
 * Microsoft Clarity (visitor counts, heatmaps, session replays).
 * UK privacy rules: Clarity starts with consent DENIED, so it sets no cookies; they are only
 * allowed after the visitor taps "Allow". The footer "Cookies" link reopens the choice.
 * Not loaded on a developer's own machine, so test visits don't pollute the figures.
 */
import { useEffect, useState } from "react";

const CLARITY_ID = "zmwv1oy3dn";
const KEY = "bx.consent"; // "yes" | "no"
const OPEN = "bx:cookies";

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[] };
type W = Window & { clarity?: Clarity };

const sendConsent = (yes: boolean) =>
  (window as W).clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: yes ? "granted" : "denied" });

function load() {
  const w = window as W;
  if (w.clarity || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
  const queue: Clarity = (...args: unknown[]) => {
    (queue.q = queue.q || []).push(args);
  };
  w.clarity = queue;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
  document.head.appendChild(s);
}

export function Analytics() {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    let choice: string | null = null;
    try { choice = localStorage.getItem(KEY); } catch {}
    load();
    sendConsent(choice === "yes");
    // wait for the opening screen to finish before asking
    const t = choice ? undefined : setTimeout(() => setAsk(true), 3200);
    const reopen = () => setAsk(true);
    window.addEventListener(OPEN, reopen);
    return () => {
      clearTimeout(t);
      window.removeEventListener(OPEN, reopen);
    };
  }, []);

  const choose = (yes: boolean) => {
    try { localStorage.setItem(KEY, yes ? "yes" : "no"); } catch {}
    sendConsent(yes);
    setAsk(false);
  };

  if (!ask) return null;
  return (
    <div role="dialog" aria-label="Cookie choice" className="fixed inset-x-3 bottom-[104px] z-50 mx-auto max-w-[440px] rounded-[22px] border border-white/12 bg-[#17161c]/95 p-4 shadow-[0_18px_50px_rgb(0_0_0/.55)] backdrop-blur-xl md:bottom-[120px]">
      <p className="text-[13.5px] leading-snug text-white/80">
        We use Microsoft Clarity to see how Brittix is used. Allow analytics cookies?
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose(true)} className="h-10 flex-1 rounded-full bg-white text-[14px] font-semibold text-[#111]">
          Allow
        </button>
        <button type="button" onClick={() => choose(false)} className="h-10 flex-1 rounded-full border border-white/20 text-[14px] font-semibold text-white">
          No thanks
        </button>
      </div>
    </div>
  );
}

export function CookieSettings({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN))} className={className}>
      Cookies
    </button>
  );
}
