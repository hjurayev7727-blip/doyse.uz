// "Sertifikatgacha": obuna oy soni emas, tarif sanasigacha; sana o'tgach tarif sotilmaydi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let adminId: string;
let n = 0;

async function user(role = "student") {
  const id = `00000000-0000-0000-0000-0000000032${String(++n).padStart(2, "0")}`;
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{}')`, [id, `p${n}@x.uz`]);
  await db.query(`update public.profiles set role = $2 where id = $1`, [id, role]);
  return id;
}
const pay = async (uid: string, plan: string) =>
  (await db.query<{ r: { ok: boolean; id?: number; reason?: string } }>(
    `select public.create_manual_payment($1::uuid, $2::text, $3::text, md5($3::text)) r`, [uid, plan, `r/${plan}/${uid}`],
  )).rows[0].r;
const endsAt = async (uid: string) =>
  (await db.query<{ e: Date }>(`select max(ends_at) e from public.subscriptions where user_id = $1`, [uid])).rows[0].e;

beforeAll(async () => {
  db = await createTestDb();
  adminId = await user("admin");
  await db.exec(`
    insert into public.plans (code, title, months, price_uzs, sort, ends_on) values
      ('imt', 'Imtihongacha', 3, 99000, 0, date_trunc('second', now()) + interval '60 days'),
      ('eski', 'O''tgan', 3, 99000, 0, now() - interval '1 day');
  `);
});

describe("sanagacha tarif", () => {
  it("migratsiyadagi 'Sertifikatgacha' — 99 000, sanasi bor", async () => {
    const { rows } = await db.query<{ price_uzs: number; ends_on: Date | null }>(`select price_uzs, ends_on from public.plans where code = 'sertifikat'`);
    expect(rows[0].price_uzs).toBe(99000);
    expect(rows[0].ends_on).not.toBeNull();
  });

  it("tasdiqlangach obuna tarif sanasigacha (oy soni emas)", async () => {
    const u = await user();
    const r = await pay(u, "imt");
    expect(r.ok).toBe(true);
    await db.query(`select public.approve_payment($1, $2)`, [adminId, r.id]);
    const { rows } = await db.query<{ e: Date }>(`select ends_on e from public.plans where code = 'imt'`);
    expect((await endsAt(u)).getTime()).toBe(rows[0].e.getTime());
  });

  it("oddiy tarif o'zgarmaydi; promo/referal kunlari sanaga bog'lanmaydi", async () => {
    const u = await user();
    const r = await pay(u, "oy1");
    await db.query(`select public.approve_payment($1, $2)`, [adminId, r.id]);
    const days = (Date.parse(String(await endsAt(u))) - Date.now()) / 86400_000;
    expect(days).toBeGreaterThan(27);
    expect(days).toBeLessThan(32);
  });

  it("sanasi o'tgan tarif ko'rinmaydi va sotilmaydi", async () => {
    const u = await user();
    expect((await db.query<{ ok: boolean }>(`select public.plan_available('eski', $1) ok`, [u])).rows[0].ok).toBe(false);
    expect(await pay(u, "eski")).toMatchObject({ ok: false, reason: "plan" });
  });
});
