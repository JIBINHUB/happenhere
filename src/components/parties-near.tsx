"use client";

/**
 * Host's header button: only appears on a device that has hosted a party (bx.myParty, saved by /host) or
 * is logged in as an organiser (bx.org, e.g. the Magic Star Night organiser). It opens their dashboard:
 * their events (link to the organiser dashboard), their party (invite, link, loves if listed), then parties nearby.
 */
import Link from "next/link";
import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { DEFAULT_CITY, dbToEvent, fmtDate, type EventItem } from "@/lib/data";
import { orgOverview } from "@/lib/org-api";
import { INVITE_PATH, listParties, loveParty, myCity, type PublicParty } from "@/lib/parties";
import { Photo } from "./ui";
import { IBookmark, ICheck, IParty, IPin, IPlus, IShare, IX } from "./icons";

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

type MyParty = { title: string; cover: string; date?: string; time?: string; href: string };

/** The party this device hosted, and the ids it put on Brittix (so we can show its loves) */
function readMine(): { party: MyParty | null; listed: string[] } {
  try {
    const p = JSON.parse(localStorage.getItem("bx.myParty") || "null") as MyParty | null;
    const listed = Object.keys(localStorage).filter((k) => k.startsWith("bx.listed.")).map((k) => localStorage.getItem(k) || "").filter(Boolean);
    return { party: p?.href?.startsWith("/invite/") && typeof p.cover === "string" ? p : null, listed };
  } catch {
    return { party: null, listed: [] };
  }
}

