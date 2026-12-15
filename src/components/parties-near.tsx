"use client";

/**
 * Header button: new parties near the visitor. The badge shows the latest party's love count; the
 * panel shows that party big, the other new ones, loves for each, and a way to host your own.
 */
import Link from "next/link";
import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { DEFAULT_CITY, fmtDate } from "@/lib/data";
import { INVITE_PATH, listParties, loveParty, myCity, type PublicParty } from "@/lib/parties";
import { Photo } from "./ui";
import { IParty, IPin, IPlus, IX } from "./icons";

const Heart = ({ on, size = 18 }: { on: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path
      d="M12 20.3s-7.8-4.6-7.8-10.2A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.7c0 5.6-7.8 10.2-7.8 10.2z"
      fill={on ? "url(#bx-love)" : "none"}
      stroke={on ? "none" : "currentColor"}
      strokeWidth={1.9}
      strokeLinejoin="round"
    />
    <defs>
      <linearGradient id="bx-love" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff5ac0" /><stop offset="1" stopColor="#ff5a24" />
      </linearGradient>
    </defs>
  </svg>
);

const when = (p: PublicParty) => `${fmtDate(`${p.party_date}T${p.party_time || "20:00"}`, { weekday: "short", day: "numeric", month: "short" })}${p.party_time ? ` · ${p.party_time}` : ""}`;

export function PartiesNear() {
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState<string>(DEFAULT_CITY);
  const [allUk, setAllUk] = useState(false);
  const [parties, setParties] = useState<PublicParty[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCity(myCity() ?? DEFAULT_CITY);
    const on = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("hh:city", on);
    return () => window.removeEventListener("hh:city", on);
  }, []);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      setParties(await listParties(allUk ? null : city));
    } catch {
      setFailed(true);
      setParties([]);
    }
  }, [city, allUk]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!open) return;
    void load();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, load]);

  const toggle = async (p: PublicParty) => {
    const love = !p.loved;
    setParties((list) => list?.map((x) => (x.id === p.id ? { ...x, loved: love, loves: Math.max(0, x.loves + (love ? 1 : -1)) } : x)) ?? null);
    try {
      const n = await loveParty(p.id, love);
      setParties((list) => list?.map((x) => (x.id === p.id ? { ...x, loves: n } : x)) ?? null);
    } catch {
      setParties((list) => list?.map((x) => (x.id === p.id ? { ...x, loved: p.loved, loves: p.loves } : x)) ?? null);
    }
  };

  const latest = parties?.[0];
  const rest = parties?.slice(1) ?? [];

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={`Parties near ${city}${latest ? `, latest has ${latest.loves} ${latest.loves === 1 ? "love" : "loves"}` : ""}`} title="Parties near you" className="soft-btn relative grid h-[52px] w-[52px] place-items-center rounded-full">
        <IParty size={23} />
        {latest && (
          <span className="num absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center gap-0.5 rounded-full bg-[linear-gradient(120deg,#ff5ac0,#ff5a24)] px-1.5 text-[10.5px] font-bold text-white shadow-[0_0_12px_rgb(255_90_192/.6)] ring-2 ring-[#100f33]">
            <svg width="9" height="9" viewBox="0 0 24 24" aria-hidden><path d="M12 21s-8.5-5-8.5-11A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 3c0 6-8.5 11-8.5 11z" fill="#fff" /></svg>
            {latest.loves > 999 ? "1k+" : latest.loves}
          </span>
        )}
      </button>

      {typeof document !== "undefined" && createPortal(
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[200]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close" className="absolute inset-0 bg-[rgb(5_5_20/.6)] backdrop-blur-[4px]" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ y: 60, opacity: 0, rotate: -2, scale: 0.94 }}
              animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }}
              exit={{ y: 40, opacity: 0, rotate: 1.5, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="absolute inset-x-3 bottom-3 origin-bottom sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[84px] sm:w-[410px] sm:origin-top-right"
            >
              {/* aurora glow that slowly turns behind the ticket */}
              <div aria-hidden className="bx-party-aura pointer-events-none absolute -inset-3 rounded-[44px] opacity-70 blur-2xl" />
              <section role="dialog" aria-label="Parties near you" className="bx-party-ticket relative flex max-h-[calc(100dvh-24px)] flex-col text-white sm:max-h-[calc(100dvh-108px)]">
                {/* confetti */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden">
                  {CONFETTI.map(([l, t, c, d, r], i) => (
                    <span key={i} className="bx-confetti absolute block h-[7px] w-[3px] rounded-full" style={{ left: `${l}%`, top: t, background: c, animationDelay: `${d}s`, rotate: `${r}deg` }} />
                  ))}
                </div>

                <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 [scrollbar-width:none]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#ff8fd6]">
                        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff5ac0] opacity-70" /><span className="relative h-2 w-2 rounded-full bg-[#ff5ac0]" /></span>
                        {parties?.length ? `${parties.length} new ${parties.length === 1 ? "party" : "parties"}` : "New parties"}
                      </p>
                      <h2 className="mt-2 text-[30px] font-semibold leading-[0.95] tracking-[-0.04em]">
                        Parties<br />
                        <span className="bg-[linear-gradient(100deg,#9cc8ff,#d6a8ff_45%,#ff8fd6)] bg-clip-text italic text-transparent">{allUk ? "across the UK" : `near ${city}`}</span>
                      </h2>
                    </div>
                    <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] transition-transform hover:rotate-90"><IX size={18} /></button>
                  </div>

                  <div className="relative mt-4 grid w-[220px] grid-cols-2 rounded-full border border-white/10 bg-black/25 p-1 text-[12.5px] font-medium">
                    <motion.span layout aria-hidden className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_4px_14px_-4px_rgb(255_255_255/.6)]" style={{ left: allUk ? "50%" : 4 }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />
                    {[[false, "Nearby"], [true, "All UK"]].map(([v, l]) => (
                      <button key={String(v)} onClick={() => setAllUk(v as boolean)} className={clsx("relative z-10 rounded-full py-1.5 transition-colors", allUk === v ? "text-black" : "text-white/70 hover:text-white")}>
                        {l as string}
                      </button>
                    ))}
                  </div>

                  {parties === null ? (
                    <div className="mt-5 aspect-[4/4.2] animate-pulse rounded-[140px_140px_28px_28px] bg-white/[0.06]" />
                  ) : !latest ? (
                    <div className="mt-5 grid aspect-[4/3] place-items-center rounded-[140px_140px_28px_28px] border border-dashed border-white/20 bg-white/[0.03] px-8 text-center">
                      <div>
                        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[linear-gradient(135deg,#7b2ff7,#f012b4)] shadow-[0_10px_30px_-8px_#f012b4]"><IParty size={26} /></span>
                        <p className="mt-4 text-[16px] font-semibold">{failed ? "Couldn't load parties" : `Nothing listed ${allUk ? "yet" : `near ${city} yet`}`}</p>
                        <p className="mt-1 text-[13px] text-white/60">{failed ? "Check your connection and try again." : "Be the first: host one and put it on the map."}</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* the latest party, in an arch */}
                      <div className="relative mt-5">
                        <Link href={`${INVITE_PATH}#${latest.invite_hash}`} onClick={() => setOpen(false)} className="group relative block overflow-hidden rounded-[150px_150px_28px_28px] ring-1 ring-white/15">
                          <Photo id={latest.cover} alt="" w={800} className="aspect-[4/4.2] w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                          <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgb(8_6_30/.92))]" />
                          <span className="absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/25 bg-black/35 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] backdrop-blur-md">✦ Latest{latest.kind ? ` · ${latest.kind}` : ""}</span>
                          <span className="absolute inset-x-5 bottom-5 pr-16">
                            <span className="line-clamp-2 text-[21px] font-semibold leading-[1.1] tracking-[-0.02em]">{latest.title}</span>
                            <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-white/80">
                              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5"><IPin size={12} /> {latest.area}</span>
                              <span className="rounded-full bg-white/10 px-2 py-0.5">{when(latest)}</span>
                            </span>
                          </span>
                        </Link>
                        <LoveButton p={latest} onToggle={toggle} big />
                      </div>

                      {rest.length > 0 && (
                        <ul className="edge-fade -mx-5 mt-4 pb-1 flex snap-x gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                          {rest.map((p) => (
                            <li key={p.id} className="relative w-[132px] shrink-0 snap-start">
                              <Link href={`${INVITE_PATH}#${p.invite_hash}`} onClick={() => setOpen(false)} className="block">
                                <Photo id={p.cover} alt="" w={300} className="aspect-[4/5] w-full rounded-[66px_66px_16px_16px] ring-1 ring-white/10" />
                                <span className="mt-2 block truncate text-[13px] font-semibold">{p.title}</span>
                                <span className="block truncate text-[11.5px] text-white/55">{p.area}</span>
                              </Link>
                              <LoveButton p={p} onToggle={toggle} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>

                {/* tear line: the ticket's notches sit at each end */}
                <div aria-hidden className="relative mx-6 mt-4 shrink-0 border-t-2 border-dashed border-white/15" />

                <div className="shrink-0 px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-4">
                  <Link href="/host" onClick={() => setOpen(false)} className="bx-party-cta group relative flex h-[54px] items-center justify-center gap-2 overflow-hidden rounded-full text-[15px] font-semibold shadow-[0_16px_34px_-12px_rgb(240_18_180/.8)]">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 transition-transform group-hover:rotate-90"><IPlus size={16} /></span>
                    Host a party
                  </Link>
                  <p className="mt-2.5 text-center text-[11px] text-white/45">Only the area is shown, never the address</p>
                </div>
              </section>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function LoveButton({ p, onToggle, big }: { p: PublicParty; onToggle: (p: PublicParty) => void; big?: boolean }) {
  return (
    <button
      onClick={() => onToggle(p)}
      aria-pressed={p.loved}
      aria-label={`${p.loved ? "Unlove" : "Love"} ${p.title}, ${p.loves} ${p.loves === 1 ? "love" : "loves"}`}
      className={clsx(
        "absolute flex flex-col items-center justify-center rounded-full border backdrop-blur-md transition-[transform,background] active:scale-90",
        big ? "bottom-4 right-4 h-[58px] w-[58px] gap-0.5" : "right-2 top-2 h-10 w-10",
        p.loved ? "border-[#ff5ac0]/60 bg-[rgb(255_90_192/.22)] text-[#ff5ac0] shadow-[0_0_22px_-4px_#ff5ac0]" : "border-white/20 bg-black/40 text-white",
      )}
    >
      {p.loved && <span key={`burst-${p.loves}`} aria-hidden className="bx-love-burst pointer-events-none absolute inset-0 rounded-full" />}
      <motion.span key={String(p.loved)} initial={{ scale: p.loved ? 0.3 : 1, rotate: p.loved ? -20 : 0 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 600, damping: 12 }} className="grid">
        <Heart on={p.loved} size={big ? 22 : 16} />
      </motion.span>
      {big && <span className="num text-[11px] font-bold leading-none text-white">{p.loves}</span>}
      {!big && p.loves > 0 && <span className="num absolute -bottom-1 -right-1 rounded-full bg-white px-1 text-[9.5px] font-bold leading-[14px] text-black">{p.loves}</span>}
    </button>
  );
}

const CONFETTI: [number, number, string, number, number][] = [
  [8, 18, "#ff8fd6", 0, 20], [22, 6, "#9cc8ff", 1.2, -30], [38, 28, "#ffd36b", 0.6, 45], [55, 10, "#d6a8ff", 2, -10],
  [68, 34, "#ff8fd6", 1.6, 60], [80, 14, "#7cf2d0", 0.3, -50], [92, 30, "#ffd36b", 2.4, 15], [46, 44, "#9cc8ff", 3, 80],
];
