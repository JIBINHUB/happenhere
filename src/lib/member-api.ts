import { call } from "@/lib/admin-api";

/** Customer accounts for the Profile page. Passwords and tokens are checked inside Supabase. */
export type Member = { id: string; name: string; username: string; email: string; created_at: string; organiser?: boolean; avatar?: string | null };
type Session = { token: string; member: Member };

export const MEMBER_KEY = "bx.member";
export const memberSignup = (f: { name: string; username: string; email: string; password: string }) =>
  call<Session>("member_signup", { p_name: f.name, p_username: f.username, p_email: f.email, p_password: f.password });
export const memberLogin = (login: string, password: string) => call<Session>("member_login", { p_login: login, p_password: password });
export const memberLogout = (token: string) => call<{ ok: true }>("member_logout", { p_token: token });
export const memberMe = (token: string) => call<{ member: Member }>("member_me", { p_token: token });
export const memberDataGet = (token: string) => call<{ data: Record<string, unknown> }>("member_data_get", { p_token: token });
export const memberDataPut = (token: string, key: string, value: unknown) =>
  call<{ ok: true }>("member_data_put", { p_token: token, p_key: key, p_value: value === undefined ? null : value });
/** An organiser's login gives them a linked profile account (made the first time) */
export const memberViaOrg = (orgToken: string) => call<{ token: string; member: Member }>("member_via_org", { p_token: orgToken });

/** The profile picture shown in the bottom bar, kept on this device while logged in */
export const AVATAR_KEY = "bx.avatar";
export function rememberAvatar(url: string | null | undefined) {
  try {
    if (url) localStorage.setItem(AVATAR_KEY, url);
    else localStorage.removeItem(AVATAR_KEY);
    window.dispatchEvent(new Event("bx:avatar"));
  } catch {}
}
