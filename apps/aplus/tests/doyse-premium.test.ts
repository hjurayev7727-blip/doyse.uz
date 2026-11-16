// DOYSE → A+ Premium ko'prigi (migratsiya 116, lib/doyse-premium.ts): imzo, tana tekshiruvi, doyse_premium_set — upsert, kattasi,
// qisqartirish, profil yo'q → kutish → Telegram bog'langanda qo'llanadi, sinov, aplus_own_premium (aylana yo'q).
import { createHmac } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { doyseSigOk, parsePremiumSync } from "@/lib/doyse-premium";
import { asUser, createTestDb } from "./helpers/db";

const SEC = "lokal-sinov-kaliti-0123456789abcdef0123";
const sign = (ts: string, raw: string, k = SEC) => createHmac("sha256", k).update(`${ts}.${raw}`).digest("hex");

describe("doyseSigOk", () => {
  const raw = JSON.stringify({ a: "premium.sync", tg: 5, until: 1 }), now = 1_800_000_000_000, ts = String(now);
  it("to'g'ri imzo o'tadi (katta harf ham)", async () => {
    expect(await doyseSigOk(raw, ts, sign(ts, raw), SEC, now)).toBe(true);
    expect(await doyseSigOk(raw, ts, sign(ts, raw).toUpperCase(), SEC, now)).toBe(true);
  });
  it("boshqa sir, o'zgargan tana, eskirgan vaqt, qisqa sir, bo'sh sarlavha — rad", async () => {
    expect(await doyseSigOk(raw, ts, sign(ts, raw, "x".repeat(40)), SEC, now)).toBe(false);
    expect(await doyseSigOk(raw.replace("5", "6"), ts, sign(ts, raw), SEC, now)).toBe(false);
    expect(await doyseSigOk(raw, ts, sign(ts, raw), SEC, now + 301_000)).toBe(false);
    expect(await doyseSigOk(raw, ts, sign(ts, raw, "qisqa"), "qisqa", now)).toBe(false);
    expect(await doyseSigOk(raw, null, sign(ts, raw), SEC, now)).toBe(false);
    expect(await doyseSigOk(raw, ts, null, SEC, now)).toBe(false);
  });
});

describe("parsePremiumSync", () => {
  it("to'g'ri tana", () => {
    expect(parsePremiumSync({ tg: 7, until: 1_800_000_000_000, kind: "vip", ref: "V1", cut: 1 })).toEqual({ tg: 7, until: 1_800_000_000_000, kind: "vip", ref: "V1", cut: true });
    expect(parsePremiumSync({ tg: 7, until: 5 })).toMatchObject({ kind: "premium", ref: null, cut: false });
  });
  it("yaroqsiz — null", () => {
    expect(parsePremiumSync({ tg: -1, until: 5 })).toBeNull();
    expect(parsePremiumSync({ tg: 7, until: "x" })).toBeNull();
    expect(parsePremiumSync({ tg: 7, until: 5, kind: "gold" })).toBeNull();
  });
});

describe("doyse_premium_set (SQL)", () => {
  let db: PGlite;
  const U = "00000000-0000-0000-0000-0000000116a1", U2 = "00000000-0000-0000-0000-0000000116a2";
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString();
  const set = async (tg: number, until: string, plan = "premium", cut = false) =>
    (await db.query<{ r: Record<string, unknown> }>(`select public.doyse_premium_set($1, $2, $3, 'ref', $4) r`, [tg, until, plan, cut])).rows[0].r;
  const prem = async (u: string) => (await db.query<{ p: boolean }>(`select public.user_is_premium($1) p`, [u])).rows[0].p;
  const own = async (u: string) => (await db.query<{ p: boolean }>(`select public.aplus_own_premium($1) p`, [u])).rows[0].p;
  const ends = async (u: string) => (await db.query<{ e: string; plan: string }>(`select ends_at::text e, plan from public.subscriptions where user_id = $1 and source = 'doyse'`, [u])).rows;

  beforeAll(async () => {
    db = await createTestDb({ seed: false });
    await db.exec(`insert into auth.users (id, email) values ('${U}', 'a116@x.uz'), ('${U2}', 'b116@x.uz')`);
    await db.exec(`update public.profiles set telegram_id = 11601 where id = '${U}'`);
  }, 60_000);

  it("profil bor: yoziladi, user_is_premium taniydi, A+ ning o'z Premium'i emas", async () => {
    await set(11601, day(30));
    expect(await prem(U)).toBe(true);
    expect(await own(U)).toBe(false);
    expect(await ends(U)).toHaveLength(1);
  });

  it("kattasi qoladi (kechikkan qisqa so'rov qisqartirmaydi), uzaytirish — bitta qator", async () => {
    const e30 = (await ends(U))[0].e;
    await set(11601, day(10));
    expect((await ends(U))[0].e).toBe(e30);
    await set(11601, day(60), "vip");
    expect(await ends(U)).toHaveLength(1);
    expect((await ends(U))[0].plan).toBe("vip");
    expect(new Date((await ends(U))[0].e).getTime()).toBeGreaterThan(Date.now() + 59 * 864e5);
  });

  it("qisqartirish (cut): aniq qiymat; o'tgan sana — Premium yopiladi", async () => {
    await set(11601, day(5), "premium", true);
    expect(new Date((await ends(U))[0].e).getTime()).toBeLessThan(Date.now() + 6 * 864e5);
    await set(11601, day(-1), "premium", true);
    expect(await prem(U)).toBe(false);
  });

  it("profil yo'q → kutish; Telegram bog'langanda qo'llanadi, kutish tozalanadi", async () => {
    expect(await set(11602, day(20), "trial")).toMatchObject({ pending: true });
    await set(11602, day(10));   // kichigi — kutishdagini qisqartirmaydi
    expect(await prem(U2)).toBe(false);
    await db.exec(`update public.profiles set telegram_id = 11602 where id = '${U2}'`);
    expect(await prem(U2)).toBe(true);
    expect((await ends(U2))[0].plan).toBe("trial");
    expect((await db.query(`select 1 from public.doyse_premium_pending where telegram_id = 11602`)).rows).toHaveLength(0);
    // DOYSE sinovi — A+ diagnostika sinovi qayta berilmaydi
    expect((await db.query<{ t: string | null }>(`select trial_used_at t from public.profiles where id = $1`, [U2])).rows[0].t).not.toBeNull();
  });

  it("kutishdagi qaytarish (cut) qisqartiradi; tugagan — bog'langanda qo'llanmaydi", async () => {
    await set(11603, day(30));
    await set(11603, day(-1), "premium", true);
    const U3 = "00000000-0000-0000-0000-0000000116a3";
    await db.exec(`insert into auth.users (id, email) values ('${U3}', 'c116@x.uz')`);
    await db.exec(`update public.profiles set telegram_id = 11603 where id = '${U3}'`);
    expect(await prem(U3)).toBe(false);
    expect(await ends(U3)).toHaveLength(0);
  });

  it("talaba chaqira olmaydi, kutish jadvalini o'qiy olmaydi", async () => {
    await expect(asUser(db, U, () => db.query(`select public.doyse_premium_set(1, now(), 'premium')`))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, U, () => db.query(`select * from public.doyse_premium_pending`))).rejects.toThrow(/permission denied/);
  });
});
