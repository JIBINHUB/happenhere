"use client";

/**
 * Header button: the Party radar. The badge shows the newest party's love count; the panel shows a
 * sonar of parties around the visitor's city, then a card per party to love, share or save, and a
 * way to host your own.
 */
import Link from "next/link";
import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { DEFAULT_CITY, fmtDate } from "@/lib/data";
import { INVITE_PATH, listParties, loveParty, myCity, type PublicParty } from "@/lib/parties";
import { Photo } from "./ui";
import { IBookmark, IParty, IPin, IPlus, IShare, IX } from "./icons";

const RED = "#ff5a24"; // Brittix flame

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

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={`Parties near ${city}${latest ? `, latest has ${latest.loves} ${latest.loves === 1 ? "love" : "loves"}` : ""}`} title="Party radar" className="soft-btn relative grid h-[52px] w-[52px] place-items-center rounded-full">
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
            <button aria-label="Close" className="absolute inset-0 bg-[rgb(2_4_16/.6)] backdrop-blur-[5px]" onClick={() => setOpen(false)} />
            <motion.section
              role="dialog"
              aria-label="Party radar"
              initial={{ y: 40, opacity: 0, scale: 0.96, filter: "blur(8px)" }}
              animate={{ y: 0, opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ y: 30, opacity: 0, scale: 0.97, filter: "blur(6px)" }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className="absolute inset-x-2 bottom-2 flex max-h-[calc(100dvh-16px)] flex-col overflow-hidden rounded-[32px] border border-white/[0.12] bg-[linear-gradient(180deg,rgb(14_24_70/.9),rgb(4_6_20/.94)_55%)] text-white shadow-[0_40px_100px_-30px_rgb(0_0_0/.95),0_0_60px_-20px_rgb(47_107_255/.55)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[84px] sm:max-h-[calc(100dvh-108px)] sm:w-[420px]"
            >
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]">
                {/* header */}
                <div className="flex items-start justify-between gap-3 px-5 pt-5">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.34em] text-[#8fb0ff]">Brittix · Party radar</p>
                    <h2 className="mt-1.5 text-[26px] font-semibold leading-[1.05] tracking-[-0.03em]">
                      {allUk ? "Across the UK" : <>Around <span className="text-[#8fb0ff]">{city}</span></>}
                    </h2>
                  </div>
                  <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.06] transition-transform hover:rotate-90"><IX size={18} /></button>
                </div>

                {/* radar */}
                <Radar parties={parties ?? []} loading={parties === null} onPick={(id) => document.getElementById(`bx-party-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" })} />

                <div className="mx-5 flex items-center justify-between">
                  <p className="num text-[13px] text-white/60">
                    {parties === null ? "Scanning…" : failed ? "Couldn't reach the radar" : parties.length ? `${parties.length} ${parties.length === 1 ? "party" : "parties"} on the radar` : "Nothing on the radar yet"}
                  </p>
                  <div className="flex rounded-full border border-white/10 bg-black/30 p-0.5 text-[12px] font-medium">
                    {[[false, "Nearby"], [true, "All UK"]].map(([v, l]) => (
                      <button key={String(v)} onClick={() => setAllUk(v as boolean)} className={clsx("rounded-full px-3 py-1 transition-colors", allUk === v ? "bg-[#2f6bff] text-white" : "text-white/60 hover:text-white")}>{l as string}</button>
                    ))}
                  </div>
                </div>

                {parties && parties.length > 0 ? (
                  <ul className="space-y-2.5 px-4 pb-4 pt-3">
                    {parties.map((p, i) => (
                      <Card key={p.id} p={p} index={i} saved={saved.includes(p.id)} onSave={() => flipSaved(p.id)} onLove={() => toggle(p)} close={() => setOpen(false)} />
                    ))}
                  </ul>
                ) : parties && !failed ? (
                  <p className="px-8 pb-5 pt-3 text-center text-[13.5px] text-white/55">When someone {allUk ? "in the UK" : `near ${city}`} lists a party, it lights up here.</p>
                ) : null}
              </div>

              <div className="shrink-0 border-t border-white/[0.08] bg-black/20 p-4">
                <Link href="/host" onClick={() => setOpen(false)} className="group flex h-[52px] items-center justify-center gap-2 rounded-full bg-[linear-gradient(100deg,#2f6bff,#5b8cff_55%,#7f9cff)] text-[15px] font-semibold shadow-[0_14px_34px_-12px_rgb(47_107_255/.9)] transition-transform active:scale-[0.98]">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 transition-transform group-hover:rotate-90"><IPlus size={16} /></span>
                  {parties?.length ? "Host a party" : "Put the first party on the radar"}
                </Link>
                <p className="mt-2 text-center text-[11px] text-white/40">Only the area shows, never the address</p>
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

/** Stable pseudo-random number 0–1 from a string, so a party's dot keeps its place */
function hash(str: string, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** The sonar: rings around the city, a sweeping beam, and a dot per party (newest glows brightest) */
function Radar({ parties, loading, onPick }: { parties: PublicParty[]; loading: boolean; onPick: (id: string) => void }) {
  return (
    <div className="relative mx-auto my-4 aspect-square w-[min(240px,62vw)]">
      <div className="absolute inset-0 rounded-full border border-[#5b8cff]/25 bg-[radial-gradient(circle,rgb(47_107_255/.18),transparent_70%)]" />
      <div className="absolute inset-[18%] rounded-full border border-[#5b8cff]/20" />
      <div className="absolute inset-[36%] rounded-full border border-[#5b8cff]/20" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#5b8cff]/15" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-[#5b8cff]/15" />
      <div className="bx-radar-sweep absolute inset-0 rounded-full" />
      {/* you */}
      <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_4px_rgb(255_255_255/.15),0_0_16px_#fff]" />
      {!loading && parties.slice(0, 12).map((p, i) => {
        const angle = hash(p.id) * Math.PI * 2;
        const r = 0.2 + hash(p.id, 7) * 0.26; // share of the width from the centre
        const newest = i === 0;
        return (
          <motion.button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            aria-label={`${p.title} in ${p.area}`}
            title={p.title}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.08, type: "spring", stiffness: 400, damping: 18 }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${50 + Math.cos(angle) * r * 100}%`, top: `${50 + Math.sin(angle) * r * 100}%` }}
          >
            <span className={clsx("relative block rounded-full", newest ? "h-3.5 w-3.5 bg-[#ff5a24] shadow-[0_0_14px_#ff5a24]" : "h-2.5 w-2.5 bg-[#8fb0ff] shadow-[0_0_10px_#5b8cff]")}>
              <span className={clsx("absolute inset-0 animate-ping rounded-full opacity-60", newest ? "bg-[#ff5a24]" : "bg-[#8fb0ff]")} style={{ animationDelay: `${i * 0.3}s`, animationDuration: "2.4s" }} />
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

