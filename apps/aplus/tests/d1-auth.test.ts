// DB=d1: Supabase Auth o'rnida Telegram ID sessiyasi, RLS nusxasi va R2 storage.
// Kirish haqiqiy kod bilan (src/lib/auth-telegram.ts → signInTelegramUser), faqat klientlar D1 niki.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { adminAuth, userAuth, type CookieJar } from "../src/lib/d1/auth";
import { createD1Client } from "../src/lib/d1/client";
import { RPCS } from "../src/lib/d1/rpc";
import { SCHEMA } from "../src/lib/d1/schema.gen";
import { SESSION_COOKIE, signSession, verifySession } from "../src/lib/d1/session";
import { d1Storage, signFileUrl, verifyFileUrl, type R2Like } from "../src/lib/d1/storage";
import type { Row, Sql } from "../src/lib/d1/types";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

let lite: DatabaseSync;
let sql: Sql;
const A = "00000000-0000-0000-0000-0000000aa001"; // talaba
const B = "00000000-0000-0000-0000-0000000aa002"; // boshqa talaba
const T = "00000000-0000-0000-0000-0000000aa003"; // ustoz (A uning guruhida)

const jar = () => {
  const m = new Map<string, string>();
  return { m, get: (n: string) => (m.has(n) ? { value: m.get(n)! } : undefined), set: (n: string, v: string, o: Record<string, unknown>) => (o.maxAge === 0 ? m.delete(n) : m.set(n, v)) } as CookieJar & { m: Map<string, string> };
};
const admin = () => createD1Client(sql, RPCS, SCHEMA, { uid: null }, { auth: adminAuth(sql) });
async function user(j: ReturnType<typeof jar>) {
  const claims = await verifySession(j.get(SESSION_COOKIE)?.value);
  return createD1Client(sql, RPCS, SCHEMA, { uid: claims?.sub ?? null }, { rls: true, auth: userAuth(sql, j, {}, claims) });
}
const asUid = (uid: string | null) => createD1Client(sql, RPCS, SCHEMA, { uid }, { rls: true });

beforeAll(() => {
  vi.stubEnv("AUTH_SECRET", "s".repeat(40));
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://huquq.doyse.uz");
  lite = createD1TestDb();
  sql = sqliteSql(lite);
  lite.exec(`
    INSERT INTO auth_users (id, email, app_meta) VALUES ('${A}', 'tg7001@telegram.aplus-huquq.uz', '{"telegram_id":"7001"}'), ('${B}', 'b@x.uz', '{}'), ('${T}', 't@x.uz', '{}');
    INSERT INTO profiles (id, full_name, telegram_id, role) VALUES ('${A}', 'Ali Valiyev', 7001, 'student'), ('${B}', 'Bek', NULL, 'student'), ('${T}', 'Ustoz', NULL, 'teacher');
    INSERT INTO groups (id, teacher_id, name, quiz_days) VALUES (1, '${T}', 'Kurs', '[]');
    INSERT INTO group_members (group_id, user_id) VALUES (1, '${A}');
    INSERT INTO plans (code, title, months, price_uzs) VALUES ('oy1', '1 oy', 1, 49000);
    INSERT INTO payments (user_id, provider, amount_uzs, status, plan_code) VALUES ('${A}', 'manual', 49000, 'paid', 'oy1'), ('${B}', 'manual', 49000, 'pending', 'oy1');
  `);
});
afterAll(() => vi.unstubAllEnvs());

