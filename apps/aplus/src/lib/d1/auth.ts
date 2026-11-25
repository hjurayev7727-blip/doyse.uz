// supabase.auth API ning A+ ishlatadigan qismi — D1 ustida (Supabase Auth o'rnida, Telegram ID bilan kirish).
// Kirish yo'li o'zgarmaydi (src/lib/auth-telegram.ts): admin.createUser/getUserById/generateLink → auth.verifyOtp → cookie.
// Google: o'z OAuth mijozi — src/lib/d1/google.ts, marshrutlar /auth/google va /auth/callback (egasi 25.11: Google qoladi).
import { NOW } from "./sql";
import { SESSION_COOKIE, SESSION_TTL_SEC, signSession, verifySession, type Claims } from "./session";
import type { Row, Sql } from "./types";

type Err = { message: string; status?: number; code?: string } | null;
const fail = (message: string, code = "d1_auth") => ({ data: null, error: { message, code } as Err });
const sha256 = async (s: string) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))).toString("hex");
const OTP_TTL_MS = 5 * 60_000;

/** Cookie ombori (next/headers cookies() ning kerakli qismi) */
export type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, opts: Record<string, unknown>): void;
};

/** Admin klient: auth.admin.* (maxfiy kalit o'rnida — faqat serverda) */
export function adminAuth(sql: Sql) {
  return {
    getClaims: async () => ({ data: null, error: null }),
    admin: {
      async getUserById(id: string) {
        const r = (await sql.all(`SELECT id, email, app_meta, created_at FROM auth_users WHERE id = ?`, [id]))[0];
        if (!r) return { data: { user: null }, error: { message: "User not found", status: 404 } as Err };
        return { data: { user: { id: r.id, email: r.email, app_metadata: JSON.parse(String(r.app_meta)), created_at: r.created_at } }, error: null };
      },
      /** handle_new_user triggeri bilan bir xil: auth_users + profiles (full_name 80 belgi, telegram_id faqat app_metadata dan) */
      async createUser(o: { email: string; email_confirm?: boolean; app_metadata?: Row; user_metadata?: Row }) {
        const id = crypto.randomUUID();
        const meta = o.user_metadata ?? {}, app = o.app_metadata ?? {};
        const tg = app.telegram_id == null || app.telegram_id === "" ? null : Number(app.telegram_id);
        try {
          await sql.batch([
            { sql: `INSERT INTO auth_users (id, email, app_meta) VALUES (?, ?, ?)`, params: [id, o.email.toLowerCase(), JSON.stringify(app)] },
            { sql: `INSERT INTO profiles (id, full_name, avatar_url, telegram_id, telegram_username) VALUES (?, ?, ?, ?, ?)`,
              params: [id, [...String(meta.full_name ?? meta.name ?? "")].slice(0, 80).join(""), (meta.avatar_url ?? meta.picture ?? null) as string | null, tg, (app.telegram_username ?? null) as string | null] },
          ]);
        } catch (e) {
          if (/UNIQUE constraint failed: auth_users\.email/.test(String(e))) return fail("A user with this email address has already been registered", "email_exists");
          return fail(String((e as Error).message ?? e));
        }
        return { data: { user: { id, email: o.email.toLowerCase() } }, error: null };
      },
      /** Bir martalik kod: faqat xeshi saqlanadi, 5 daqiqa. hashed_token → verifyOtp({ token_hash }) */
      async generateLink(o: { type: string; email: string }) {
        if (o.type !== "magiclink") return fail(`generateLink: ${o.type} D1 da yo'q`);
        const u = (await sql.all(`SELECT id, email FROM auth_users WHERE email = ?`, [o.email.toLowerCase()]))[0];
        if (!u) return fail("User not found");
        const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex");
        await sql.run(`INSERT INTO auth_tokens (hash, user_id, expires_at) VALUES (?, ?, ?)`, [await sha256(token), u.id, new Date(Date.now() + OTP_TTL_MS).toISOString()]);
        return { data: { properties: { hashed_token: token }, user: { id: u.id, email: u.email } }, error: null };
      },
    },
  };
}

/** Foydalanuvchi klienti: getClaims (cookie), verifyOtp (kod → cookie), signOut */
export function userAuth(sql: Sql, jar: CookieJar, cookieOpts: Record<string, unknown>, claims: Claims | null) {
  const setCookie = (v: string, maxAge: number) => {
    try {
      jar.set(SESSION_COOKIE, v, { ...cookieOpts, httpOnly: true, path: "/", maxAge });
    } catch {
      // Server Component ichida cookie yozib bo'lmaydi (Supabase klientidagi kabi jim o'tkaziladi)
    }
  };
  return {
    getClaims: async () => ({ data: claims ? { claims: { sub: claims.sub, email: claims.email } } : null, error: null }),
    getUser: async () => ({ data: { user: claims ? { id: claims.sub, email: claims.email } : null }, error: null }),
    async verifyOtp(o: { type: string; token_hash: string }) {
      if (o.type !== "magiclink" || typeof o.token_hash !== "string") return fail("otp type");
      // Bir marta: faqat ishlatilmagan va muddati o'tmagan kod
      const r = (await sql.all(`UPDATE auth_tokens SET used_at = ${NOW} WHERE hash = ? AND used_at IS NULL AND expires_at > ${NOW} RETURNING user_id`, [await sha256(o.token_hash)]))[0];
      if (!r) return fail("Token has expired or is invalid", "otp_expired");
      const u = (await sql.all(`SELECT id, email FROM auth_users WHERE id = ?`, [r.user_id]))[0];
      setCookie(await signSession(String(r.user_id), (u?.email as string | null) ?? null), SESSION_TTL_SEC);
      return { data: { user: { id: r.user_id, email: u?.email ?? null }, session: {} }, error: null };
    },
    async signOut() { setCookie("", 0); return { error: null }; },
    // D1 da Google /auth/google marshruti orqali (src/lib/d1/google.ts)
    signInWithOAuth: async () => fail("D1: Google kirishi /auth/google orqali"),
    exchangeCodeForSession: async () => fail("D1: Google kodi /auth/callback da almashtiriladi"),
  };
}

export async function readSession(jar: CookieJar) {
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}
