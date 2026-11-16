// 09.10 qarori: Payme — hamma joyda ASOSIY to'lov usuli (Mini App, bot, eslatmalar). Stars va karta + chek — ikkinchi darajali.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { handleUpdate, payInstructions, premiumOffer, type BotDeps, type PremiumInfo } from "@/lib/bot/handler";
import { trialOfferText } from "@/lib/marketing-text";
import { PAYME_RECOMMENDED, payMethodLayout } from "@/lib/pay-methods";
import { discountEndingText, paymentNudgeText } from "@/lib/payment-nudge-text";

const SITE = "https://aplus.test";
type Kb = { text: string; url?: string; callback_data?: string; web_app?: { url: string } }[][];

describe("Mini App: to'lov usullari tartibi", () => {
  it("Payme yoqilgan — birinchi va asosiy; Stars va karta pastda", () => {
    expect(payMethodLayout(true)).toEqual({ primary: "payme", order: ["payme", "stars", "manual"] });
  });
  it("Payme o'chiq — Stars asosiy, Payme oxirida (Tez orada)", () => {
    expect(payMethodLayout(false)).toEqual({ primary: "stars", order: ["stars", "manual", "payme"] });
  });
  it("komponent: «Tavsiya etiladi» belgisi, layout'dan foydalanadi; Dars formasi Payme bilan", () => {
    const comp = readFileSync(join(process.cwd(), "src/components/pay-methods.tsx"), "utf8");
    expect(PAYME_RECOMMENDED).toBe("Tavsiya etiladi");
    expect(comp).toContain("PAYME_RECOMMENDED");
    expect(comp).toContain("payMethodLayout(paymeEnabled)");
    expect(comp).toContain("Boshqa usullar");
    const dars = readFileSync(join(process.cwd(), "src/app/app/dars/request-form.tsx"), "utf8");
    expect(dars).toMatch(/paymeEnabled=\{payme\}/);
    expect(dars).toContain("paymeGroupUrl(option, group)");
  });
});

