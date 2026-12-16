"use client";

/**
 * Keeps a logged-in customer's things in the database (Supabase member_data), so they follow them to any device:
 * tickets, saved events, follows, their party, profile, city and story picks.
 * - On log in (or page load while logged in): fetch the account's copy, merge it with this device, save both.
 * - Afterwards, every change to one of those keys on this device is pushed to the account a moment later.
 * - On log out the account's things are cleared from this device (they stay safe in the account).
 * The rest of the site keeps reading and writing localStorage as before; this sits underneath it.
 */
import { useEffect } from "react";
import { MEMBER_KEY, memberDataGet, memberDataPut } from "@/lib/member-api";

const KEYS = ["bx.tickets", "bx.saved", "bx.follow", "bx.artists", "bx.profile", "bx.myParty", "bx.savedParties", "bx.hostId", "hh.story.choices", "hh.city"];
const synced = (k: string) => KEYS.includes(k) || /^bx\.listed\.[A-Za-z0-9_-]{1,600}$/.test(k);

const parse = (raw: string | null): unknown => {
  if (raw == null) return undefined;
  try { return JSON.parse(raw); } catch { return raw; } // plain strings (city, host id, listed party id)
};
const encode = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Account copy + device copy → one. Lists and maps are combined; single values prefer the account's. */
function merge(key: string, server: unknown, local: unknown): unknown {
  if (server === undefined) return local;
  if (local === undefined) return server;
  if (key === "bx.tickets" && Array.isArray(server) && Array.isArray(local)) {
    const seen = new Set<string>();
    return [...server, ...local].filter((t) => {
      const ref = isObj(t) ? String(t.ref) : JSON.stringify(t);
      if (seen.has(ref)) return false;
      seen.add(ref);
      return true;
    });
  }
  if (Array.isArray(server) && Array.isArray(local)) return [...new Set([...server, ...local].map((x) => JSON.stringify(x)))].map((x) => JSON.parse(x));
  if (key !== "bx.profile" && key !== "bx.myParty" && isObj(server) && isObj(local)) return { ...server, ...local };
  return server;
}

let pending = new Map<string, unknown>();
let timer: number | undefined;
let quiet = false; // our own writes while merging shouldn't be pushed back one by one

function flush() {
  const token = localStorage.getItem(MEMBER_KEY);
  const batch = pending;
  pending = new Map();
  if (!token) return;
  for (const [k, v] of batch) void memberDataPut(token, k, v ?? null);
}
function queue(key: string, value: unknown) {
  pending.set(key, value);
  window.clearTimeout(timer);
  timer = window.setTimeout(flush, 600);
}

async function pull() {
  const token = localStorage.getItem(MEMBER_KEY);
  if (!token) return;
  const r = await memberDataGet(token);
  if (!r.ok) return;
  const server = r.data.data ?? {};
  const keys = new Set([...Object.keys(server), ...Object.keys(localStorage).filter(synced)]);
  let changedHere = false;
  quiet = true;
  try {
    for (const k of keys) {
      if (!synced(k)) continue;
      const local = parse(localStorage.getItem(k));
      const both = merge(k, server[k], local);
      if (both === undefined) continue;
      if (JSON.stringify(both) !== JSON.stringify(local)) {
        localStorage.setItem(k, encode(both));
        changedHere = true;
      }
      if (JSON.stringify(both) !== JSON.stringify(server[k])) queue(k, both);
    }
  } finally {
    quiet = false;
  }
  // the page read the old device copy when it opened: show the account's things straight away
  if (changedHere && !sessionStorage.getItem("bx.synced")) {
    sessionStorage.setItem("bx.synced", "1");
    location.reload();
  }
}

function clearDevice() {
  quiet = true;
  try {
    for (const k of Object.keys(localStorage)) if (synced(k)) localStorage.removeItem(k);
  } finally {
    quiet = false;
  }
  pending = new Map();
  sessionStorage.removeItem("bx.synced");
}

export function AccountSync() {
  useEffect(() => {
    const proto = Storage.prototype;
    const set = proto.setItem;
    const remove = proto.removeItem;
    proto.setItem = function (this: Storage, k: string, v: string) {
      set.call(this, k, v);
      if (this !== localStorage) return;
      if (k === MEMBER_KEY) { sessionStorage.removeItem("bx.synced"); void pull(); return; }
      if (!quiet && synced(k) && localStorage.getItem(MEMBER_KEY)) queue(k, parse(v));
    };
    proto.removeItem = function (this: Storage, k: string) {
      const wasMember = this === localStorage && k === MEMBER_KEY && localStorage.getItem(MEMBER_KEY);
      if (this === localStorage && !quiet && synced(k) && localStorage.getItem(MEMBER_KEY)) queue(k, null);
      if (wasMember) flush();
      remove.call(this, k);
      if (wasMember) clearDevice();
    };
    void pull();
    const away = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", away);
    return () => {
      proto.setItem = set;
      proto.removeItem = remove;
      document.removeEventListener("visibilitychange", away);
    };
  }, []);
  return null;
}
