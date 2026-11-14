// 09.10 (migratsiya 090): tugallanmagan to'lov eslatmalari (1 soat / 24 soat + QAYT10) va «chegirmaga 3 soat qoldi».
import type { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";
import { discountEndingText, isQuietHour, nudgeStartParam, paymentNudgeText, withPct } from "@/lib/payment-nudge-text";

let db: PGlite;
let n = 0;
const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
type Due = { user_id: string; step: string; kind: string; title: string | null; price_uzs: number | null; offer: boolean };
const due = async (u: string) => (await db.query<Due>(`select * from public.pay_nudge_due(200) where user_id = $1`, [u])).rows;
const claim = async (u: string, step: string) => (await one<{ r: { ok: boolean; offer?: boolean } }>(`select public.claim_pay_nudge($1, $2) as r`, [u, step])).r;
/** To'lov boshlanganiga `hours` soat bo'lgan foydalanuvchi (Telegram bog'langan, bot yoqilgan) */
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000e${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"full_name":"Ali Valiyev"}')`, [id, `pn${n}@x.uz`]);
  await db.query(`update public.profiles set telegram_id = $2, bot_enabled = true where id = $1`, [id, 900000 + n]);
  return id;
};
const checkout = async (u: string, hoursAgo: number, kind = "premium", ref = "oy1", via = "payme") => {
  await db.query(`select public.mark_checkout($1, $2, $3, $4)`, [u, kind, ref, via]);
  await db.query(`update public.profiles set checkout_at = now() - make_interval(mins => round($2::numeric * 60)::int) where id = $1`, [u, hoursAgo]);
};

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("tugallanmagan to'lov eslatmalari", () => {
  it("1 soatgacha — hech narsa; 1 soatdan keyin — bitta '1h' (takror band qilinmaydi)", async () => {
    const u = await newUser();
    await checkout(u, 0.5);
    expect(await due(u)).toHaveLength(0);
    await checkout(u, 2);
    const rows = await due(u);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ step: "1h", kind: "premium", title: "1 oy", price_uzs: 49000, offer: false });
    expect((await claim(u, "1h")).ok).toBe(true);
    expect((await claim(u, "1h")).ok).toBe(false);
    expect(await due(u)).toHaveLength(0);
  });

  it("24 soatda: QAYT10 (−10%, 24 soat, tanlangan tur uchun) — bir marta; narx public.discounted bilan kamayadi", async () => {
    const u = await newUser();
    await checkout(u, 25);
    await db.query(`update public.profiles set pay_nudge_1h_at = now() - interval '24 hours' where id = $1`, [u]);
    const rows = await due(u);
    expect(rows[0]).toMatchObject({ step: "24h", offer: true });
    const c = await claim(u, "24h");
    expect(c).toMatchObject({ ok: true, offer: true });
    const p = await one<{ discount_code: string; discount_pct: number; discount_scope: string; hours: number }>(
      `select discount_code, discount_pct, discount_scope, round(extract(epoch from discount_until - now()) / 3600)::int as hours from public.profiles where id = $1`, [u]);
    expect(p).toEqual({ discount_code: "QAYT10", discount_pct: 10, discount_scope: "premium", hours: 24 });
    expect((await one<{ v: number }>(`select public.discounted($1, 129000, 'premium') as v`, [u])).v).toBe(withPct(129000, 10));
    expect((await claim(u, "24h")).ok).toBe(false);
    // Yangi urinish (4 kundan keyin): eslatma yana bo'lishi mumkin, lekin QAYT10 — faqat bir marta
    await db.query(`update public.profiles set discount_code = null, discount_until = null, pay_nudge_1h_at = now() - interval '5 days', pay_nudge_24h_at = now() - interval '4 days' where id = $1`, [u]);
    await checkout(u, 30);
    expect((await due(u))[0]).toMatchObject({ step: "24h", offer: false });
    expect(await claim(u, "24h")).toMatchObject({ ok: true, offer: false });
    expect((await one<{ c: string | null }>(`select discount_code c from public.profiles where id = $1`, [u])).c).toBeNull();
  });

  it("boshqa faol chegirma bo'lsa — QAYT10 berilmaydi (bir chegirma qoidasi), eskisi saqlanadi", async () => {
    const u = await newUser();
    await db.query(`update public.profiles set discount_code = 'LIMIT20', discount_pct = 20, discount_scope = 'premium', discount_until = now() + interval '10 hours' where id = $1`, [u]);
    await checkout(u, 26);
    const rows = await due(u);
    expect(rows[0]).toMatchObject({ step: "24h", offer: false, price_uzs: withPct(49000, 20) });
    expect(await claim(u, "24h")).toMatchObject({ ok: true, offer: false });
    const p = await one<{ discount_code: string; comeback_offer_at: string | null }>(`select discount_code, comeback_offer_at from public.profiles where id = $1`, [u]);
    expect(p).toEqual({ discount_code: "LIMIT20", comeback_offer_at: null });
  });

  it("to'lagan (yoki chek yuborgan) foydalanuvchiga yuborilmaydi", async () => {
    const u = await newUser();
    await checkout(u, 3);
    await db.query(`insert into public.payments (user_id, provider, amount_uzs, months, status) values ($1, 'manual', 49000, 1, 'pending')`, [u]);
    expect(await due(u)).toHaveLength(0);
    expect((await claim(u, "1h")).ok).toBe(false);
    // To'lovdan oldingi eski to'lov — to'siq emas
    const v = await newUser();
    await db.query(`insert into public.payments (user_id, provider, amount_uzs, months, status, created_at) values ($1, 'manual', 49000, 1, 'paid', now() - interval '40 days')`, [v]);
    await checkout(v, 3);
    expect(await due(v)).toHaveLength(1);
  });

  it("bloklanganlar (bot o'chirilgan, admin bloki, soxta chek) va 72 soatdan eskilar — yo'q", async () => {
    const a = await newUser();
    await checkout(a, 2);
    await db.query(`update public.profiles set bot_enabled = false where id = $1`, [a]);
    const b = await newUser();
    await checkout(b, 2);
    await db.query(`update public.profiles set blocked_at = now() where id = $1`, [b]);
    const c = await newUser();
    await checkout(c, 2);
    await db.query(`update public.profiles set fake_receipts = 1 where id = $1`, [c]);
    const d = await newUser();
    await checkout(d, 80);
    for (const u of [a, b, c, d]) expect(await due(u)).toHaveLength(0);
  });

  it("Dars: guruh nomi bilan; shu guruhga a'zo bo'lsa (yangilash ham) — eslatma yo'q", async () => {
    const t = await newUser();
    const g = await one<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'Fuqarolik huquqi') returning id`, [t]);
    const u = await newUser();
    await checkout(u, 2, "dars", `${g.id}:oy`, "stars");
    expect((await due(u))[0]).toMatchObject({ step: "1h", kind: "dars", title: "Fuqarolik huquqi", price_uzs: null });
    await db.query(`insert into public.group_members (group_id, user_id) values ($1, $2)`, [g.id, u]);
    expect(await due(u)).toHaveLength(0);
  });

  it("noto'g'ri tur/usul e'tiborsiz; funksiyalar faqat server (service_role) uchun", async () => {
    const u = await newUser();
    await db.query(`select public.mark_checkout($1, 'boshqa', 'x', 'payme')`, [u]);
    expect((await one<{ c: string | null }>(`select checkout_at c from public.profiles where id = $1`, [u])).c).toBeNull();
    await expect(asUser(db, u, () => db.query(`select public.mark_checkout($1, 'premium', 'oy1', 'payme')`, [u]))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, u, () => db.query(`select public.claim_pay_nudge($1, '24h')`, [u]))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, u, () => db.query(`update public.profiles set comeback_offer_at = now() where id = $1`, [u]))).rejects.toThrow(/permission denied/);
  });
});

it("migratsiya idempotent — qayta ishga tushsa xato yo'q", async () => {
  await db.exec(readFileSync(join(__dirname, "..", "supabase/migrations/20261009000090_payment_nudges.sql"), "utf8"));
});

describe("chegirma tugashiga 3 soat qoldi", () => {
  const ending = async (u: string) => (await db.query(`select * from public.discount_ending_due(200) where user_id = $1`, [u])).rows;
  it("≤ 3 soat qolganda — bir marta; yangi muddat — yana bir marta", async () => {
    const u = await newUser();
    await db.query(`update public.profiles set discount_code = 'SINOV30', discount_pct = 30, discount_scope = 'premium', discount_until = now() + interval '5 hours' where id = $1`, [u]);
    expect(await ending(u)).toHaveLength(0);
    await db.query(`update public.profiles set discount_until = now() + interval '2 hours' where id = $1`, [u]);
    expect(await ending(u)).toHaveLength(1);
    expect((await one<{ ok: boolean }>(`select public.claim_discount_reminder($1) as ok`, [u])).ok).toBe(true);
    expect((await one<{ ok: boolean }>(`select public.claim_discount_reminder($1) as ok`, [u])).ok).toBe(false);
    expect(await ending(u)).toHaveLength(0);
    await db.query(`update public.profiles set discount_code = 'QAYT10', discount_pct = 10, discount_until = now() + interval '1 hour' where id = $1`, [u]);
    expect(await ending(u)).toHaveLength(1);
  });

  it("muddati o'tgan, bot o'chirilgan yoki Premium guruh orqali bo'lsa — yo'q", async () => {
    const a = await newUser();
    await db.query(`update public.profiles set discount_code = 'LIMIT20', discount_pct = 20, discount_scope = 'premium', discount_until = now() - interval '1 minute' where id = $1`, [a]);
    const b = await newUser();
    await db.query(`update public.profiles set discount_code = 'LIMIT20', discount_pct = 20, discount_scope = 'premium', discount_until = now() + interval '1 hour', bot_enabled = false where id = $1`, [b]);
    const t = await newUser();
    const g = await one<{ id: number }>(`insert into public.groups (teacher_id, name, grants_premium) values ($1, 'Kurs', true) returning id`, [t]);
    const c = await newUser();
    await db.query(`insert into public.group_members (group_id, user_id) values ($1, $2)`, [g.id, c]);
    await db.query(`update public.profiles set discount_code = 'DOST30', discount_pct = 30, discount_scope = 'premium', discount_until = now() + interval '1 hour' where id = $1`, [c]);
    for (const u of [a, b, c]) expect(await ending(u)).toHaveLength(0);
  });
});

describe("matnlar", () => {
  it("1h: bot/karta — chek eslatmasi bilan; Payme — chek haqida emas", () => {
    const bot = paymentNudgeText({ full_name: "Ali Valiyev", step: "1h", kind: "premium", via: "bot", title: "1 oy", price_uzs: 49000 }, { ok: true });
    expect(bot.html).toContain("Ali, to‘lov qildingizmi?");
    expect(bot.html).toContain("chek skrinshotini yuboring");
    expect(bot.html).toContain("49 000 so‘m");
    const payme = paymentNudgeText({ full_name: "Ali", step: "1h", kind: "premium", via: "payme", title: "3 oy", price_uzs: 129000 }, { ok: true });
    expect(payme.html).not.toContain("chek skrinshot");
  });

  it("24h taklif: eski va yangi narx, muddat; taklifsiz — oddiy eslatma", () => {
    const m = paymentNudgeText({ full_name: "Ali", step: "24h", kind: "premium", via: "stars", title: "1 oy", price_uzs: 49000 }, { ok: true, offer: true, until: "2026-10-10T10:00:00Z" });
    expect(m.html).toContain("<s>49 000 so‘m</s> <b>44 000 so‘m</b>");
    expect(m.html).toContain("−10%");
    expect(m.button).toContain("−10%");
    const plain = paymentNudgeText({ full_name: "Ali", step: "24h", kind: "dars", via: "card", title: "Fuqarolik <b>", price_uzs: null }, { ok: true, offer: false });
    expect(plain.html).toContain("«Fuqarolik &lt;b&gt;» Dars guruhi");
    expect(plain.button).toContain("Dars");
  });

  it("chegirma tugashi: qolgan vaqt va tur", () => {
    const now = new Date("2026-10-09T10:00:00Z");
    const m = discountEndingText({ full_name: "Ali", pct: 30, scope: "premium", until: "2026-10-09T12:30:00Z" }, now);
    expect(m.html).toContain("2 soat 30 daqiqa");
    expect(m.html).toContain("Premium narxiga");
    expect(m.html).toContain("17:30"); // Toshkent vaqti
  });

  it("jim soatlar (Toshkent) va startapp sahifasi", () => {
    expect(isQuietHour(new Date("2026-10-09T02:30:00Z"))).toBe(true); // 07:30
    expect(isQuietHour(new Date("2026-10-09T03:00:00Z"))).toBe(false); // 08:00
    expect(isQuietHour(new Date("2026-10-09T16:59:00Z"))).toBe(false); // 21:59
    expect(isQuietHour(new Date("2026-10-09T17:00:00Z"))).toBe(true); // 22:00
    expect(nudgeStartParam("dars")).toBe("dars");
    expect(nudgeStartParam("all")).toBe("premium");
    expect(nudgeStartParam("premium")).toBe("premium");
  });
});
