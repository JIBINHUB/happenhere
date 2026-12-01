"use client";

import { useEffect, useState } from "react";
import { CITIES } from "@/lib/data";
import { IChevronDown, IPin } from "./icons";

/** Manual city choice — no precise location permission needed. */
export function LocationPill() {
  const [city, setCity] = useState("London");
  useEffect(() => {
    try {
      const c = localStorage.getItem("hh.city");
      if (c) setCity(c);
    } catch {}
  }, []);
  return (
    <label className="soft-btn relative flex h-12 items-center gap-2 rounded-[22px] pl-4 pr-3 text-[14px]">
      <IPin size={17} className="text-flame" />
      <span className="sr-only">Your city</span>
      <select
        value={city}
        onChange={(e) => {
          setCity(e.target.value);
          try { localStorage.setItem("hh.city", e.target.value); } catch {}
          window.dispatchEvent(new CustomEvent("hh:city", { detail: e.target.value }));
        }}
        className="appearance-none bg-transparent pr-6 font-semibold outline-none"
      >
        {CITIES.map((c) => <option key={c} value={c}>{c}, UK</option>)}
      </select>
      <IChevronDown size={16} className="pointer-events-none absolute right-3 text-fg-3" />
    </label>
  );
}
