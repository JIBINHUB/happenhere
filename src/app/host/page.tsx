"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { PHOTOS } from "@/lib/data";
import { encodeInvite } from "@/lib/invite-link";
import { addParty, removeParty } from "@/lib/parties";
import { SAMPLE_PARTY } from "@/lib/sample-party";
import { PlaceMap } from "@/components/place-map";
import { Chip, Photo, Pill } from "@/components/ui";
import { ICheck, IPin } from "@/components/icons";
import { Invitation, THEME_BG, type PartyDraft } from "@/components/invitation";

const TYPES = ["Birthday", "House party", "Anniversary", "Engagement", "Student night", "Family", "Something else"];
const THEMES: { id: PartyDraft["theme"]; name: string }[] = [
  { id: "flame", name: "Ember" },
  { id: "teal", name: "Lagoon" },
  { id: "blue", name: "Midnight" },
  { id: "violet", name: "Disco" },
  { id: "amber", name: "Golden" },
];
const COVERS = [PHOTOS.birthday, PHOTOS.party, PHOTOS.sparkle, PHOTOS.friends, PHOTOS.dinner];
const STEPS = ["Basics", "When & where", "Look", "Guests"];
const INVITE_PATH = "/invite/k7Q2-mX9p-4Lr8"; // demo link: the same for every invitation