describe("bot: /premium — Payme birinchi", () => {
  const base = { linked: true as const, plans: [{ code: "oy1", title: "1 oy", price_uzs: 49000 }, { code: "oy3", title: "3 oy", price_uzs: 129000 }], card: "9860 0000 0000 0001", holder: "Ism", until: null, pending: false };

  it("Payme yoqilgan: 1-tugma Mini App Payme, keyin karta + chek tariflari", () => {
    const o = premiumOffer({ ...base, payme: true }, SITE)!;
    expect(o.html).toContain("Payme orqali — eng tez yo‘l");
    expect(o.html.indexOf("Payme")).toBeLessThan(o.html.indexOf("chekni shu chatga"));
    expect(o.kb[0][0].text).toContain("Payme");
    expect(o.kb[0][0].web_app?.url).toContain(encodeURIComponent("/app/premium"));
    expect(o.kb.slice(1).flat().map((b) => b.callback_data)).toEqual(["pp:oy1", "pp:oy3"]);
    expect(o.kb[1][0].text.startsWith("🧾 ")).toBe(true);
  });

  it("Payme yoqilgan, karta sozlanmagan — faqat Payme tugmasi", () => {
    const o = premiumOffer({ ...base, card: null, payme: true }, SITE)!;
    expect(o.kb).toHaveLength(1);
    expect(o.html).not.toContain("chekni shu chatga");
  });

  it("Payme o'chiq — avvalgidek faqat tariflar; to'lov yopiq — null", () => {
    const o = premiumOffer(base, SITE)!;
    expect(o.kb.flat().map((b) => b.callback_data)).toEqual(["pp:oy1", "pp:oy3"]);
    expect(o.html).toContain("Tarifni tanlang:");
    expect(o.html).not.toContain("Payme");
    expect(premiumOffer({ ...base, card: null }, SITE)).toBeNull();
    expect(premiumOffer({ ...base, plans: [], payme: true }, SITE)).toBeNull();
  });

  function deps(info: PremiumInfo) {
    const sent: { html: string; opts?: unknown }[] = [];
    const api = { sendMessage: vi.fn(async (_c: number, html: string, opts?: unknown) => { sent.push({ html, opts }); }), call: vi.fn(async () => ({})) };
    const d = {
      api, siteUrl: SITE, botUsername: "aplushuquq_bot",
      premiumInfo: async () => info,
      setPayPlan: async () => true,
      receiveReceipt: async () => ({ ok: false as const, message: "", noFile: true }),
      recordStart: async () => ({ referrer_name: null }),
    } as unknown as BotDeps;
    return { d, sent, api };
  }

  it("/premium xabari (16.11) — DOYSE to'lov oynasiga, A+ Payme emas", async () => {
    const { d, sent } = deps({ ...base, payme: true });
    await handleUpdate({ update_id: 1, message: { message_id: 1, from: { id: 42, first_name: "A" }, chat: { id: 42, type: "private" }, text: "/premium" } }, d);
    const kb = (sent[0].opts as { reply_markup: { inline_keyboard: Kb } }).reply_markup.inline_keyboard;
    expect(kb[0][0].url).toBe("https://t.me/doyse_uz_bot?startapp=prem");
    expect(kb[0][0].web_app).toBeUndefined();
  });

  it("tarif tanlanganda (karta yo'li) — Payme tez yo'l eslatmasi va tugmasi", async () => {
    const { d, api } = deps({ ...base, payme: true });
    await handleUpdate({ update_id: 2, callback_query: { id: "q", from: { id: 42, first_name: "A" }, data: "pp:oy1", message: { message_id: 5, chat: { id: 42, type: "private" } } } }, d);
    const edit = api.call.mock.calls.find((c) => (c as unknown[])[0] === "editMessageText") as unknown as [string, { text: string; reply_markup?: { inline_keyboard: Kb } }];
    expect(edit[1].text).toContain("Tezroq");
    expect(edit[1].text).toContain("9860 0000 0000 0001");
    expect(edit[1].reply_markup?.inline_keyboard[0][0].web_app).toBeTruthy();
  });

  it("payInstructions: Payme o'chiq bo'lsa tez yo'l qatori yo'q", () => {
    expect(payInstructions({ title: "1 oy", price_uzs: 49000 }, "8600", null)).not.toContain("Tezroq");
    expect(payInstructions({ title: "1 oy", price_uzs: 49000 }, "8600", null, true)).toContain("Payme orqali to‘lang");
  });
});

describe("eslatmalar: Payme — tez yo'l", () => {
  const row = { full_name: "Ali", step: "1h" as const, kind: "premium" as const, via: "bot" as const, title: "1 oy", price_uzs: 49000 };
  it("1h: Payme yoqilgan — Payme, chek shart emas; o'chiq — Payme tilga olinmaydi", () => {
    expect(paymentNudgeText(row, { ok: true }, true).html).toContain("<b>Payme</b> orqali bir daqiqada, chek shart emas");
    expect(paymentNudgeText(row, { ok: true }).html).not.toContain("Payme");
  });
  it("24h va chegirma tugashi: Payme qatori", () => {
    expect(paymentNudgeText({ ...row, step: "24h" }, { ok: true, offer: true, until: "2026-10-10T10:00:00Z" }, true).html).toContain("Payme orqali");
    expect(paymentNudgeText({ ...row, step: "24h" }, { ok: true, offer: false }, true).html).toContain("Payme orqali");
    expect(discountEndingText({ full_name: "Ali", pct: 30, scope: "premium", until: "2026-10-09T12:30:00Z" }, new Date("2026-10-09T10:00:00Z"), true).html).toContain("Payme orqali");
    expect(discountEndingText({ full_name: "Ali", pct: 30, scope: "premium", until: "2026-10-09T12:30:00Z" }, new Date("2026-10-09T10:00:00Z")).html).not.toContain("Payme");
  });
  it("sinov oxiri taklifi: Payme qatori", () => {
    const plans = [{ title: "1 oy", price_uzs: 34000, list_price_uzs: 49000 }];
    expect(trialOfferText(plans, new Date("2026-10-10T10:00:00Z"), true)).toContain("Payme orqali");
    expect(trialOfferText(plans, new Date("2026-10-10T10:00:00Z"))).not.toContain("Payme");
  });
});
