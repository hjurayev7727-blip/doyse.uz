import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { BotApi } from "@/lib/bot/api";
import { appUrl, handleUpdate, type BotDeps } from "@/lib/bot/handler";
import { DOYSE_XARITA, doyseMiniUrl, doyseYoli, huquqRedirect, ulashTg, ulashYoqilgan, YOPIQ_MATN } from "@/lib/doyse-ulash";

// 12.12: A+ Huquq boti yopildi — Doyse'ga yo'naltirish
function deps(over: Partial<BotDeps> = {}) {
  const sent: { chat: number; html: string; opts?: unknown }[] = [];
  const api = { call: vi.fn(async () => ({})), sendMessage: vi.fn(async (chat: number, html: string, opts?: unknown) => void sent.push({ chat, html, opts })) } as unknown as BotApi;
  const d = {
    api, siteUrl: "https://huquq.doyse.uz", stats: async () => ({ found: false }), setBotEnabled: async () => true,
    loginRequest: async () => null, confirmLogin: async () => false, premiumInfo: async () => ({ linked: false }), setPayPlan: async () => true,
    receiveReceipt: async () => ({ ok: false, message: "", noFile: true }), decidePayment: async () => "ok", decideReport: async () => "ok",
    awardFlaggedPrize: async () => "ok", markFakePayment: async () => "ok", botUsername: "aplushuquq_bot", closed: true, ...over,
  } as unknown as BotDeps;
  return { d, sent, api };
}
const msg = (text: string, from = 42, type = "private") => ({ update_id: 1, message: { message_id: 1, from: { id: from, first_name: "Ali" }, chat: { id: from, type }, text } });

describe("doyse-ulash", () => {
  it("XARITA Doyse saytidagi (apps/sayt/src/pages/aplus.js) bilan bir xil", () => {
    const js = readFileSync(new URL("../../sayt/src/pages/aplus.js", import.meta.url), "utf8");
    const blok = /const XARITA = \{([\s\S]*?)\n\};/.exec(js)![1];
    const sayt = Object.fromEntries([...blok.matchAll(/'([^']+)': '([^']*)'/g)].map((m) => [m[1], m[2]]));
    expect(sayt).toEqual(DOYSE_XARITA);
  });

  it("yo'llar: bor joy Doyse'ga, yo'q joy null", () => {
    expect(doyseYoli("/app")).toBe("");
    expect(doyseYoli("/app/dars?tolov=1")).toBe("/dars/yozilish");
    expect(doyseYoli("/app/premium?kod=ABC")).toBe("/tariflar");
    expect(doyseYoli("/app/musobaqa/12")).toBe("/musobaqa");
    expect(doyseYoli("/app/dokon")).toBeNull();
    expect(doyseYoli("/api/kunlik")).toBeNull();
    expect(doyseYoli("/admin/tolovlar")).toBeNull();
  });

  it("yoqish: 1 — hamma, ro'yxat — faqat sinovchilar", () => {
    expect(ulashYoqilgan("1")).toBe(true);
    expect(ulashYoqilgan("1912830573")).toBe(false);
    expect(ulashTg(1912830573, "1912830573, 5")).toBe(true);
    expect(ulashTg(42, "1912830573")).toBe(false);
    expect(ulashTg(42, undefined)).toBe(false);
    expect(ulashTg(42, "1")).toBe(true);
  });

  it("tugma manzili: yoqilganda mini.doyse.uz/aplus, aks holda eski /tg", () => {
    expect(doyseMiniUrl("/app/dars", true)).toBe("https://mini.doyse.uz/aplus?keyin=%2Fapp%2Fdars");
    expect(doyseMiniUrl("/app", true)).toBe("https://mini.doyse.uz/aplus");
    expect(doyseMiniUrl("/app/dokon", true)).toBeNull();
    expect(doyseMiniUrl("/app/dars", false)).toBeNull();
    expect(appUrl("https://huquq.doyse.uz", "/app/dars")).toBe("https://huquq.doyse.uz/tg?keyin=%2Fapp%2Fdars"); // DOYSE_ULASH yo'q
  });

  it("huquq.doyse.uz 301: ochiq sahifa va Doyse'da bor /app; /api, /tg, /admin, /app/dokon — tegilmaydi", () => {
    const r = (u: string, on = true, method = "GET") => huquqRedirect(new Request(u, { method }), on);
    expect(r("https://huquq.doyse.uz/")!.headers.get("location")).toBe("https://doyse.uz/sertifikat");
    expect(r("https://huquq.doyse.uz/app/dars")!.headers.get("location")).toBe("https://doyse.uz/dars");
    expect(r("https://huquq.doyse.uz/app")!.headers.get("location")).toBe("https://doyse.uz/sertifikat");
    expect(r("https://huquq.doyse.uz/app")!.status).toBe(301);
    for (const u of ["https://huquq.doyse.uz/api/bot", "https://huquq.doyse.uz/tg?keyin=/app", "https://huquq.doyse.uz/admin", "https://huquq.doyse.uz/app/dokon", "https://huquq.doyse.uz/kirish"]) expect(r(u)).toBeNull();
    expect(r("https://huquq.doyse.uz/", false)).toBeNull();
    expect(r("https://huquq.doyse.uz/", true, "POST")).toBeNull();
    expect(r("https://aplus-preview.example.dev/")).toBeNull();
  });
});

