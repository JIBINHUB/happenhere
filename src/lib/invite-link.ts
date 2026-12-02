/**
 * The party details travel inside the invite link (after the #), so a shared link opens the same
 * card without a backend. The part after # is never sent to the server.
 */
import { THEME_BG, type PartyDraft } from "@/components/invitation";

const KEYS = ["type", "title", "message", "date", "time", "area", "place", "theme", "cover", "dress", "capacity", "plusOnes", "approval", "deadline"] as const;

export function encodeInvite(d: PartyDraft) {
  // when the host approves guests, the exact spot is not put in the link
  const safe: PartyDraft = d.approval ? { ...d, place: "" } : d;
  const bytes = new TextEncoder().encode(JSON.stringify(KEYS.map((k) => safe[k])));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeInvite(hash: string, fallback: PartyDraft): PartyDraft {
  const raw = hash.replace(/^#/, "");
  if (!raw) return fallback;
  try {
    const bin = atob(raw.replace(/-/g, "+").replace(/_/g, "/"));
    const list: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!Array.isArray(list)) return fallback;
    const out: Record<string, unknown> = { ...fallback };
    KEYS.forEach((k, i) => {
      const v = list[i];
      if (typeof v === typeof fallback[k]) out[k] = typeof v === "string" ? v.slice(0, 400) : v;
    });
    const d = out as PartyDraft;
    // only our own pictures and styles, whatever the link says
    if (!/^\/photos\/[\w-]+\.jpg$/.test(d.cover)) d.cover = fallback.cover;
    if (!Object.hasOwn(THEME_BG, d.theme)) d.theme = fallback.theme;
    return d;
  } catch {
    return fallback;
  }
}
