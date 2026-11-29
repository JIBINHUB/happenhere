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
    <div className="on-photo relative isolate mx-auto aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-[44px] shadow-[0_30px_70px_rgb(80_20_20/.22)] bg-[#1a0b09]">
      <div className={`blob blob-${d.theme} -z-10 opacity-60`} />
      <div className="relative h-[46%] overflow-hidden">
        <Photo id={d.cover} alt="" w={800} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#1a0b09]/95" />
        <p className="label absolute left-0 right-0 top-6 text-center text-white/85">You&apos;re invited</p>
      </div>
      <div className="relative -mt-10 px-7 text-center">
        <p className="label text-white/70">{d.type}</p>
        <h3 className="mt-2 text-[34px] font-semibold leading-[1] tracking-[-0.04em]">{d.title || "Your party"}</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-white/75">{d.message}</p>
        <p className="num mt-4 text-[13px] text-white/85">{dateLabel} · {d.time}</p>
        <p className="mt-1 text-[13px] text-white/60">{d.area} · Dress: {d.dress}</p>

        <div className="mt-5 grid grid-cols-4 gap-2" aria-label="Countdown">
          {["Days", "Hrs", "Min", "Sec"].map((l, i) => (
            <div key={l} className="rounded-[16px] bg-black/35 py-2 backdrop-blur">
              <p className="num text-[20px] leading-none">{cd[i]}</p>
              <p className="label mt-1 text-[9px]">{l}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