describe("A+ bot yopiq (closed)", () => {
  it("har qanday shaxsiy xabarga — Doyse'ga o'tish javobi, boshqa hech narsa", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start"), d);
    await handleUpdate(msg("/kunlik"), d);
    await handleUpdate(msg("salom"), d);
    expect(sent).toHaveLength(3);
    for (const s of sent) {
      expect(s.html).toBe(YOPIQ_MATN);
      expect(JSON.stringify(s.opts)).toContain("https://t.me/doyse_uz_bot?start=aplus");
      expect(JSON.stringify(s.opts)).toContain("https://mini.doyse.uz/aplus");
    }
  });

  it("eski xabardagi tugma (callback) — javob va yo'naltirish", async () => {
    const { d, sent, api } = deps();
    await handleUpdate({ update_id: 2, callback_query: { id: "c1", from: { id: 42, first_name: "Ali" }, data: "pm:", message: { message_id: 7, chat: { id: 42, type: "private" } } } }, d);
    expect(vi.mocked(api.call).mock.calls.some((c) => c[0] === "answerCallbackQuery")).toBe(true);
    expect(sent[0].html).toBe(YOPIQ_MATN);
  });

  it("xodim (admin/ustoz) — eskicha ishlaydi", async () => {
    const { d, sent } = deps({ isStaff: async (id: number) => id === 7 });
    await handleUpdate(msg("salom", 7), d);
    expect(sent.every((s) => s.html !== YOPIQ_MATN)).toBe(true);
  });

  it("Stars to'lovi va bot bloklanishi — tegilmaydi", async () => {
    const setBotEnabled = vi.fn(async () => true);
    const { d, sent } = deps({ setBotEnabled });
    await handleUpdate({ update_id: 3, my_chat_member: { chat: { id: 42, type: "private" }, from: { id: 42, first_name: "A" }, new_chat_member: { status: "kicked" } } } as never, d);
    expect(setBotEnabled).toHaveBeenCalledWith(42, false);
    expect(sent).toHaveLength(0);
  });

  it("guruh xabari — yopiq rejimda ham guruh ishi (yo'naltirish yuborilmaydi)", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("salom", 42, "supergroup"), d);
    expect(sent.every((s) => s.html !== YOPIQ_MATN)).toBe(true);
  });

  it("yopiq emas — eskicha (/start salomi)", async () => {
    const { d, sent } = deps({ closed: false, recordStart: async () => ({ new: true, referrer_name: null }) } as Partial<BotDeps>);
    await handleUpdate(msg("/start"), d);
    expect(sent.some((s) => s.html === YOPIQ_MATN)).toBe(false);
  });
});
