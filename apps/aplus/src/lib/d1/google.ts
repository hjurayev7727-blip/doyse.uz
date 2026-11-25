// DB=d1: Google bilan kirish (Supabase Auth signInWithOAuth/exchangeCodeForSession o'rnida).
// OAuth 2.0 kod oqimi + PKCE (S256) + state. Kalitlar: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET.
// id_token to'g'ridan Google token endpointidan (TLS, client_secret bilan) olinadi — OIDC 3.1.3.7 bo'yicha
// imzo tekshiruvi shart emas; aud/iss/exp/email_verified tekshiriladi.
import { adminAuth } from "./auth";
import { SESSION_TTL_SEC, signSession } from "./session";
import type { Sql } from "./types";

export const GOOGLE_COOKIE = "ap_g";
export const GOOGLE_COOKIE_TTL_SEC = 600;
const b64u = (b: Uint8Array | ArrayBuffer) => Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString("base64url");
const rand = () => b64u(crypto.getRandomValues(new Uint8Array(32)));

function creds() {
  const id = process.env.GOOGLE_CLIENT_ID ?? "", secret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  if (!id || !secret) throw new Error("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET sozlanmagan — DB=d1 Google kirishi ishlamaydi");
  return { id, secret };
}
export const googleRedirectUri = (origin: string) => `${origin}/auth/callback`;

/** Google ga yo'naltirish: manzil + cookie qiymati (state.verifier.next) */
export async function googleStart(origin: string, next: string) {
  const state = rand(), verifier = rand();
  const challenge = b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: creds().id, redirect_uri: googleRedirectUri(origin), response_type: "code", scope: "openid email profile",
    state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return { url: u.toString(), cookie: `${state}.${verifier}.${b64u(new TextEncoder().encode(next))}` };
}

/** Cookie dagi state so'rovdagisiga teng bo'lsa {verifier, next}, aks holda null */
export function googleCheckState(cookie: string | undefined, state: string | null) {
  const [s, verifier, n] = (cookie ?? "").split(".");
  if (!s || !verifier || !state || s !== state) return null;
  return { verifier, next: Buffer.from(n ?? "", "base64url").toString("utf8") };
}

export type GoogleProfile = { email: string; name: string; picture: string | null };

/** id_token maydonlari (sof funksiya — test qilinadi) */
export function googleProfile(idToken: string, clientId: string, now = Date.now()): GoogleProfile | null {
  try {
    const p = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
    if (p.aud !== clientId) return null;
    if (p.iss !== "https://accounts.google.com" && p.iss !== "accounts.google.com") return null;
    if (typeof p.exp !== "number" || p.exp * 1000 < now) return null;
    if (p.email_verified !== true || typeof p.email !== "string" || !p.email) return null;
    return { email: p.email.toLowerCase(), name: String(p.name ?? ""), picture: typeof p.picture === "string" ? p.picture : null };
  } catch {
    return null;
  }
}

/** Kodni id_token ga almashtirish (fetch — testda almashtiriladi) */
export async function googleExchange(code: string, verifier: string, origin: string, f: typeof fetch = fetch): Promise<GoogleProfile | null> {
  const { id, secret } = creds();
  const r = await f("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, code_verifier: verifier, client_id: id, client_secret: secret, redirect_uri: googleRedirectUri(origin), grant_type: "authorization_code" }),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { id_token?: string };
  return j.id_token ? googleProfile(j.id_token, id) : null;
}

/** Email bo'yicha foydalanuvchi (Supabase'dagidek: yo'q bo'lsa yaratiladi) → sessiya cookie qiymati */
export async function googleSession(sql: Sql, p: GoogleProfile): Promise<{ value: string; maxAge: number; userId: string; created: boolean } | null> {
  let row = (await sql.all(`SELECT id FROM auth_users WHERE email = ?`, [p.email]))[0];
  let created = false;
  if (!row) {
    const r = await adminAuth(sql).admin.createUser({ email: p.email, email_confirm: true, app_metadata: { provider: "google" }, user_metadata: { full_name: p.name, avatar_url: p.picture } });
    if (r.error || !r.data) return null;
    row = { id: r.data.user.id };
    created = true;
  }
  const userId = String(row.id);
  return { value: await signSession(userId, p.email), maxAge: SESSION_TTL_SEC, userId, created };
}