export function PartiesNear() {
  const path = usePathname();
  const [mine, setMine] = useState<{ party: MyParty | null; listed: string[] }>({ party: null, listed: [] });
  const [copied, setCopied] = useState(false);
  const [orgEvents, setOrgEvents] = useState<EventItem[] | null>(null);
  const [orgTick, setOrgTick] = useState(0);
  useEffect(() => {
    setMine(readMine());
    let t: string | null = null;
    try { t = localStorage.getItem("bx.org"); } catch {}
    if (!t) return setOrgEvents(null);
    let live = true;
    orgOverview(t).then((r) => {
      if (!live) return;
      if (r.ok) setOrgEvents(r.data.events.map(dbToEvent).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      else setOrgEvents(r.error === "session" ? null : []);
    });
    return () => { live = false; };
  }, [path, orgTick]);
  useEffect(() => {
    const on = () => setOrgTick((n) => n + 1);
    window.addEventListener("bx:org", on);
    return () => window.removeEventListener("bx:org", on);
  }, []);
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

  const myListed = parties?.find((p) => mine.listed.includes(p.id));
  // Only for people who have hosted a party or run an event, and never on the login / dashboard pages themselves
  const hasEvents = !!orgEvents && orgEvents.length > 0;
  if ((!mine.party && !hasEvents) || /^\/(login|dashboard|organise\/dashboard|jibin)(\/|$)/.test(path)) return null;
  const party = mine.party;
  const copy = async () => {
    if (!party) return;
    try {
      await navigator.clipboard.writeText(location.origin + party.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={`${hasEvents ? "Your events" : "Your party"}${myListed ? `, ${myListed.loves} ${myListed.loves === 1 ? "love" : "loves"}` : ""}`} title={hasEvents ? "Your events" : "Your party"} className="soft-btn relative grid h-[52px] w-[52px] place-items-center rounded-full">
        <IParty size={23} />
        {myListed && (
          <span className="num absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center gap-0.5 rounded-full px-1.5 text-[10.5px] font-bold text-white ring-2 ring-[#0c0c16]" style={{ background: RED }}>
            <svg width="9" height="9" viewBox="0 0 24 24" aria-hidden><path d="M12 21s-8.5-5-8.5-11A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 3c0 6-8.5 11-8.5 11z" fill="#fff" /></svg>
            {myListed.loves > 999 ? "1k+" : myListed.loves}
          </span>
        )}
      </button>

      {typeof document !== "undefined" && createPortal(
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[200]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <button aria-label="Close" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
            <motion.section
              role="dialog"
              aria-label={hasEvents ? "Your events" : "Your party"}
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              className="absolute inset-x-2 bottom-2 flex max-h-[calc(100dvh-16px)] flex-col overflow-hidden rounded-[28px] border border-hair bg-[rgb(20_20_50/.94)] text-fg shadow-[0_24px_60px_-20px_rgb(0_0_0/.8)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[84px] sm:max-h-[calc(100dvh-108px)] sm:w-[400px]"
            >
              <span aria-hidden className="absolute inset-x-8 top-0 h-px bg-[image:var(--aurora)] opacity-70" />
              <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-6">
                <h2 className="font-display text-[26px] leading-[1.05]">
                  Your<br />
                  <span className="aurora-text font-normal">{hasEvents ? "events" : "party"}</span>
                </h2>
                <button onClick={() => setOpen(false)} aria-label="Close" className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-fg-3 hover:bg-tint hover:text-white"><IX size={20} /></button>
              </div>

              {hasEvents && orgEvents && (
                <div className="mx-4 mb-4 rounded-[20px] border border-hair bg-white/[0.04] p-3">
                  {orgEvents.length === 0 ? (
                    <p className="px-1 py-2 text-[13.5px] text-fg-3">No events yet. Add one from your dashboard.</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {orgEvents.slice(0, 3).map((e) => (
                        <li key={e.slug}>
                          <Link href={`/events/${e.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-[14px] transition-colors hover:bg-tint">
                            <Photo id={e.thumb ?? e.cover} alt="" w={160} className="h-14 w-14 shrink-0 rounded-[12px]" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[15px] font-semibold">{e.title}</span>
                              <span className="num block truncate text-[13px] text-fg-3">{fmtDate(e.startsAt, { weekday: "short", day: "numeric", month: "short" })}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link href="/dashboard" onClick={() => setOpen(false)} className="aurora mt-3 flex h-10 items-center justify-center rounded-full text-[13.5px] font-semibold">Open dashboard</Link>
                </div>
              )}
              {party && (
              <div className="mx-4 mb-4 rounded-[20px] border border-hair bg-white/[0.04] p-3">
                <div className="flex items-center gap-3">
                  <Photo id={party.cover} alt="" w={160} className="h-16 w-16 shrink-0 rounded-[14px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold">{party.title}</p>
                    {party.date && <p className="num truncate text-[13px] text-fg-3">{fmtDate(`${party.date}T${party.time || "20:00"}`, { weekday: "short", day: "numeric", month: "short" })}{party.time ? ` · ${party.time}` : ""}</p>}
                    <p className="label mt-0.5 text-[9.5px] text-[#bda4ff]">{myListed ? <>On Brittix · <span style={{ color: RED }}>♥ {myListed.loves}</span></> : "Invite link only"}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link href={party.href} onClick={() => setOpen(false)} className="aurora flex h-10 items-center justify-center rounded-full text-[13.5px] font-semibold">Open invite</Link>
                  <button onClick={copy} className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-hair text-[13.5px] font-medium text-fg-2 hover:bg-tint">
                    {copied ? <><ICheck size={15} />Copied</> : <><IShare size={15} />Copy link</>}
                  </button>
                </div>
              </div>
              )}
              <p className="label px-6 pb-2.5">Parties {allUk ? "across the UK" : `near ${city}`}</p>
              <div className="flex gap-2 px-6 pb-4">
                {[[false, "Nearby"], [true, "All UK"]].map(([v, l]) => {
                  const on = allUk === v;
                  return (
                    <button key={String(v)} onClick={() => setAllUk(v as boolean)} aria-pressed={on}
                      className={clsx("flex h-9 items-center rounded-full px-4 text-[13.5px] font-medium transition-colors",
                        on ? "bg-white text-[#111]" : "border border-hair text-fg-2 hover:bg-tint")}>
                      {l as string}
                    </button>
                  );
                })}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]">
                {parties === null ? (
                  <div className="space-y-1 px-3 pb-3">
                    {[0, 1, 2].map((k) => (
                      <div key={k} className="flex items-center gap-4 px-3 py-2.5">
                        <div className="h-14 w-14 animate-pulse rounded-[12px] bg-white/[0.06]" />
                        <div className="flex-1 space-y-2"><div className="h-3.5 w-2/3 animate-pulse rounded bg-white/[0.06]" /><div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" /></div>
                      </div>
                    ))}
                  </div>
                ) : !parties.length ? (
                  <div className="px-8 pb-8 pt-8 text-center">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[image:var(--aurora)] p-[2px]"><span className="grid h-full w-full place-items-center rounded-full bg-ink-2"><IParty size={24} /></span></span>
                    <p className="mt-4 text-[17px] font-semibold">{failed ? "Couldn't load parties" : "No parties yet"}</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-fg-3">{failed ? "Check your connection and try again." : `Parties ${allUk ? "across the UK" : `near ${city}`} will show up here.`}</p>
                  </div>
                ) : (
                  <ul className="px-3 pb-2">
                    {parties.map((p) => (
                      <Row key={p.id} p={p} saved={saved.includes(p.id)} onSave={() => flipSaved(p.id)} onLove={() => toggle(p)} close={() => setOpen(false)} />
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-hair px-6 pb-5 pt-4">
                <p className="label min-w-0">Area only, no address</p>
                <Link href="/host" onClick={() => setOpen(false)} className="aurora flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 text-[14px] font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98]">
                  <IPlus size={18} />Host another
                </Link>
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

function Row({ p, saved, onSave, onLove, close }: { p: PublicParty; saved: boolean; onSave: () => void; onLove: () => void; close: () => void }) {
  const href = `${INVITE_PATH}#${p.invite_hash}`;
  const share = async () => {
    const url = `${window.location.origin}${href}`;
    try {
      if (navigator.share) await navigator.share({ title: p.title, text: `${p.title} · ${p.area}`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };
  return (
    <li className="group flex items-center gap-4 rounded-[18px] px-3 py-2.5 transition-colors hover:bg-tint">
      <Link href={href} onClick={close} className="flex min-w-0 flex-1 items-center gap-4">
        <Photo id={p.cover} alt="" w={160} h={160} className="h-14 w-14 shrink-0 rounded-[12px]" />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">{p.title}</span>
          <span className="block truncate text-[13px] text-fg-3">{p.area.split(",")[0]} · {when(p)}</span>
          <span className="label mt-0.5 block text-[9.5px] text-[#bda4ff]">{p.kind || "Party"} · {ago(p.created_at)} ago</span>
        </span>
      </Link>
      <div className="flex shrink-0 items-center">
        <button onClick={share} aria-label={`Share ${p.title}`} className="hidden h-9 w-9 place-items-center rounded-full text-fg-3 hover:bg-tint hover:text-white group-hover:grid"><IShare size={18} /></button>
        <button onClick={onSave} aria-pressed={saved} aria-label={`${saved ? "Unsave" : "Save"} ${p.title}`} className={clsx("h-9 w-9 place-items-center rounded-full text-fg-3 hover:bg-tint hover:text-white", saved ? "grid" : "hidden group-hover:grid")}><IBookmark size={18} bold={saved} /></button>
        <button onClick={onLove} aria-pressed={p.loved} aria-label={`${p.loved ? "Unlove" : "Love"} ${p.title}, ${p.loves} ${p.loves === 1 ? "love" : "loves"}`}
          className={clsx("flex h-9 items-center gap-1 rounded-full px-2.5 text-[13px] hover:bg-white/[0.08]", p.loved ? "bg-flame/15 text-flame-2" : "text-fg-3")}>
          <motion.span key={String(p.loved)} initial={{ scale: p.loved ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 15 }} className="grid">
            <Heart on={p.loved} size={18} />
          </motion.span>
          <span className="num">{p.loves}</span>
        </button>
      </div>
    </li>
  );
}