describe("D1 sessiya (Telegram ID)", () => {
  it("mavjud Telegram foydalanuvchisi: signInTelegramUser → cookie → getClaims → requireUser dagi profil so'rovi", async () => {
    const { signInTelegramUser } = await import("../src/lib/auth-telegram");
    const j = jar();
    const u0 = await user(j);
    const r = await signInTelegramUser(u0 as unknown as SupabaseClient, admin() as unknown as SupabaseClient, { id: 7001, first_name: "Ali", username: "ali_v" });
    expect(r).toMatchObject({ ok: true, userId: A, created: false });
    expect(j.m.get(SESSION_COOKIE)).toBeTruthy();
    const u = await user(j);
    expect((await u.auth.getClaims()).data?.claims.sub).toBe(A);
    const { data: prof } = await u.from("profiles").select("id, full_name, telegram_username, bot_enabled").eq("id", A).single();
    expect(prof).toEqual({ id: A, full_name: "Ali Valiyev", telegram_username: "ali_v", bot_enabled: true });
    await u.auth.signOut();
    expect(j.m.has(SESSION_COOKIE)).toBe(false);
  });

  it("YANGI Telegram foydalanuvchisi prod bayroqlari bilan (YAGONA_ID=1, DB=d1) ro'yxatdan o'tadi — D1 da people jadvali yo'q", async () => {
    vi.stubEnv("YAGONA_ID", "1");
    vi.stubEnv("DB", "d1");
    const { signInTelegramUser } = await import("../src/lib/auth-telegram");
    const j = jar();
    const r = await signInTelegramUser((await user(j)) as unknown as SupabaseClient, admin() as unknown as SupabaseClient, { id: 7003, first_name: "Yangi" });
    expect(r).toMatchObject({ ok: true, created: true });
    expect(lite.prepare(`SELECT telegram_id FROM profiles WHERE telegram_id = 7003`).get()).toMatchObject({ telegram_id: 7003 });
  });

  it("kod bir marta ishlaydi; soxta/eskirgan cookie rad etiladi", async () => {
    const g = await adminAuth(sql).admin.generateLink({ type: "magiclink", email: "b@x.uz" });
    const tok = (g.data as { properties: { hashed_token: string } }).properties.hashed_token;
    const j = jar();
    const ua = userAuth(sql, j, {}, null);
    expect((await ua.verifyOtp({ type: "magiclink", token_hash: tok })).error).toBeNull();
    expect((await ua.verifyOtp({ type: "magiclink", token_hash: tok })).error?.message).toMatch(/expired|invalid/);
    const v = j.m.get(SESSION_COOKIE)!;
    expect((await verifySession(v))?.sub).toBe(B);
    expect(await verifySession(v.slice(0, -2) + (v.endsWith("A") ? "BB" : "AA"))).toBeNull();
    const [body, sig] = v.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: T, email: null, exp: 9e9 })).toString("base64url");
    expect(await verifySession(`${forged}.${sig}`)).toBeNull();
    expect(await verifySession(await signSession(A, null, Date.now() - 31 * 86400_000))).toBeNull();
    expect(body).toBeTruthy();
  });

  it("createUser: handle_new_user kabi profil yaratadi, email takrori — «already registered»", async () => {
    const ad = adminAuth(sql).admin;
    const r = await ad.createUser({ email: "tg7002@telegram.aplus-huquq.uz", app_metadata: { telegram_id: "7002", telegram_username: "yangi" }, user_metadata: { full_name: "Yangi Foydalanuvchi" } });
    expect(r.error).toBeNull();
    const id = (r.data as { user: { id: string } }).user.id;
    expect(lite.prepare(`SELECT full_name, telegram_id, telegram_username FROM profiles WHERE id = ?`).get(id)).toMatchObject({ full_name: "Yangi Foydalanuvchi", telegram_id: 7002, telegram_username: "yangi" });
    expect((await ad.createUser({ email: "TG7002@telegram.aplus-huquq.uz" })).error?.message).toMatch(/already/);
  });
});

