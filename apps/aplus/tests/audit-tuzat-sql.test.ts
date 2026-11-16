// 16.11 audit (migratsiya 115): duel bepul limitdan tashqari, jokerlar atomar va savolga bog'langan, tanga kunlik chegarasi,
// tezlik chegarasi, jurnal tozalash.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

const U = "00000000-0000-0000-0000-0000000115a1";
let db: PGlite;
let q1: number;
let q2: number;
const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const attempt = async (mode: string, label: string | null = null) =>
  (await one<{ id: string }>(`insert into public.attempts (user_id, mode, label, question_ids) values ($1, $2, $3, $4) returning id`, [U, mode, label, [q1, q2]])).id;

beforeAll(async () => {
  db = await createTestDb({ seed: false });
  await db.exec(`insert into auth.users (id, email) values ('${U}', 'u115@x.uz')`);
  q1 = (await one<{ id: number }>(`insert into public.questions (type, stem, payload, answer, status) values ('single', 'S1', '{"options":["a","b","c","d"]}', '{"index":1}', 'published') returning id`)).id;
  q2 = (await one<{ id: number }>(`insert into public.questions (type, stem, payload, answer, status) values ('single', 'S2', '{"options":["a","b","c","d"]}', '{"index":0}', 'published') returning id`)).id;
}, 60_000);

describe("answer_prep: duel", () => {
  it("duel urinishi bepul limitga kirmaydi (limit null), oddiy mashq — kiradi", async () => {
    const prep = async (a: string) => (await one<{ r: { limit: number | null } }>(`select public.answer_prep($1, $2, $3, 20) r`, [U, a, q1])).r;
    expect((await prep(await attempt("practice", "duel"))).limit).toBeNull();
    expect((await prep(await attempt("practice"))).limit).toBe(20);
  });
});

describe("joker_take", () => {
  type J = { again: boolean; seq: number; gone: number[] | null; paid: boolean };
  const take = async (a: string, q: number, kind: string, gone: number[] | null) =>
    (await one<{ r: J }>(`select public.joker_take($1, $2, $3, $4) r`, [a, q, kind, gone])).r;

  it("birinchisi bepul; shu savolga qayta — saqlangan natija; keyingi savol — tartib 2, to'lanmagan", async () => {
    const a = await attempt("practice");
    expect(await take(a, q1, "50", [0, 2])).toEqual({ again: false, seq: 1, gone: [0, 2], paid: true });
    // ikkinchi chaqiruv boshqa variantlarni so'rasa ham — birinchisi qaytadi (javob ochilmaydi), qayta hisoblanmaydi
    expect(await take(a, q1, "50", [2, 3])).toEqual({ again: true, seq: 1, gone: [0, 2], paid: true });
    expect(await take(a, q2, "50", [1, 3])).toMatchObject({ again: false, seq: 2, paid: false });
    expect((await one<{ n: number }>(`select n from public.attempt_jokers where attempt_id = $1 and kind = '50'`, [a])).n).toBe(2);
    // «Modda» — alohida hisob
    expect(await take(a, q1, "mod", null)).toMatchObject({ seq: 1, paid: true });
  });

  it("to'lanmagan qayta chaqiruv paid=false qaytaradi (server «retry» deydi)", async () => {
    const a = await attempt("practice");
    await take(a, q1, "mod", null);
    await take(a, q2, "mod", null);
    expect(await take(a, q2, "mod", null)).toMatchObject({ again: true, paid: false });
  });

  it("talaba chaqira olmaydi", async () => {
    const a = await attempt("practice");
    await expect(asUser(db, U, () => db.query(`select public.joker_take($1, $2, '50', null)`, [a, q1]))).rejects.toThrow(/permission denied/);
  });
});

describe("coin_quota", () => {
  const quota = async (n: number, max = 200) => (await one<{ r: number }>(`select public.coin_quota($1, $2, $3) r`, [U, n, max])).r;
  it("kunlik chegaragacha beradi, ortig'ini kesadi; manfiy — qaytaradi", async () => {
    expect(await quota(40)).toBe(40);
    expect(await quota(40, 60)).toBe(20);
    expect(await quota(5, 60)).toBe(0);
    expect(await quota(-20, 60)).toBe(-20);
    expect(await quota(30, 60)).toBe(20);
    expect(await quota(-1000, 60)).toBe(-60);   // bor-yo'g'idan ortiq qaytarilmaydi
  });
});

describe("rate_take va cleanup_logs", () => {
  it("oynada p_max tagacha ruxsat, keyin — yo'q; boshqa kalit — alohida", async () => {
    const take = async (k: string) => (await one<{ r: boolean }>(`select public.rate_take($1, 2, 3600) r`, [k])).r;
    expect([await take("klog:1.1.1.1"), await take("klog:1.1.1.1"), await take("klog:1.1.1.1")]).toEqual([true, true, false]);
    expect(await take("klog:2.2.2.2")).toBe(true);
  });

  it("14 kundan eski client_logs va bot_logins, eski cap: kalitlari o'chadi; yangilari va boshqa belgilar qoladi", async () => {
    await db.exec(`
      insert into public.client_logs (created_at, kind) values (now() - interval '15 days', 'old'), (now(), 'new');
      insert into public.bot_logins (token_hash, created_at) values (repeat('a', 64), now() - interval '15 days'), (repeat('b', 64), now());
      insert into public.bot_notices (key, created_at) values ('cap:1:2026-11-01:1', now() - interval '5 days'), ('kanal:sovga:x', now() - interval '30 days');
    `);
    const r = (await one<{ r: Record<string, number> }>(`select public.cleanup_logs() r`)).r;
    expect(r).toMatchObject({ client_logs: 1, bot_logins: 1, cap: 1 });
    expect((await one<{ n: number }>(`select count(*)::int n from public.client_logs`)).n).toBe(1);
    expect((await one<{ n: number }>(`select count(*)::int n from public.bot_notices where key = 'kanal:sovga:x'`)).n).toBe(1);
  });
});
