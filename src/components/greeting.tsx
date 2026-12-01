"use client";

import { useEffect, useState } from "react";
import { SkyIcon, type Sky } from "./sky-icon";

/** Time-aware greeting (UK time). Renders a neutral state until mounted to avoid hydration mismatch. */
export function Greeting() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const hour = now ? Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }).format(now)) : 20;
  const part = hour < 5 ? "Late night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const sky: Sky = hour < 5 || hour >= 21 ? "night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const stamp = now
    ? new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London" }).format(now).toUpperCase()
    : "";

  return (
    <p className="flex items-center gap-3">
      <SkyIcon sky={sky} />
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-[-0.01em]">{part}</span>
        <span className="num block min-h-[16px] text-[11.5px] uppercase !tracking-[0.12em] text-fg-3">{stamp}</span>
      </span>
    </p>
  );
}
