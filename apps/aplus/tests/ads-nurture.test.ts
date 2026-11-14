// 10.10 (migratsiya 102, Ads voronka): 10 kunlik isitish — bosqich tanlash, matnlar va ads_nurture_due kogortasi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";
import { nextStep, nurtureText, type NurtureCtx } from "@/lib/ads-nurture-text";
import { startAppPath } from "@/lib/telegram";

const ctx: NurtureCtx = {
  name: "Ali Valiyev", diagDone: false, premiumActive: false, hasDiscount: false,
  proof: { mocks: 328, high: 11 }, seats: [{ name: "FAQAT A+ MAGIC GROUP", free: 23, month_uzs: 149000, exam_uzs: 299000 }, { name: "FAQAT A+ LEADER GROUP", free: 0, month_uzs: 149000, exam_uzs: null }],
  premiumPrices: [{ title: "1 oy", price: 49000 }],
};

describe("nextStep", () => {
  it("bosqichlar kun bo'yicha, bittadan", () => {
    expect(nextStep(0, [])).toBeNull();
    expect(nextStep(1, [])).toEqual({ step: "reja", skip: false });
    expect(nextStep(2, ["reja"])).toEqual({ step: "isbot", skip: false });
    expect(nextStep(3, ["reja", "isbot"])).toBeNull();
    expect(nextStep(10, ["reja", "isbot", "premium48", "dars", "joy"])).toEqual({ step: "savol", skip: false });
    expect(nextStep(11, ["reja", "isbot", "premium48", "dars", "joy", "savol"])).toBeNull();
  });
  it("2 kundan ortiq kechikkan bosqich o'tkazib yuboriladi", () => {
    expect(nextStep(9, ["reja", "isbot"])).toEqual({ step: "premium48", skip: true });
  });
});

describe("nurtureText", () => {
  it("diagnostika qilmaganga — diagnostika, qilganga — mashq", () => {
    expect(nurtureText("reja", ctx)?.path).toBe("/api/diag");
    expect(nurtureText("reja", { ...ctx, diagDone: true })?.path).toBe("/app/mashq");
  });
  it("isbot — haqiqiy raqamlar", () => {
    expect(nurtureText("isbot", ctx)?.html).toContain("<b>328 ta</b>");
  });
  it("Premium −20%: narx yaxlitlanadi; sinovdagi yoki chegirmasi borga yuborilmaydi", () => {
    const m = nurtureText("premium48", ctx)!;
    expect(m.promo).toBe(true);
    expect(m.html).toContain("39 000");
    expect(nurtureText("premium48", { ...ctx, premiumActive: true })).toBeNull();
    expect(nurtureText("premium48", { ...ctx, hasDiscount: true })).toBeNull();
  });
  it("joy — faqat bo'sh o'rni borlar; hech qayerda joy bo'lmasa yuborilmaydi", () => {
    const h = nurtureText("joy", ctx)!.html;
    expect(h).toContain("MAGIC — <b>23 ta o‘rin</b>");
    expect(h).toContain("149 000 so‘m/oy · imtihongacha 299 000 so‘m");
    expect(h).not.toContain("LEADER");
    expect(nurtureText("joy", { ...ctx, seats: [] })).toBeNull();
  });
  it("ism HTML'dan tozalanadi", () => {
    expect(nurtureText("dars", { ...ctx, name: "<b>X" })!.html).toContain("&lt;b&gt;X");
  });
});

describe("startAppPath — reklama havolalari diagnostikaga", () => {
  it("ads va hamkor → /api/diag, boshqa src → sinov", () => {
    expect(startAppPath("src_ads2")).toBe("/api/diag");
    expect(startAppPath("src_ads12b")).toBe("/api/diag");
    expect(startAppPath("src_h_milliysert2")).toBe("/api/diag");
    expect(startAppPath("src_musobaqa")).toBe("/api/sinov");
  });
});

describe("ads_nurture_due (SQL)", () => {
  let db: PGlite;
  let n = 0;
  const user = async (source: string, daysAgo: number) => {
    const id = `00000000-0000-0000-0000-0000000a${String(++n).padStart(4, "0")}`;
    const tg = 880000 + n;
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"full_name":"Ali Valiyev"}')`, [id, `an${n}@x.uz`]);
    await db.query(`update public.profiles set telegram_id = $2, bot_enabled = true where id = $1`, [id, tg]);
    await db.query(`insert into public.bot_starts (telegram_id, source, created_at) values ($1, $2, now() - make_interval(days => $3))`, [tg, source, daysAgo]);
    return id;
  };
  const due = async () => (await db.query<{ user_id: string; day: number }>(`select user_id, day from public.ads_nurture_due(200)`)).rows;

  beforeAll(async () => {
    db = await createTestDb();
  }, 60_000);

  it("faqat ads/hamkor kogortasi, 1–11 kun oralig'ida, to'lamaganlar", async () => {
    const a = await user("ads2", 3);
    const h = await user("h_milliysert2", 1);
    const fresh = await user("ads3", 0);
    const old = await user("ads4", 15);
    const other = await user("organic", 3);
    const paid = await user("ads5", 3);
    await db.query(`insert into public.payments (user_id, provider, amount_uzs, months, status) values ($1, 'manual', 49000, 1, 'paid')`, [paid]);
    const rows = await due();
    const ids = rows.map((r) => r.user_id);
    expect(ids).toEqual(expect.arrayContaining([a, h]));
    for (const x of [fresh, old, other, paid]) expect(ids).not.toContain(x);
    expect(rows.find((r) => r.user_id === a)?.day).toBe(3);
  });

  it("claim_nurture bir marta; yuborilgandan keyin 20 soat jim", async () => {
    const u = await user("ads2", 2);
    const claim = async (step: string) => (await db.query<{ r: boolean }>(`select public.claim_nurture($1, $2) r`, [u, step])).rows[0].r;
    expect(await claim("reja")).toBe(true);
    expect(await claim("reja")).toBe(false);
    expect((await due()).map((r) => r.user_id)).not.toContain(u);
  });

  it("boshqa eslatma 20 soat ichida ketgan bo'lsa — kutadi", async () => {
    const u = await user("ads2", 2);
    await db.query(`update public.profiles set diag_reminded_at = now() - interval '2 hours' where id = $1`, [u]);
    expect((await due()).map((r) => r.user_id)).not.toContain(u);
  });

  it("dars_free_seats — haqiqiy bo'sh o'rinlar", async () => {
    const r = await db.query<{ name: string; free: number }>(`select * from public.dars_free_seats()`);
    expect(Array.isArray(r.rows)).toBe(true);
  });
});
