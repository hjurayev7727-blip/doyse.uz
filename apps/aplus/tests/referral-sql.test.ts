// Manba havolalari va referal: birinchi tegish, mukofotlar (sinov / birinchi to'lov / hamkor 20%), ruxsatlar.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
let adminId: string;

async function user(tg: number | null, role = "student") {
  const id = `00000000-0000-0000-0000-0000000031${String(++n).padStart(2, "0")}`;
  await db.query(`insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values ($1, $2, $3, $4)`, [
    id, `r${n}@x.uz`, JSON.stringify({ full_name: `Ali${n} Valiyev` }), tg ? JSON.stringify({ telegram_id: String(tg) }) : null,
  ]);
  await db.query(`update public.profiles set role = $2, telegram_id = $3, bot_enabled = true where id = $1`, [id, role, tg]);
  return id;
}
const start = async (tg: number, source: string, ref: string | null = null) =>
  (await db.query<{ r: { new: boolean; referrer_name: string | null } }>(`select public.bot_record_start($1, $2, $3) r`, [tg, source, ref])).rows[0].r;
const code = async (id: string) => (await db.query<{ c: string }>(`select public.ensure_ref_code($1) c`, [id])).rows[0].c;
const premiumDays = async (id: string) =>
  Number((await db.query<{ d: string }>(
    `select coalesce(round(extract(epoch from (max(ends_at) - now())) / 86400), 0) d from public.subscriptions where user_id = $1`, [id],
  )).rows[0].d);
const rewards = async (referrer: string) =>
  (await db.query<{ kind: string; days: number; amount_uzs: number; status: string }>(
    `select kind, days, amount_uzs, status from public.referral_rewards where referrer = $1 order by id`, [referrer],
  )).rows;
let qids: number[] = [];
async function finishMock(uid: string, answers = 10) {
  const { rows } = await db.query<{ id: string }>(`insert into public.attempts (user_id, mode, question_ids) values ($1, 'mock', '{}') returning id`, [uid]);
  for (const q of qids.slice(0, answers)) {
    await db.query(`insert into public.attempt_answers (attempt_id, question_id, response) values ($1, $2, '{}')`, [rows[0].id, q]);
  }
  await db.query(`update public.attempts set finished_at = now() where id = $1`, [rows[0].id]);
}
async function pay(uid: string, amount = 99000) {
  const { rows } = await db.query<{ id: number }>(
    `insert into public.payments (user_id, provider, amount_uzs, months, status) values ($1, 'manual', $2, 1, 'pending') returning id`, [uid, amount],
  );
  await db.query(`select public.approve_payment($1, $2)`, [adminId, rows[0].id]);
  return rows[0].id;
}
/** Botga kirib, keyin ro'yxatdan o'tgan (profil keyin yaratilgan) yangi foydalanuvchi */
async function invited(tg: number, refCode: string) {
  const r = await start(tg, "ref", refCode);
  return { r, id: await user(tg) };
}

beforeAll(async () => {
  db = await createTestDb();
  adminId = await user(9000, "admin");
  const { rows } = await db.query<{ id: number }>(
    `insert into public.questions (type, stem, answer, status) select 'single', 'S' || g, '{"index":0}', 'published' from generate_series(1, 10) g returning id`,
  );
  qids = rows.map((r) => Number(r.id));
});

