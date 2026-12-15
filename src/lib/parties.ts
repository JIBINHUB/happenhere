"use client";

/**
 * Public parties: hosts can list their party (area only) so people nearby find it, and anyone can
 * love it. Stored in Supabase (public_parties / party_loves), reached only through its functions.
 * Each device gets an anonymous id for loves and for owning its listings.
 */
import { supabase } from "./supabase";

export type PublicParty = {
  id: string;
  title: string;
  kind: string;
  area: string;
  party_date: string;
  party_time: string;
  cover: string;
  theme: string;
  invite_hash: string;
  loves: number;
  loved: boolean;
  created_at: string;
};

export const INVITE_PATH = "/invite/k7Q2-mX9p-4Lr8";

function deviceId(key: string) {
  try {
    let v = localStorage.getItem(key);
    if (!v) {
      v = crypto.randomUUID();
      localStorage.setItem(key, v);
    }
    return v;
  } catch {
    return crypto.randomUUID();
  }
}
/** Anonymous id for this device's loves. */
export const voterId = () => deviceId("bx.voter");
/** Anonymous id that owns this device's listings (needed to take one down). */
export const hostId = () => deviceId("bx.hostId");

export async function listParties(city: string | null): Promise<PublicParty[]> {
  const { data, error } = await supabase.rpc("list_parties", { p_city: city, p_voter: voterId() });
  if (error) throw error;
  return (data as PublicParty[]) ?? [];
}

export async function loveParty(id: string, love: boolean): Promise<number> {
  const { data, error } = await supabase.rpc("love_party", { p_id: id, p_voter: voterId(), p_love: love });
  if (error) throw error;
  return data as number;
}

export async function addParty(p: { title: string; kind: string; area: string; date: string; time: string; cover: string; theme: string; hash: string }) {
  const { data, error } = await supabase.rpc("add_party", {
    p_title: p.title,
    p_kind: p.kind,
    p_area: p.area,
    p_date: p.date,
    p_time: p.time,
    p_cover: p.cover,
    p_theme: p.theme,
    p_hash: p.hash,
    p_host: hostId(),
  });
  if (error) throw error;
  return data as string;
}

export async function removeParty(id: string) {
  const { data, error } = await supabase.rpc("remove_party", { p_id: id, p_host: hostId() });
  if (error) throw error;
  return data as boolean;
}

/** The visitor's chosen city (from the location pill), or null before they've picked one. */
export function myCity(): string | null {
  try {
    return localStorage.getItem("hh.city");
  } catch {
    return null;
  }
}
