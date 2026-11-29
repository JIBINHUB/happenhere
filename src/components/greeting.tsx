"use client";

import { useEffect, useState } from "react";
import { IMoon, ISun } from "./icons";

/** Time-aware greeting pill (UK time). Renders a neutral state until mounted to avoid hydration mismatch. */
export function Greeting() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const hour = now ? Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }).format(now)) : 20;
  const part = hour < 5 ? "Late night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const day = hour >= 6 && hour < 18;
  const stamp = now
    ? new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London" }).format(now).toUpperCase()
    : "";

  return (
    <p className="soft-btn inline-flex h-9 items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-[13px]">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#ffa15c] to-[#ff6a1f] text-white shadow-[0_4px_10px_rgb(255_106_31/.35)]">
        {day ? <ISun size={15} /> : <IMoon size={15} />}
      </span>
      <span className="font-medium text-fg">{part}</span>
      {stamp && (
        <>
          <span className="h-3 w-px bg-hair" aria-hidden />
          <span className="num text-fg-3">{stamp}</span>
        </>
      )}
    </p>
  );
}
