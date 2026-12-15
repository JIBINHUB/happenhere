"use client";

/**
 * Header button: new parties near the visitor, Instagram style. The badge shows the latest party's
 * love count; the panel has a stories row, then each party as a post you can love (tap the heart or
 * double-tap the photo), share or save, and a way to host your own.
 */
import Link from "next/link";
import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { DEFAULT_CITY, fmtDate } from "@/lib/data";
import { INVITE_PATH, listParties, loveParty, myCity, type PublicParty } from "@/lib/parties";
import { Photo } from "./ui";
import { IBookmark, IChevronDown, IParty, IPin, IPlus, IShare, IX } from "./icons";

const RED = "#ff3040";

const Heart = ({ on, size = 24 }: { on: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path
      d="M12 20.3s-7.8-4.6-7.8-10.2A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.7c0 5.6-7.8 10.2-7.8 10.2z"
      fill={on ? RED : "none"}
      stroke={on ? RED : "currentColor"}
      strokeWidth={1.9}
      strokeLinejoin="round"
    />
  </svg>
);

/** "2h", "3d": how long ago it was listed, like a post */
function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

function useSaved() {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem("bx.savedParties") || "[]")); } catch {}
  }, []);
  const flip = (id: string) =>
    setSaved((list) => {
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      try { localStorage.setItem("bx.savedParties", JSON.stringify(next)); } catch {}
      return next;
    });
  return [saved, flip] as const;
}

const when = (p: PublicParty) => `${fmtDate(`${p.party_date}T${p.party_time || "20:00"}`, { weekday: "short", day: "numeric", month: "short" })}${p.party_time ? ` · ${p.party_time}` : ""}`;

