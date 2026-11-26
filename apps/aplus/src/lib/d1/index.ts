// D1 klientlari: admin (RLS siz, maxfiy kalit o'rnida) va foydalanuvchi (RLS + Telegram ID sessiyasi).
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { adminAuth, readSession, userAuth, type CookieJar } from "./auth";
import { createD1Client } from "./client";
import { RPCS } from "./rpc";
import { SCHEMA } from "./schema.gen";
import { d1Sql, type D1Like } from "./sql";
import { d1Storage } from "./storage";

export { dbMode } from "./mode";

function binding() {
  const env = getCloudflareContext().env as unknown as { APLUS_DB?: D1Like; APLUS_FILES?: unknown; MAINT?: string };
  if (!env.APLUS_DB) throw new Error("DB=d1, lekin APLUS_DB binding yo'q (wrangler.jsonc)");
  return env;
}

/** createSupabaseAdmin() o'rnida (wrangler.jsonc → d1_databases binding "APLUS_DB") */
export function d1Client() {
  const env = binding();
  const sql = d1Sql(env.APLUS_DB!, env.MAINT === "1");
  return createD1Client(sql, RPCS, SCHEMA, { uid: null }, { auth: adminAuth(sql), storage: d1Storage(env.APLUS_FILES) });
}

/** createSupabase() o'rnida: cookie dagi imzolangan sessiya → uid, so'rovlar RLS siyosatlari bilan */
export async function d1UserClient(jar: CookieJar, cookieOpts: Record<string, unknown>) {
  const env = binding();
  const sql = d1Sql(env.APLUS_DB!, env.MAINT === "1");
  const claims = await readSession(jar);
  return createD1Client(sql, RPCS, SCHEMA, { uid: claims?.sub ?? null }, { rls: true, auth: userAuth(sql, jar, cookieOpts, claims), storage: d1Storage(env.APLUS_FILES) });
}

/** Xom SQL (auth marshrutlari uchun: Google kirishi) */
export const d1RawSql = () => {
  const env = binding();
  return d1Sql(env.APLUS_DB!, env.MAINT === "1");
};
