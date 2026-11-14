// 3 kunlik sinov: bir marta, Premium'i borlarga emas; eslatmalar ro'yxati.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000f${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `t${n}@x.uz`]);
  return id;
};
const trial = async (uid: string) => (await db.query<{ r: { ok: boolean; reason?: string } }>(`select public.start_trial($1) as r`, [uid])).rows[0].r;

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("start_trial", () => {
  it("bir marta beriladi, Premium'i borga berilmaydi", async () => {
    const u = await newUser();
    expect((await trial(u)).ok).toBe(true);
    expect(await trial(u)).toMatchObject({ ok: false, reason: "used" });
    const { rows } = await db.query<{ c: number }>(`select count(*)::int c from public.subscriptions where user_id = $1 and source = 'trial' and ends_at > now() + interval '71 hours'`, [u]);
    expect(rows[0].c).toBe(1);

    const paid = await newUser();
    await db.query(`insert into public.subscriptions (user_id, ends_at) values ($1, now() + interval '10 days')`, [paid]);
    expect(await trial(paid)).toMatchObject({ ok: false, reason: "premium" });
  });

  it("eslatmalar: 1 kun qolganda va tugaganda", async () => {
    const u = await newUser();
    await db.query(`update public.profiles set telegram_id = 777001, bot_enabled = true where id = $1`, [u]);
    await trial(u);
    const kinds = async () => (await db.query<{ kind: string }>(`select kind from public.trial_notices() where user_id = $1`, [u])).rows.map((r) => r.kind);
    expect(await kinds()).toEqual([]);
    await db.query(`update public.subscriptions set ends_at = now() + interval '5 hours' where user_id = $1 and source = 'trial'`, [u]);
    expect(await kinds()).toEqual(["1d"]);
    await db.query(`update public.profiles set trial_notice = '1d' where id = $1`, [u]);
    expect(await kinds()).toEqual([]);
    await db.query(`update public.subscriptions set ends_at = now() - interval '1 hour' where user_id = $1 and source = 'trial'`, [u]);
    expect(await kinds()).toEqual(["end"]);
  });

  it("sinovdan keyingi taklif: faqat trial_offer_until ichida va tarif yoqilganda", async () => {
    const u = await newUser();
    const avail = async (code: string) => (await db.query<{ ok: boolean }>(`select public.plan_available($1, $2) as ok`, [code, u])).rows[0].ok;
    expect(await avail("sinov1")).toBe(false); // o'chiq
    await db.query(`update public.plans set is_active = true where code in ('sinov1', 'sinov3')`);
    expect(await avail("sinov1")).toBe(false); // taklif berilmagan
    await db.query(`update public.profiles set trial_offer_until = now() + interval '24 hours' where id = $1`, [u]);
    expect(await avail("sinov1")).toBe(true);
    expect(await avail("sinov3")).toBe(true);
    await db.query(`update public.profiles set trial_offer_until = now() - interval '1 minute' where id = $1`, [u]);
    expect(await avail("sinov1")).toBe(false);
    const other = await newUser();
    expect((await db.query<{ ok: boolean }>(`select public.plan_available('sinov1', $1) as ok`, [other])).rows[0].ok).toBe(false);
    await db.query(`update public.plans set is_active = false where code in ('sinov1', 'sinov3')`);
  });

  it("taklif matni: eski narx chizilgan, muddat Toshkent vaqtida", async () => {
    const { trialOfferText } = await import("@/lib/marketing-text");
    const t = trialOfferText([{ title: "1 oy · sinovdan keyingi taklif", price_uzs: 29000, list_price_uzs: 49000 }], new Date("2026-10-05T03:00:00Z"));
    expect(t).toContain("<s>49 000 so‘m</s> <b>29 000 so‘m</b>");
    expect(t).toContain("08:00");
  });
});