describe("bot_record_start", () => {
  it("birinchi tegish saqlanadi, keyingi manba ustidan yozmaydi; noto'g'ri manba — organic", async () => {
    expect((await start(5001, "src_reels")).new).toBe(true);
    await start(5001, "k2");
    await start(5002, "Yomon manba!");
    const { rows } = await db.query<{ telegram_id: string; source: string }>(`select telegram_id, source from public.bot_starts where telegram_id in (5001, 5002) order by 1`);
    expect(rows.map((r) => r.source)).toEqual(["src_reels", "organic"]);
  });

  it("referal: faqat yangi foydalanuvchi, o'zini taklif qila olmaydi; oddiy /start'dan keyin ham qo'shiladi", async () => {
    const a = await user(5100);
    const c = await code(a);
    expect(c).toMatch(/^[a-z0-9]{7}$/);
    expect(await code(a)).toBe(c); // qayta chaqirish — o'sha kod

    await start(5101, "organic");
    expect((await start(5101, "ref", c)).referrer_name).toMatch(/^Ali\d+$/); // ism — faqat birinchi so'z
    expect((await start(5100, "ref", c)).referrer_name).toBeNull(); // o'zi
    await user(5102);
    expect((await start(5102, "ref", c)).referrer_name).toBeNull(); // eski foydalanuvchi
    expect((await start(5103, "ref", "yoqkod1")).referrer_name).toBeNull(); // noma'lum kod
  });
});

