"use client";

import { useEffect, useState } from "react";
import { Photo } from "./ui";

export type PartyDraft = {
  type: string;
  title: string;
  message: string;
  date: string;
  time: string;
  area: string;
  theme: "flame" | "teal" | "blue" | "violet" | "amber";
  cover: string;
  dress: string;
  capacity: number;
  plusOnes: boolean;
  approval: boolean;
  deadline: string;
};

/** Background of each invitation style; the picker on the Host page shows the same colours. */
export const THEME_BG: Record<PartyDraft["theme"], string> = {
  flame: "linear-gradient(160deg,#ff5a24 0%,#c8326f 55%,#3b2a8c 100%)",
  teal: "linear-gradient(160deg,#19c3a6 0%,#0e7c8f 55%,#12315c 100%)",
  blue: "linear-gradient(160deg,#4d7cff 0%,#2b3aa8 55%,#10123a 100%)",
  violet: "linear-gradient(160deg,#f012b4 0%,#7b2ff7 55%,#23105c 100%)",
  amber: "linear-gradient(160deg,#ffc23d 0%,#d9691c 55%,#5a1f2e 100%)",
};

export function useCountdown(iso: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, new Date(iso).getTime() - (now ?? 0));
  if (now === null) return ["--", "--", "--", "--"];
  const d = Math.floor(diff / 864e5);
  const h = Math.floor((diff / 36e5) % 24);
  const m = Math.floor((diff / 6e4) % 60);
  const s = Math.floor((diff / 1e3) % 60);
  return [d, h, m, s].map((n) => String(n).padStart(2, "0"));
}

export function Invitation({ d }: { d: PartyDraft }) {
  const when = new Date(`${d.date}T${d.time}:00`);
  const cd = useCountdown(when.toISOString());
  const dateLabel = isNaN(when.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(when);

  return (
    <div className="on-photo relative isolate mx-auto aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-[22px]" style={{ background: THEME_BG[d.theme] }}>
      {/* Photo on top, solid ticket block below — no blending */}
      <div className="absolute inset-x-0 top-0 h-[44%] border-b border-dashed border-white/70">
        <Photo id={d.cover} alt="" w={800} className="h-full w-full" />
      </div>
      <p className="label absolute left-4 top-4 rounded-[12px] bg-black/40 backdrop-blur-md px-2.5 py-1.5 !text-white">You&apos;re invited</p>

      <div className="h-[44%]" aria-hidden />
      <div className="relative px-7 pt-6 text-center">
        <p className="label text-white/70">{d.type}</p>
        <h3 className="mt-2 text-[34px] font-semibold leading-[1] tracking-[-0.04em]">{d.title || "Your party"}</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-white/75">{d.message}</p>
        <p className="num mt-4 text-[13px] text-white/85">{dateLabel} · {d.time}</p>
        <p className="mt-1 text-[13px] text-white/60">{d.area} · Dress: {d.dress}</p>

        <div className="mt-5 grid grid-cols-4 gap-2" aria-label="Countdown">
          {["Days", "Hrs", "Min", "Sec"].map((l, i) => (
            <div key={l} className="rounded-[22px] bg-black/35 py-2 ">
              <p className="num text-[20px] leading-none">{cd[i]}</p>
              <p className="label mt-1 text-[9px]">{l}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