export default function HostParty() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  // The link uses whatever address the site is opened on, so changing domain needs no code change
  const [host, setHost] = useState("brittix.vercel.app");
  useEffect(() => { setHost(window.location.host); }, []);
  const [d, setD] = useState<PartyDraft>(SAMPLE_PARTY);
  const [copied, setCopied] = useState(false);
  const [locating, setLocating] = useState<"" | "busy" | "failed">("");
  const hash = `#${encodeInvite(d)}`;
  const inviteUrl = `${host}${INVITE_PATH}${hash}`;
  const fullUrl = () => `${window.location.origin}${INVITE_PATH}${hash}`;
  const shareText = `You're invited to ${d.title || "my party"}!\n${d.date} at ${d.time} · ${d.area}\nhttps://${inviteUrl}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  const useMyLocation = () => {
    if (!navigator.geolocation) return setLocating("failed");
    setLocating("busy");
    navigator.geolocation.getCurrentPosition(
      (p) => { set("place", `${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`); setLocating(""); },
      () => setLocating("failed"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  const set = <K extends keyof PartyDraft>(k: K, v: PartyDraft[K]) => setD((p) => ({ ...p, [k]: v }));

  return (
    <div data-clarity-mask="true" className="mx-auto max-w-[1240px] px-4 pt-10 md:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_440px]">
        <div>
          <p className="label mb-3">Free for private parties</p>
          <h1 className="font-display text-[33px] leading-[1.06] md:text-[53px]">Create your party <span className="accent text-[1.1em]">invite.</span></h1>
          <p className="mt-5 max-w-lg text-[16px] text-fg-2">Add the details, choose a look and send the card to your guests. They see where it is, when it starts and how long is left, then reply from the link.</p>

          {!done ? (
            <>
              <ol className="mt-10 flex gap-2" aria-label="Steps">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex-1">
                    <button onClick={() => setStep(i)} className="w-full text-left" aria-current={step === i ? "step" : undefined}>
                      <span className={clsx("block h-[3px] rounded-full transition-colors duration-500", i <= step ? "brand-line" : "bg-tint-2")} />
                      <span className={clsx("mt-2 block text-[12.5px]", i === step ? "text-fg" : "text-fg-3")}>
                        <span className="num">0{i + 1}</span> {s}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>

              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="mt-8 space-y-6">
                  {step === 0 && (
                    <>
                      <Field label="What are you celebrating?">
                        <div className="flex flex-wrap gap-2">
                          {TYPES.map((t) => <Chip key={t} active={d.type === t} onClick={() => set("type", t)}>{t}</Chip>)}
                        </div>
                      </Field>
                      <Field label="Party name"><Input value={d.title} onChange={(v) => set("title", v)} /></Field>
                      <Field label="Message to guests">
                        <textarea value={d.message} onChange={(e) => set("message", e.target.value)} rows={3} className="w-full rounded-[22px] border border-hair bg-tint p-5 text-[15px] outline-none focus:border-hair" />
                      </Field>
                    </>
                  )}
                  {step === 1 && (
                    <>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="Date"><Input type="date" value={d.date} onChange={(v) => set("date", v)} /></Field>
                        <Field label="Start time"><Input type="time" value={d.time} onChange={(v) => set("time", v)} /></Field>
                      </div>
                      <Field label="Area shown on the card" hint="A short name, such as Hackney, London.">
                        <Input value={d.area} onChange={(v) => set("area", v)} />
                      </Field>
                      <Field label="Location on Google Maps" hint={d.approval ? "You approve guests, so the exact spot is left out of the link." : "Type a venue or address, or paste a Google Maps link."}>
                        <Input value={d.place} placeholder="e.g. London Fields, E8" onChange={(v) => set("place", v)} />
                        <button type="button" onClick={useMyLocation} className="mt-3 inline-flex items-center gap-2 rounded-full bg-tint px-4 py-2.5 text-[13.5px] font-medium hover:bg-tint-2">
                          <IPin size={16} /> {locating === "busy" ? "Finding you…" : "Use my current location"}
                        </button>
                        {locating === "failed" && <p role="alert" className="mt-2 text-[12.5px] text-fg-2">We couldn&apos;t get your location. Type the address instead.</p>}
                        <PlaceMap place={d.place} className="mt-3" />
                      </Field>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <Field label="Cover">
                        <div className="flex gap-3 overflow-x-auto no-scrollbar">
                          {COVERS.map((c) => (
                            <button key={c} onClick={() => set("cover", c)} aria-pressed={d.cover === c} aria-label="Choose cover photo" className={clsx("relative shrink-0 overflow-hidden rounded-[22px] ring-2 transition", d.cover === c ? "ring-fg" : "ring-transparent opacity-70 hover:opacity-100")}>
                              <Photo id={c} alt="" w={240} h={300} className="h-28 w-22 w-[88px]" />
                              {d.cover === c && <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-fg text-ink"><ICheck size={14} /></span>}
                            </button>
                          ))}
                        </div>
                      </Field>
                      <Field label="Invitation style">
                        <div className="flex flex-wrap gap-3">
                          {THEMES.map((t) => (
                            <button key={t.id} onClick={() => set("theme", t.id)} aria-pressed={d.theme === t.id} style={{ background: THEME_BG[t.id] }} className={clsx("h-14 w-14 rounded-full ring-2 ring-offset-[3px] ring-offset-ink transition", d.theme === t.id ? "ring-fg" : "ring-white/15 hover:ring-white/40")}>
                              <span className="sr-only">{t.name}</span>
                            </button>
                          ))}
                        </div>
                      </Field>
                      <Field label="Dress code"><Input value={d.dress} onChange={(v) => set("dress", v)} /></Field>
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <Field label="Guest limit">
                        <div className="flex items-center gap-4">
                          <input type="range" min={5} max={200} value={d.capacity} onChange={(e) => set("capacity", +e.target.value)} className="flex-1 accent-[#ff5a24]" aria-label="Guest limit" />
                          <span className="num w-12 text-right text-[18px]">{d.capacity}</span>
                        </div>
                      </Field>
                      <Field label="RSVP by"><Input type="date" value={d.deadline} onChange={(v) => set("deadline", v)} /></Field>
                      <Toggle label="Allow plus-ones" checked={d.plusOnes} onChange={(v) => set("plusOnes", v)} />
                      <Toggle label="I approve each guest before they see the exact location" checked={d.approval} onChange={(v) => set("approval", v)} />
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="mt-10 flex gap-3">
                {step > 0 && <Pill variant="ghost" onClick={() => setStep(step - 1)}>Back</Pill>}
                {step < STEPS.length - 1 ? (
                  <Pill onClick={() => setStep(step + 1)}>Continue</Pill>
                ) : (
                  <Pill
                    variant="flame"
                    onClick={() => {
                      setDone(true);
                      // remembered on this device so the home page "Happening now" row shows it first
                      try { localStorage.setItem("bx.myParty", JSON.stringify({ title: d.title || "My party", cover: d.cover, date: d.date, time: d.time, href: `${INVITE_PATH}${hash}` })); } catch {}
                    }}
                  >
                    Create invitation
                  </Pill>
                )}
              </div>
            </>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-10 rounded-[22px] border border-hair p-7">
              <p className="label">Ready to send</p>
              <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">Your invite is ready 🎉</p>
              <p className="mt-2 text-fg-2">Send the link. It opens your card with the {d.approval ? "area" : "map"}, date, time and countdown. Anyone who has the link can see it.</p>
              <div className="num mt-5 truncate rounded-[22px] bg-tint px-4 py-3.5 text-[13px] text-fg-2">{inviteUrl}</div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Pill href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} variant="flame">Share on WhatsApp</Pill>
                <Pill variant="ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</Pill>
                <Pill href={`${INVITE_PATH}${hash}`} variant="ghost">Open guest view</Pill>
                <Pill variant="ghost" onClick={() => setDone(false)}>Edit details</Pill>
              </div>
              <ListNearby d={d} />
              <div className="mt-8 grid grid-cols-4 gap-2 text-center">
                {[["Going", 0], ["Maybe", 0], ["Can't", 0], ["Pending", 0]].map(([l, n]) => (
                  <div key={l} className="rounded-[22px] bg-tint py-4">
                    <p className="num text-[22px]">{n}</p>
                    <p className="label mt-1 text-[10px]">{l}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="label mb-3 text-center">Live preview</p>
          <Invitation d={d} />
          {/* the "When & where" step already shows the map next to its field */}
          {(done || step !== 1) && !d.approval && <PlaceMap place={d.place} className="mx-auto mt-3 max-w-[400px]" />}
        </div>
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 text-[14px] font-medium">{label}</p>
      {children}
      {hint && <p className="mt-2 text-[12.5px] text-fg-3">{hint}</p>}
    </div>
  );
}
function Input({ value, onChange, type = "text", placeholder }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="num-input h-14 w-full rounded-[22px] border border-hair bg-tint px-5 text-[15px] outline-none [color-scheme:dark] placeholder:text-fg-3 focus:border-hair" />;
}
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between rounded-[22px] bg-tint p-4 text-left text-[15px]">
      {label}
      <span className={clsx("relative h-7 w-12 rounded-full transition-colors", checked ? "bg-flame" : "bg-tint-2")}>
        <span className={clsx("absolute top-1 h-5 w-5 rounded-full bg-white transition-transform", checked ? "translate-x-6" : "translate-x-1")} />
      </span>
    </button>
  );
}

/**
 * "Show on Brittix": lists the party (area only, never the exact spot) in Parties near you, where
 * people can love it. The host can take it down again from here.
 */
function ListNearby({ d }: { d: PartyDraft }) {
  const key = `bx.listed.${encodeInvite({ ...d, place: "" })}`;
  const [id, setId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try { setId(localStorage.getItem(key)); } catch {}
  }, [key]);
  const ready = d.title.trim().length > 0 && d.area.trim().length > 1 && /^\d{4}-\d{2}-\d{2}$/.test(d.date);
  const list = async () => {
    setBusy(true);
    setError("");
    try {
      const hash = encodeInvite({ ...d, place: "", approval: true });
      const newId = await addParty({ title: d.title.trim(), kind: d.type, area: d.area.trim(), date: d.date, time: d.time, cover: d.cover, theme: d.theme, hash });
      setId(newId);
      try { localStorage.setItem(key, newId); } catch {}
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn't list it, try again");
    } finally {
      setBusy(false);
    }
  };
  const unlist = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await removeParty(id);
      setId(null);
      try { localStorage.removeItem(key); } catch {}
    } catch {
      setError("Couldn't take it down, try again");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-white/10 bg-white/[0.04] p-4">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold">{id ? "Listed on Brittix ✨" : "Show it to people nearby?"}</p>
        <p className="mt-0.5 text-[13px] text-fg-2">
          {id ? `People around ${d.area} can see and love it. Only the area shows, never the address.` : `Lists it in Parties near you around ${d.area || "your area"}. Only the area shows, never the address.`}
        </p>
        {error && <p className="mt-1 text-[12.5px] text-flame-2">{error}</p>}
      </div>
      {id ? (
        <Pill variant="ghost" onClick={unlist} disabled={busy}>{busy ? "Removing…" : "Take it down"}</Pill>
      ) : (
        <Pill variant="white" onClick={list} disabled={busy || !ready}>{busy ? "Listing…" : "Show on Brittix"}</Pill>
      )}
    </div>
  );
}