export function PartiesNear() {
  const [saved, flipSaved] = useSaved();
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
  const love = (p: PublicParty) => !p.loved && toggle(p);

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={`Parties near ${city}${latest ? `, latest has ${latest.loves} ${latest.loves === 1 ? "love" : "loves"}` : ""}`} title="Parties near you" className="soft-btn relative grid h-[52px] w-[52px] place-items-center rounded-full">
        <IParty size={23} />
        {latest && (
          <span className="num absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center gap-0.5 rounded-full px-1.5 text-[10.5px] font-bold text-white ring-2 ring-[#0c0c16]" style={{ background: RED }}>
            <svg width="9" height="9" viewBox="0 0 24 24" aria-hidden><path d="M12 21s-8.5-5-8.5-11A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 3c0 6-8.5 11-8.5 11z" fill="#fff" /></svg>
            {latest.loves > 999 ? "1k+" : latest.loves}
          </span>
        )}
      </button>

      {typeof document !== "undefined" && createPortal(
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[200]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close" className="absolute inset-0 bg-black/60 backdrop-blur-[4px]" onClick={() => setOpen(false)} />
            <motion.section
              role="dialog"
              aria-label="Parties near you"
              initial={{ y: 50, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="absolute inset-x-2 bottom-2 flex max-h-[calc(100dvh-16px)] flex-col overflow-hidden rounded-[30px] border border-white/10 bg-[rgb(10_10_16/.94)] text-white shadow-[0_40px_100px_-30px_rgb(0_0_0/.95),0_0_0_1px_rgb(47_107_255/.08)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[84px] sm:max-h-[calc(100dvh-108px)] sm:w-[420px]"
            >
              {/* top bar, like an app header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <button
                  onClick={() => setAllUk(!allUk)}
                  className="group flex items-center gap-1.5 text-left"
                  aria-label={`Showing ${allUk ? "all UK" : `near ${city}`}. Switch`}
                >
                  <span className="text-[22px] font-bold tracking-[-0.03em]">{allUk ? "All UK" : city}</span>
                  <IChevronDown size={18} className={clsx("text-white/60 transition-transform", allUk && "rotate-180")} />
                </button>
                <div className="flex items-center gap-1">
                  <Link href="/host" onClick={() => setOpen(false)} aria-label="Host a party" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/[0.08]">
                    <span className="grid h-[24px] w-[24px] place-items-center rounded-[8px] border-2 border-white"><IPlus size={14} /></span>
                  </Link>
                  <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/[0.08]"><IX size={22} /></button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]">
                {parties === null ? (
                  <div className="space-y-3 p-4">
                    <div className="flex gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 w-16 animate-pulse rounded-full bg-white/[0.07]" />)}</div>
                    <div className="aspect-square animate-pulse rounded-[18px] bg-white/[0.06]" />
                  </div>
                ) : !parties.length ? (
                  <div className="px-8 py-14 text-center">
                    <span className="mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-white/80"><IParty size={34} /></span>
                    <p className="mt-5 text-[20px] font-bold tracking-[-0.02em]">{failed ? "Couldn't load parties" : "No parties yet"}</p>
                    <p className="mt-1.5 text-[14px] text-white/55">{failed ? "Check your connection and try again." : `When someone ${allUk ? "in the UK" : `near ${city}`} lists a party, it shows up here.`}</p>
                    {!failed && <Link href="/host" onClick={() => setOpen(false)} className="mt-5 inline-flex h-10 items-center rounded-[10px] bg-[#2f6bff] px-5 text-[14px] font-semibold">Host the first one</Link>}
                  </div>
                ) : (
                  <>
                    {/* stories row */}
                    <ul className="flex gap-3.5 overflow-x-auto px-4 pb-3 pt-4 [scrollbar-width:none]">
                      <li className="w-[68px] shrink-0 text-center">
                        <Link href="/host" onClick={() => setOpen(false)} className="block">
                          <span className="relative mx-auto grid h-[66px] w-[66px] place-items-center rounded-full border border-dashed border-white/30 bg-white/[0.04]">
                            <IParty size={24} />
                            <span className="absolute -bottom-0.5 -right-0.5 grid h-[22px] w-[22px] place-items-center rounded-full border-[3px] border-[#0a0a10] bg-[#2f6bff]"><IPlus size={11} /></span>
                          </span>
                          <span className="mt-1.5 block truncate text-[11.5px] text-white/70">Your party</span>
                        </Link>
                      </li>
                      {parties.map((p) => (
                        <li key={p.id} className="w-[68px] shrink-0 text-center">
                          <Link href={`${INVITE_PATH}#${p.invite_hash}`} onClick={() => setOpen(false)} className="block">
                            <span className="mx-auto block h-[66px] w-[66px] rounded-full bg-[conic-gradient(from_200deg,#2f6bff,#22d3ee,#facc15,#2f6bff)] p-[2.5px]">
                              <span className="block h-full w-full overflow-hidden rounded-full border-[3px] border-[#0a0a10]">
                                <Photo id={p.cover} alt="" w={140} h={140} className="h-full w-full" />
                              </span>
                            </span>
                            <span className="mt-1.5 block truncate text-[11.5px] text-white/85">{p.area.split(",")[0]}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>

                    {/* feed */}
                    <div className="border-t border-white/[0.07]">
                      {parties.map((p) => (
                        <Post key={p.id} p={p} saved={saved.includes(p.id)} onSave={() => flipSaved(p.id)} onLove={() => toggle(p)} onDoubleLove={() => love(p)} close={() => setOpen(false)} />
                      ))}
                      <p className="py-6 text-center text-[12px] text-white/35">You&rsquo;re all caught up · only areas are shown, never addresses</p>
                    </div>
                  </>
                )}
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function Post({ p, saved, onSave, onLove, onDoubleLove, close }: { p: PublicParty; saved: boolean; onSave: () => void; onLove: () => void; onDoubleLove: () => void; close: () => void }) {
  const [pop, setPop] = useState(0);
  const href = `${INVITE_PATH}#${p.invite_hash}`;
  const share = async () => {
    const url = `${window.location.origin}${href}`;
    try {
      if (navigator.share) await navigator.share({ title: p.title, text: `${p.title} · ${p.area}`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };
  return (
    <article className="pb-4">
      <header className="flex items-center gap-3 px-4 py-3">
        <span className="h-9 w-9 shrink-0 rounded-full bg-[conic-gradient(from_200deg,#2f6bff,#22d3ee,#facc15,#2f6bff)] p-[2px]">
          <span className="block h-full w-full overflow-hidden rounded-full border-2 border-[#0a0a10]"><Photo id={p.cover} alt="" w={80} h={80} className="h-full w-full" /></span>
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <Link href={href} onClick={close} className="block truncate text-[14px] font-semibold hover:underline">{p.title}</Link>
          <span className="flex items-center gap-1 truncate text-[12px] text-white/55"><IPin size={11} /> {p.area}</span>
        </span>
        <span className="text-[12px] text-white/40">{ago(p.created_at)}</span>
      </header>

      <div
        className="relative aspect-square cursor-pointer select-none overflow-hidden bg-white/[0.04]"
        onDoubleClick={() => { onDoubleLove(); setPop((n) => n + 1); }}
      >
        <Photo id={p.cover} alt={p.title} w={840} className="h-full w-full" />
        <span className="absolute left-3 top-3 rounded-[8px] bg-black/55 px-2 py-1 text-[11px] font-semibold backdrop-blur-md">{when(p)}</span>
        <AnimatePresence>
          {pop > 0 && (
            <motion.span
              key={pop}
              className="pointer-events-none absolute inset-0 grid place-items-center"
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: [0.2, 1.15, 1], opacity: [0, 1, 1] }}
              exit={{ scale: 1.3, opacity: 0 }}
              transition={{ duration: 0.45 }}
              onAnimationComplete={() => setTimeout(() => setPop(0), 350)}
            >
              <svg width="96" height="96" viewBox="0 0 24 24" aria-hidden className="drop-shadow-[0_8px_24px_rgb(0_0_0/.5)]"><path d="M12 20.3s-7.8-4.6-7.8-10.2A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.8 2.7c0 5.6-7.8 10.2-7.8 10.2z" fill="#fff" /></svg>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-1 px-2.5 pt-1.5">
        <button onClick={onLove} aria-pressed={p.loved} aria-label={`${p.loved ? "Unlove" : "Love"} ${p.title}`} className="grid h-10 w-10 place-items-center transition-transform active:scale-75">
          <motion.span key={String(p.loved)} initial={{ scale: p.loved ? 0.5 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 700, damping: 12 }} className="grid">
            <Heart on={p.loved} size={26} />
          </motion.span>
        </button>
        <button onClick={share} aria-label={`Share ${p.title}`} className="grid h-10 w-10 place-items-center transition-transform active:scale-90"><IShare size={24} /></button>
        <Link href={href} onClick={close} className="ml-1 rounded-[9px] bg-white/[0.09] px-3 py-1.5 text-[12.5px] font-semibold hover:bg-white/[0.14]">View invite</Link>
        <button onClick={onSave} aria-pressed={saved} aria-label={`${saved ? "Unsave" : "Save"} ${p.title}`} className="ml-auto grid h-10 w-10 place-items-center transition-transform active:scale-90"><IBookmark size={24} bold={saved} /></button>
      </div>

      <div className="px-4">
        <p className="num text-[14px] font-semibold">{p.loves.toLocaleString("en-GB")} {p.loves === 1 ? "love" : "loves"}</p>
        <p className="mt-0.5 text-[14px] text-white/85">
          <span className="font-semibold text-white">{p.kind || "Party"}</span> in {p.area.split(",")[0]}. Come through 🎉
        </p>
      </div>
    </article>
  );
}