function Card({ p, index, saved, onSave, onLove, close }: { p: PublicParty; index: number; saved: boolean; onSave: () => void; onLove: () => void; close: () => void }) {
  const href = `${INVITE_PATH}#${p.invite_hash}`;
  const share = async () => {
    const url = `${window.location.origin}${href}`;
    try {
      if (navigator.share) await navigator.share({ title: p.title, text: `${p.title} · ${p.area}`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };
  return (
    <motion.li
      id={`bx-party-${p.id}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={clsx("relative flex gap-3 rounded-[22px] border p-2.5 backdrop-blur-md", index === 0 ? "border-[#ff5a24]/35 bg-[rgb(255_90_36/.07)]" : "border-white/10 bg-white/[0.045]")}
    >
      <Link href={href} onClick={close} className="relative block h-[92px] w-[92px] shrink-0 overflow-hidden rounded-[16px]">
        <Photo id={p.cover} alt="" w={220} h={220} className="h-full w-full" />
        {index === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-[#ff5a24] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em]">New</span>}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#8fb0ff]">{p.kind || "Party"} · {ago(p.created_at)} ago</p>
        <Link href={href} onClick={close} className="mt-0.5 line-clamp-2 text-[15.5px] font-semibold leading-snug hover:underline">{p.title}</Link>
        <p className="mt-auto flex items-center gap-1 truncate text-[12px] text-white/60"><IPin size={12} /> {p.area} · {when(p)}</p>
        <div className="mt-1.5 flex items-center gap-1">
          <button onClick={share} aria-label={`Share ${p.title}`} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><IShare size={17} /></button>
          <button onClick={onSave} aria-pressed={saved} aria-label={`${saved ? "Unsave" : "Save"} ${p.title}`} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><IBookmark size={17} bold={saved} /></button>
        </div>
      </div>
      <button
        onClick={onLove}
        aria-pressed={p.loved}
        aria-label={`${p.loved ? "Unlove" : "Love"} ${p.title}, ${p.loves} ${p.loves === 1 ? "love" : "loves"}`}
        className={clsx("flex w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-[16px] border transition-[transform,background] active:scale-90",
          p.loved ? "border-[#ff5a24]/50 bg-[rgb(255_90_36/.16)] text-[#ff7444]" : "border-white/10 bg-white/[0.04] text-white/80 hover:text-white")}
      >
        <motion.span key={String(p.loved)} initial={{ scale: p.loved ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 700, damping: 12 }} className="grid">
          <Heart on={p.loved} size={22} />
        </motion.span>
        <span className="num text-[12px] font-bold text-white">{p.loves}</span>
      </button>
    </motion.li>
  );
}