describe("mukofotlar", () => {
  it("oddiy foydalanuvchi: do'st sinov ishlasa +3 (bir marta), birinchi to'lovda ikkalasiga +7", async () => {
    const a = await user(5200);
    const { id: b } = await invited(5201, await code(a));
    await finishMock(b, 3); // 10 tadan kam javob — mukofot yo'q (tashlab ketilgan sinov)
    expect(await premiumDays(a)).toBe(0);
    await finishMock(b);
    await finishMock(b);
    expect(await premiumDays(a)).toBe(3);
    await pay(b);
    await pay(b); // ikkinchi to'lov — referal mukofoti yo'q
    expect(await premiumDays(a)).toBe(10);
    const bonus = await db.query<{ d: string }>(
      `select round(extract(epoch from (ends_at - starts_at)) / 86400) d from public.subscriptions where user_id = $1 and source = 'referral'`, [b],
    );
    expect(bonus.rows.map((r) => Number(r.d))).toEqual([7]); // do'stiga ham +7, faqat bir marta
    expect((await rewards(a)).map((r) => [r.kind, r.days])).toEqual([["mock", 3], ["paid", 7]]);
  });

  it("hamkor: 20% — Premium kunlari (49 000/30 kun narxida) yoki pul; qaytarilgan to'lov komissiyasi bekor", async () => {
    const t = await user(5300, "teacher"); // o'qituvchi — avtomatik hamkor
    const c = await code(t);
    const { id: s1 } = await invited(5301, c);
    await pay(s1, 99000);
    expect((await rewards(t)).at(-1)).toMatchObject({ kind: "commission", amount_uzs: 19800, days: 12, status: "credited" });
    expect(await premiumDays(t)).toBe(12);

    expect((await db.query<{ ok: boolean }>(`select public.bot_set_payout(5300, 'cash') ok`)).rows[0].ok).toBe(true);
    const { id: s2 } = await invited(5302, c);
    const p2 = await pay(s2, 99000);
    expect((await rewards(t)).at(-1)).toMatchObject({ kind: "commission", amount_uzs: 19800, days: 0, status: "accrued" });
    await db.query(`update public.payments set status = 'refunded' where id = $1`, [p2]);
    expect((await rewards(t)).at(-1)?.status).toBe("void");

    const { id: s3 } = await invited(5303, c);
    await pay(s3, 500000);
    const info = (await db.query<{ i: Record<string, unknown> }>(`select public.bot_referral_info(5300) i`)).rows[0].i;
    expect(info).toMatchObject({ linked: true, partner: true, payout: "cash", invited: 3, paid: 2, accrued: 100000 });
    expect(Number((await db.query<{ t: string }>(`select public.admin_payout_partner($1, $2) t`, [adminId, t])).rows[0].t)).toBe(100000);
    expect((await rewards(t)).at(-1)?.status).toBe("paid_out");
  });

  it("oddiy foydalanuvchi pul rejimini tanlay olmaydi; admin hamkor qila oladi", async () => {
    const a = await user(5400);
    expect((await db.query<{ ok: boolean | null }>(`select public.bot_set_payout(5400, 'cash') ok`)).rows[0].ok).toBeNull();
    expect((await db.query<{ ok: boolean }>(`select public.admin_set_partner($1, $2, true) ok`, [a, a])).rows[0].ok).toBe(false); // admin emas
    expect((await db.query<{ ok: boolean }>(`select public.admin_set_partner($1, $2, true) ok`, [adminId, a])).rows[0].ok).toBe(true);
    expect((await db.query<{ ok: boolean }>(`select public.bot_set_payout(5400, 'cash') ok`)).rows[0].ok).toBe(true);
  });

  it("elchi bo'lish hamma uchun ochiq: bot orqali o'zi hamkor bo'ladi; profili yo'q — null", async () => {
    await user(5450);
    expect((await db.query<{ ok: boolean }>(`select public.bot_become_partner(5450) ok`)).rows[0].ok).toBe(true);
    expect((await db.query<{ ok: boolean }>(`select public.bot_set_payout(5450, 'cash') ok`)).rows[0].ok).toBe(true);
    expect((await db.query<{ ok: boolean | null }>(`select public.bot_become_partner(5459) ok`)).rows[0].ok).toBeNull();
  });

  it("xabarlar navbati va manba statistikasi", async () => {
    const notices = (await db.query<{ kind: string }>(`select kind from public.referral_notices()`)).rows.map((r) => r.kind);
    expect(notices).toContain("mock");
    expect(notices).toContain("paid");
    const stats = (await db.query<{ source: string; starts: string; paid_users: string }>(`select * from public.admin_source_stats($1)`, [adminId])).rows;
    expect(Number(stats.find((s) => s.source === "ref")?.paid_users)).toBeGreaterThanOrEqual(3);
    expect((await db.query(`select * from public.admin_source_stats($1)`, [await user(5500)])).rows).toEqual([]); // admin emas
    // 09.10 (migratsiya 080): davr filtri va voronka ustunlari
    const s7 = (await db.query<{ source: string; trial_users: string; active7: string }>(`select * from public.admin_source_stats($1, 7)`, [adminId])).rows;
    expect(s7.find((s) => s.source === "ref")).toBeTruthy();
    expect("trial_users" in s7[0] && "active7" in s7[0]).toBe(true);
    await db.query(`update public.bot_starts set created_at = created_at - interval '40 days'`);
    expect((await db.query(`select * from public.admin_source_stats($1, 30)`, [adminId])).rows).toEqual([]);
    expect((await db.query(`select * from public.admin_source_stats($1)`, [adminId])).rows.length).toBeGreaterThan(0);
    await db.query(`update public.bot_starts set created_at = created_at + interval '40 days'`);
    const wk = (await db.query<{ registered: string }>(`select * from public.admin_ref_week($1, 7)`, [adminId])).rows;
    expect(wk.length).toBeGreaterThan(0);
    expect(Number(wk[0].registered)).toBeGreaterThanOrEqual(Number(wk[wk.length - 1].registered));
    expect((await db.query(`select * from public.admin_ref_week($1, 7)`, [await user(5501)])).rows).toEqual([]); // admin emas
  });
});

describe("ruxsatlar", () => {
  it("mijoz jadval va funksiyalarga kira olmaydi", async () => {
    const a = await user(5600);
    await asUser(db, a, async () => {
      await expect(db.query(`select * from public.bot_starts`)).rejects.toThrow();
      await expect(db.query(`select * from public.referral_rewards`)).rejects.toThrow();
      await expect(db.query(`select public.bot_record_start(1, 'x', null)`)).rejects.toThrow();
      await expect(db.query(`select public.add_premium_days($1, 30, 'x')`, [a])).rejects.toThrow();
      await expect(db.query(`select public.bot_become_partner(5600)`)).rejects.toThrow();
      await expect(db.query(`update public.profiles set partner = true where id = $1`, [a])).rejects.toThrow();
    });
  });
});