describe("D1 RLS (Postgres siyosatlari nusxasi)", () => {
  it("o'z to'lovlari; begonasi ko'rinmaydi; anon hech narsa", async () => {
    const pays = async (uid: string | null) => ((await asUid(uid).from("payments").select("user_id")).data as Row[]).map((r) => r.user_id);
    expect(await pays(A)).toEqual([A]);
    expect(await pays(B)).toEqual([B]);
    expect(await pays(null)).toEqual([]);
    // count ham siyosat bilan
    expect((await asUid(A).from("payments").select("*", { count: "exact", head: true })).count).toBe(1);
  });

  it("ustoz o'z o'quvchisining profilini ko'radi, begonani emas; embed ham filtrlanadi", async () => {
    const ids = async (uid: string) => ((await asUid(uid).from("profiles").select("id").order("id")).data as Row[]).map((r) => r.id);
    expect(await ids(T)).toEqual([A, T]);
    expect(await ids(B)).toEqual([B]);
    const { data } = await asUid(T).from("group_members").select("user_id, profiles(full_name), groups(name)");
    expect(data).toEqual([{ user_id: A, profiles: { full_name: "Ali Valiyev" }, groups: { name: "Kurs" } }]);
    const { data: own } = await asUid(A).from("group_members").select("groups(name, profiles!groups_teacher_id_fkey(full_name))");
    // A ustoz profilini ko'ra olmaydi (profiles siyosati) — Postgres'da ham null
    expect(own).toEqual([{ groups: { name: "Kurs", profiles: null } }]);
  });

  it("UPDATE: faqat o'z qatori; WITH CHECK buzilsa rad; boshqa jadvalga yozish yo'q", async () => {
    const r1 = await asUid(A).from("profiles").update({ full_name: "Ali V." }).eq("id", A).select("full_name");
    expect(r1.data).toEqual([{ full_name: "Ali V." }]);
    const r2 = await asUid(A).from("profiles").update({ full_name: "x" }).eq("id", B).select("id");
    expect(r2.data).toEqual([]);
    expect(lite.prepare(`SELECT full_name FROM profiles WHERE id = ?`).get(B)).toMatchObject({ full_name: "Bek" });
    const r3 = await asUid(T).from("groups").update({ teacher_id: B }).eq("id", 1);
    expect(r3.error?.code).toBe("42501");
    expect(lite.prepare(`SELECT teacher_id FROM groups WHERE id = 1`).get()).toMatchObject({ teacher_id: T });
    expect((await asUid(A).from("payments").update({ status: "paid" }).eq("user_id", A).select("id")).data).toEqual([]);
  });

  it("INSERT WITH CHECK: reports faqat o'z nomidan; siyosati yo'q jadval — rad", async () => {
    expect((await asUid(A).from("reports").insert({ user_id: B, question_id: null, message: "x" })).error?.code).toBe("42501");
    expect((await asUid(A).from("bot_logins").insert({ token_hash: "a".repeat(64) })).error?.code).toBe("42501");
    expect((await asUid(A).from("bot_logins").select("token_hash")).data).toEqual([]);
  });

  it("admin klient RLS siz", async () => {
    expect(((await admin().from("payments").select("id")).data as Row[]).length).toBe(2);
  });
});

describe("D1 storage (R2)", () => {
  const mem = new Map<string, { b: Uint8Array; t?: string }>();
  const r2: R2Like = {
    head: async (k) => (mem.has(k) ? {} : null),
    get: async (k) => { const o = mem.get(k); return o ? { arrayBuffer: async () => o.b.buffer.slice(o.b.byteOffset, o.b.byteOffset + o.b.byteLength) as ArrayBuffer, httpMetadata: { contentType: o.t }, size: o.b.length } : null; },
    put: async (k, b, o) => { mem.set(k, { b: typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b as ArrayBuffer), t: o?.httpMetadata?.contentType }); return {}; },
    delete: async (ks) => { for (const k of [ks].flat()) mem.delete(k); },
  };
  const st = d1Storage(r2);

  it("upload (qayta yozmaydi), download, remove, imzolangan havola", async () => {
    expect((await st.from("receipts").upload("u/1.jpg", Buffer.from("chek"), { contentType: "image/jpeg" })).error).toBeNull();
    expect(mem.has("receipts/u/1.jpg")).toBe(true);
    expect((await st.from("receipts").upload("u/1.jpg", Buffer.from("boshqa"), { upsert: false })).error?.statusCode).toBe("409");
    const d = await st.from("receipts").download("u/1.jpg");
    expect(await (d.data as Blob).text()).toBe("chek");
    const { data } = await st.from("receipts").createSignedUrl("u/1.jpg", 600);
    const u = new URL((data as { signedUrl: string }).signedUrl);
    expect(u.origin + u.pathname).toBe("https://huquq.doyse.uz/api/fayl");
    const [k, e, s] = ["k", "e", "s"].map((x) => u.searchParams.get(x)!);
    expect(await verifyFileUrl(k, e, s)).toBe(true);
    expect(await verifyFileUrl("receipts/u/2.jpg", e, s)).toBe(false);
    expect(await verifyFileUrl(k, String(Number(e) + 1), s)).toBe(false);
    const old = new URL(await signFileUrl(k, -10));
    expect(await verifyFileUrl(k, old.searchParams.get("e")!, old.searchParams.get("s")!)).toBe(false);
    await st.from("receipts").remove(["u/1.jpg"]);
    expect(mem.size).toBe(0);
  });
});
