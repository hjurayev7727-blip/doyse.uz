import { describe, expect, it, vi } from "vitest";
import { BotApiError, createBotApi, esc, type BotApi } from "@/lib/bot/api";
import { broadcast } from "@/lib/bot/broadcast";
import { appUrl, CHANNEL_GIFT_TEXT, CHANNEL_GIFTS_CAPTION, handleUpdate, parseStartArg, payInstructions, referralNoticeTexts, statsText, type BotDeps, type BotStats } from "@/lib/bot/handler";

const SITE = "https://aplus.test";
const REF = { linked: true as const, code: "abc1234", partner: false, payout: "premium" as const, invited: 3, mocks: 2, paid: 1, days: 13, accrued: 0, paid_out: 0 };

function fakeApi() {
  const sent: { chat: number; html: string; opts?: unknown }[] = [];
  const api: BotApi = {
    call: vi.fn(),
    sendMessage: vi.fn(async (chat: number, html: string, opts?: unknown) => void sent.push({ chat, html, opts })),
  };
  return { api, sent };
}

function deps(over: Partial<BotDeps> = {}) {
  const { api, sent } = fakeApi();
  const enabled = new Map<number, boolean>();
  const starts: { id: number; source: string; ref?: string }[] = [];
  const payouts: string[] = [];
  const partners = new Set<number>(over.botUsername === "partner" ? [42] : []);
  const d: BotDeps = {
    api,
    siteUrl: SITE,
    stats: async () => ({ found: false }),
    setBotEnabled: async (id, on) => (enabled.set(id, on), id === 42),
    loginRequest: async () => null,
    confirmLogin: async () => false,
    premiumInfo: async () => ({ linked: false }),
    setPayPlan: async () => true,
    receiveReceipt: async () => ({ ok: false, message: "", noFile: true }),
    decidePayment: async () => "ok",
    decideReport: async () => "ok",
    awardFlaggedPrize: async () => "ok",
    markFakePayment: async () => "ok",
    botUsername: "aplus_bot",
    recordStart: async (id, source, ref) => (starts.push({ id, source, ref }), { new: true, referrer_name: ref === "abc1234" ? "Vali <i>" : null }),
    referralInfo: async (id) => (id === 42 ? { ...REF, partner: partners.has(id) } : { linked: false }),
    setPayout: async (id, mode) => (partners.has(id) ? (payouts.push(mode), true) : false),
    becomePartner: async (id) => (id === 42 ? (partners.add(id), true) : false),
    sampleQuestion: async () => ({ stem: "Konstitutsiya qachon qabul qilingan?", options: ["1992", "1995"], correct: 0, explanation: "8-dekabr" }),
    trialUsed: async (id) => id === 99,
    contestCard: async (id) => (id === 42 && cardOn ? { attempt_id: "11111111-2222-3333-4444-555555555555", title: "SHANBA OQSHOMI", rank: 3, correct: 24, total: 45, participants: 27 } : null),
    ...over,
  };
  return { d, sent, enabled, starts, payouts };
}

const msg = (text: string, from = 42, type = "private") => ({
  update_id: 1,
  message: { message_id: 1, from: { id: from, first_name: "Ali <b>" }, chat: { id: from, type }, text },
});

describe("handleUpdate", () => {
  it("/start kitob_qt — bepul bob PDF bot chatiga, buyurtma va Premium tugmalari", async () => {
    const { d, enabled } = deps();
    await handleUpdate(msg("/start kitob_qt"), d);
    expect(enabled.get(42)).toBe(true);
    const [method, p] = vi.mocked(d.api.call).mock.calls.find((c) => c[0] === "sendDocument")!;
    expect(method).toBe("sendDocument");
    expect(String(p.document)).toMatch(/\/kanal\/kitob\/Qonunchilik-toplami-bepul-bob\.pdf$/);
    expect(JSON.stringify(p.reply_markup)).toContain("kb:menu");   // oddiy URL emas — shu botda callback (16.11 audit)
    expect(parseStartArg("kitob_dha")).toEqual({ source: "kitob" });
  });

  it("/start kitob_buyurtma — narxlar va kitob tanlash tugmalari", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start kitob_buyurtma"), d);
    expect(sent.at(-1)!.html).toContain("55 000 so‘m");
    expect(sent.at(-1)!.html).toContain("5 000 so‘m");
    expect(JSON.stringify(sent.at(-1)!.opts)).toContain("kb:ikki");
  });

  it("kitob tanlash → variant → Payme havolasi; Premium (free) — xabar tahrirlanmaydi", async () => {
    const order = vi.fn(async (_u: unknown, b: string, v: string) => (v === "pdf" && b === "dha" ? { kind: "free" as const } : { kind: "pay" as const, url: "https://checkout.paycom.uz/x", amount: 55_000 }));
    const { d } = deps({ book: { order, shipInfo: async () => false } });
    const cb = (data: string) => ({ update_id: 2, callback_query: { id: "c", from: { id: 42, first_name: "Ali" }, data, message: { message_id: 7, chat: { id: 42, type: "private" } } } });
    await handleUpdate(cb("kb:qt"), d);
    let [, p] = vi.mocked(d.api.call).mock.calls.findLast((c) => c[0] === "editMessageText")!;
    expect(JSON.stringify(p.reply_markup)).toContain("kv:qt:rangli");
    expect(JSON.stringify(p.reply_markup)).toContain("55 000");
    await handleUpdate(cb("kv:qt:rangli"), d);
    expect(order).toHaveBeenCalledWith(expect.objectContaining({ id: 42 }), "qt", "rangli");
    [, p] = vi.mocked(d.api.call).mock.calls.findLast((c) => c[0] === "editMessageText")!;
    expect(JSON.stringify(p.reply_markup)).toContain("checkout.paycom.uz");
    expect(String(p.text)).toContain("manzilingizni");
    const edits = vi.mocked(d.api.call).mock.calls.filter((c) => c[0] === "editMessageText").length;
    await handleUpdate(cb("kv:dha:pdf"), d);
    expect(vi.mocked(d.api.call).mock.calls.filter((c) => c[0] === "editMessageText").length).toBe(edits);
    await handleUpdate(cb("kv:xx:pdf"), d);
    expect(order).toHaveBeenCalledTimes(2);
  });

  it("to‘langan bosma buyurtma: oddiy matn manzil sifatida qabul qilinadi", async () => {
    const shipInfo = vi.fn(async () => true);
    const { d, sent } = deps({ book: { order: async () => ({ kind: "off" as const }), shipInfo } });
    await handleUpdate(msg("Ali Valiyev, +998901234567, Toshkent"), d);
    expect(shipInfo).toHaveBeenCalledWith(expect.objectContaining({ id: 42 }), "Ali Valiyev, +998901234567, Toshkent");
    expect(sent.at(-1)!.html).toContain("qabul qilindi");
    await handleUpdate(msg("/start"), d);
    expect(shipInfo).toHaveBeenCalledTimes(1);
  });

  it("/start — bog‘langan foydalanuvchi: bot yoqiladi, platforma tugmasi", async () => {
    const { d, sent, enabled } = deps();
    await handleUpdate(msg("/start"), d);
    expect(enabled.get(42)).toBe(true);
    expect(sent[0].html).toContain("Hisobingiz bog‘landi");
    expect(sent[0].html).toContain("Ali &lt;b&gt;"); // ism qochirilgan (HTML in’ektsiya yo‘q)
    expect(JSON.stringify(sent[0].opts)).toContain(appUrl(SITE));
  });

  it("/start — yangi foydalanuvchi: kirish taklifi", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start", 7), d);
    // yangi foydalanuvchiga eng oson yo‘l — darhol 3 kunlik sinov va bepul test tugmalari
    expect(sent[0].html).toContain("3 kunlik bepul Premium");
    expect(JSON.stringify(sent[0].opts)).toContain(encodeURIComponent("/api/sinov"));
    expect(JSON.stringify(sent[0].opts)).toContain(encodeURIComponent("/api/kunlik"));
  });

  it("/kunlik — Mini App orqali kunlik testga", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/kunlik@aplus_bot"), d);
    expect(JSON.stringify(sent[0].opts)).toContain(encodeURIComponent("/api/kunlik"));
  });

  it("/natija — statistika yoki kirish taklifi", async () => {
    const stats: BotStats = { found: true, name: "Ali", streak: 5, best: 9, today: 7, due: 3, answered: 120, last_mock: { grade: "B+", scaled: 61.2, at: "" } };
    const a = deps({ stats: async () => stats });
    await handleUpdate(msg("/natija"), a.d);
    expect(a.sent[0].html).toContain("5 kun");
    expect(a.sent[0].html).toContain("yana 3 ta");
    expect(a.sent[0].html).toContain("B+");
    const b = deps();
    await handleUpdate(msg("/natija"), b.d);
    expect(b.sent[0].html).toContain("topilmadi");
  });

  it("guruh xabarlari, botlar va matnsiz xabarlar e’tiborsiz qoldiriladi", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start", 42, "group"), d);
    await handleUpdate({ update_id: 2, message: { message_id: 1, from: { id: 1, is_bot: true }, chat: { id: 1, type: "private" }, text: "/start" } }, d);
    await handleUpdate({ update_id: 3, message: { message_id: 1, from: { id: 1 }, chat: { id: 1, type: "private" } } }, d);
    expect(sent).toHaveLength(0);
  });

  it("noma’lum matn — yordam", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("salom"), d);
    expect(sent[0].html).toContain("/kunlik");
  });

  it("botni bloklash / qayta ochish — bot_enabled yangilanadi", async () => {
    const { d, enabled } = deps();
    const upd = (status: string) => ({
      update_id: 5,
      my_chat_member: { chat: { id: 42, type: "private" }, from: { id: 42 }, new_chat_member: { status } },
    });
    await handleUpdate(upd("kicked"), d);
    expect(enabled.get(42)).toBe(false);
    await handleUpdate(upd("member"), d);
    expect(enabled.get(42)).toBe(true);
  });
});

describe("statsText", () => {
  it("10 va undan ko‘p savol — ✓", () => {
    expect(statsText({ found: true, name: "", streak: 1, best: 1, today: 10, due: 0, answered: 10, last_mock: null })).toContain("10</b> ta savol ✓");
  });
});

describe("createBotApi", () => {
  it("xatoda BotApiError (kod, retry_after)", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: false, error_code: 429, description: "Too Many Requests", parameters: { retry_after: 3 } })));
    const api = createBotApi("T", f as unknown as typeof fetch);
    await expect(api.sendMessage(1, "x")).rejects.toMatchObject({ code: 429, retryAfter: 3 });
    expect((f.mock.calls[0] as unknown[])[0]).toBe("https://api.telegram.org/botT/sendMessage");
  });
  it("403 — bloklangan", () => {
    expect(new BotApiError("sendMessage", 403, "Forbidden: bot was blocked by the user").isBlocked).toBe(true);
    expect(new BotApiError("sendMessage", 400, "Bad Request: chat not found").isBlocked).toBe(true);
    expect(new BotApiError("sendMessage", 500, "x").isBlocked).toBe(false);
    expect(new BotApiError("answerInlineQuery", 400, "Bad Request: query is too old and response timeout expired or query ID is invalid").isStale).toBe(true);
    expect(new BotApiError("sendMessage", 400, "Bad Request: chat not found").isStale).toBe(false);
  });
  it("esc", () => expect(esc("<a & b>")).toBe("&lt;a &amp; b&gt;"));
});

describe("broadcast", () => {
  it("yuboradi, bloklaganlarni ajratadi, 429 da kutib qayta urinadi, sekundiga ≤25", async () => {
    let first429 = true;
    const api: BotApi = {
      call: vi.fn(),
      sendMessage: vi.fn(async (chat: number) => {
        if (chat === 2) throw new BotApiError("sendMessage", 403, "Forbidden: bot was blocked by the user");
        if (chat === 3 && first429) {
          first429 = false;
          throw new BotApiError("sendMessage", 429, "Too Many Requests", 2);
        }
        if (chat === 4) throw new BotApiError("sendMessage", 500, "oops");
      }),
    };
    const sleeps: number[] = [];
    const recipients = Array.from({ length: 30 }, (_, i) => ({ telegram_id: i + 1 }));
    const r = await broadcast(api, recipients, () => ({ html: "x" }), async (ms) => void sleeps.push(ms), "group");
    expect(r).toEqual({ sent: 28, blocked: [2], failed: 1 }); // 30 - bloklangan - xato
    expect(sleeps).toEqual([2000, 1000]); // 429 kutish + 25-xabardan keyin 1 s
  });
});

describe("saytga bot orqali kirish", () => {
  const TOKEN = "abcdefghijklmnopqrstuvwxyz012345"; // 32 belgi
  const REQ = "11111111-2222-3333-4444-555555555555";

  it("/start login_<kod>: kutilayotgan so‘rov bo‘lsa — ogohlantirish va Tasdiqlash/Bekor tugmalari", async () => {
    const seen: string[] = [];
    const { d, sent } = deps({ loginRequest: async (h) => (seen.push(h), { id: REQ }) });
    await handleUpdate(msg(`/start login_${TOKEN}`), d);
    expect(seen[0]).toMatch(/^[a-f0-9]{64}$/); // bazaga kod emas, xesh
    expect(seen[0]).not.toContain(TOKEN);
    expect(sent[0].html).toContain("tasdiqlamang");
    const kb = (sent[0].opts as { reply_markup: { inline_keyboard: { callback_data: string }[][] } }).reply_markup.inline_keyboard;
    expect(kb.flat().map((b) => b.callback_data)).toEqual([`lg:${REQ}`, `lgx:${REQ}`]);
  });

  it("muddati o‘tgan yoki buzuq kod — tushuntirish, tugmasiz", async () => {
    const { d, sent } = deps({ loginRequest: async () => null });
    await handleUpdate(msg(`/start login_${TOKEN}`), d);
    await handleUpdate(msg("/start login_qisqa"), d);
    expect(sent).toHaveLength(2);
    expect(sent.every((m) => m.html.includes("muddati o‘tgan") && !m.opts)).toBe(true);
  });

  const cb = (data: string, from = { id: 42, first_name: "Ali", username: "ali" }) => ({
    update_id: 2,
    callback_query: { id: "q1", from, data, message: { message_id: 9, chat: { id: 42, type: "private" } } },
  });

  it("Tasdiqlash: callback egasi (Telegram tasdiqlagan) nomidan tasdiqlanadi va xabar yangilanadi", async () => {
    const confirmed: [string, unknown][] = [];
    const { d } = deps({ confirmLogin: async (id, tg) => (confirmed.push([id, tg]), true) });
    await handleUpdate(cb(`lg:${REQ}`), d);
    expect(confirmed).toEqual([[REQ, { id: 42, first_name: "Ali", last_name: undefined, username: "ali" }]]);
    const calls = (d.api.call as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0]);
    expect(calls).toEqual(["answerCallbackQuery", "editMessageText"]);
  });

  it("eskirgan tasdiq, bekor qilish va begona callback — tasdiqlanmaydi", async () => {
    const confirmed: string[] = [];
    const { d } = deps({ confirmLogin: async (id) => (confirmed.push(id), false) });
    await handleUpdate(cb(`lg:${REQ}`), d); // eskirgan
    await handleUpdate(cb(`lgx:${REQ}`), d); // bekor
    await handleUpdate(cb("lg:not-a-uuid"), d);
    await handleUpdate(cb("boshqa"), d);
    expect(confirmed).toEqual([REQ]); // faqat birinchisi urinib ko‘rildi (va rad etildi)
  });
});

describe("reklama havolasi: /start sinov", () => {
  it("3 kunlik Premium taklifi va /api/sinov ga Mini App tugmasi", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start sinov"), d);
    expect(sent).toHaveLength(1);
    expect(sent[0].html).toContain("3 kunlik bepul Premium");
    const kb = (sent[0].opts as { reply_markup: { inline_keyboard: { web_app?: { url: string } }[][] } }).reply_markup.inline_keyboard;
    expect(kb[0][0].web_app?.url).toContain(encodeURIComponent("/api/sinov"));
  });
});

describe("botda Premium", () => {
  const info = { linked: true as const, plans: [{ code: "oy1", title: "1 oy", price_uzs: 29000 }, { code: "oy3", title: "3 oy", price_uzs: 59000 }], card: "9860 0000 0000 0001", holder: "Ism", until: null, pending: false };
  const cb = (data: string, from = 42) => ({ update_id: 2, callback_query: { id: "q", from: { id: from, first_name: "A" }, data, message: { message_id: 5, chat: { id: from, type: "private" } } } });

  it("/premium — Doyse tariflari (16.11): bugungi narx va Doyse havolalari; bog‘lanmagan bo‘lsa — kirish tugmasi", async () => {
    const { d, sent } = deps({ premiumInfo: async () => info });
    await handleUpdate(msg("/premium"), d);
    const kb = (sent[0].opts as { reply_markup: { inline_keyboard: { url?: string; text: string }[][] } }).reply_markup.inline_keyboard;
    expect(kb.flat().map((b) => b.url)).toEqual(["https://t.me/doyse_uz_bot?startapp=prem", "https://doyse.uz/#/narx"]);
    expect(sent[0].html).toContain("19 990 so‘m");
    expect(sent[0].html).toContain("odatiy narx <s>300 000</s>");
    expect(sent[0].html).not.toContain("29 000");
    const other = deps();
    await handleUpdate(msg("/premium"), other.d);
    expect(other.sent[0].html).toContain("avval platformaga kiring");
  });

  it("/premium — Dars guruhi a'zosiga Premium sotilmaydi, Dars to'lovi tugmasi", async () => {
    const { d, sent } = deps({ premiumInfo: async () => ({ ...info, plans: [], viaGroup: "Faqat A+ 1-GROUP" }) });
    await handleUpdate(msg("/premium"), d);
    expect(sent[0].html).toContain("Dars guruhi orqali");
    expect(JSON.stringify(sent[0].opts)).toContain("tolov%3D1");
  });

  it("tarif tanlanganda — karta va chek yuborish yo‘riqnomasi, tarif eslab qolinadi", async () => {
    const chosen: string[] = [];
    const { d } = deps({ premiumInfo: async () => info, setPayPlan: async (_t, c) => (chosen.push(c), true) });
    await handleUpdate(cb("pp:oy3"), d);
    expect(chosen).toEqual(["oy3"]);
    const calls = vi.mocked(d.api.call).mock.calls;
    const edit = calls.find(([m]) => m === "editMessageText");
    expect(String((edit?.[1] as { text: string }).text)).toContain("9860 0000 0000 0001");
  });

  it("/start premium (kanal tugmasi) — /premium kabi tariflar", async () => {
    const { d, sent } = deps({ premiumInfo: async () => info });
    await handleUpdate(msg("/start premium"), d);
    expect(JSON.stringify(sent[0].opts)).toContain("startapp=prem");
  });

  it("rasm kelganda — chek qabul qilinadi", async () => {
    const files: (string | null)[] = [];
    const { d, sent } = deps({ receiveReceipt: async (_t, f) => (files.push(f), { ok: true, title: "Sertifikatgacha", amount: 99000 }) });
    await handleUpdate({ update_id: 3, message: { message_id: 2, from: { id: 42 }, chat: { id: 42, type: "private" }, photo: [{ file_id: "small" }, { file_id: "big" }] } }, d);
    expect(files).toEqual(["big"]);
    expect(sent[0].html).toContain("Chek qabul qilindi");
    expect(sent[0].html).toContain("Sertifikatgacha · 99 000 so‘m");
  });

  it("ochiq kitob buyurtmasi bor — chek kitob operatoriga, Premium oqimiga emas", async () => {
    const premium = vi.fn(async () => ({ ok: true as const, title: "1 oy", amount: 29000 }));
    const receipt = vi.fn(async () => true);
    const { d, sent } = deps({ receiveReceipt: premium, book: { order: async () => ({ kind: "off" as const }), shipInfo: async () => false, receipt } });
    await handleUpdate({ update_id: 5, message: { message_id: 4, from: { id: 42 }, chat: { id: 42, type: "private" }, photo: [{ file_id: "kchek" }] } }, d);
    expect(receipt).toHaveBeenCalledWith({ id: 42 }, "kchek");
    expect(premium).not.toHaveBeenCalled();
    expect(sent[0].html).toContain("kitob buyurtmangiz");
  });

  it("kitob buyurtmasi yo'q — chek odatdagi Premium oqimiga", async () => {
    const premium = vi.fn(async () => ({ ok: true as const, title: "1 oy", amount: 29000 }));
    const { d, sent } = deps({ receiveReceipt: premium, book: { order: async () => ({ kind: "off" as const }), shipInfo: async () => false, receipt: async () => false } });
    await handleUpdate({ update_id: 6, message: { message_id: 5, from: { id: 42 }, chat: { id: 42, type: "private" }, photo: [{ file_id: "pchek" }] } }, d);
    expect(premium).toHaveBeenCalled();
    expect(sent[0].html).toContain("Chek qabul qilindi");
  });

  it("operator «✅» — kitob buyurtmasi tasdiqlanadi, tugmalar olinadi", async () => {
    const confirm = vi.fn(async () => "✓ Tasdiqlandi (Admin): Ikkala kitob — 90 000 so‘m.");
    const { d } = deps({ book: { order: async () => ({ kind: "off" as const }), shipInfo: async () => false, confirm } });
    vi.mocked(d.api.call).mockResolvedValue({});
    await handleUpdate({ update_id: 7, callback_query: { id: "c", from: { id: 7 }, data: "bk:ok:BK123", message: { message_id: 9, chat: { id: -100, type: "group" } } } }, d);
    expect(confirm).toHaveBeenCalledWith(7, "BK123");
    expect(vi.mocked(d.api.call).mock.calls.some(([m]) => m === "editMessageReplyMarkup")).toBe(true);
  });

  it("tarifsiz chek — saqlanadi va tarif so‘raladi; tarif tanlangach chek yuboriladi", async () => {
    let saved: string | null = null;
    const { d, sent } = deps({
      premiumInfo: async () => info,
      receiveReceipt: async (_t, f) => {
        if (f) return (saved = f), { ok: false, needPlan: true, message: "saqlandi" };
        return saved ? { ok: true, title: "1 oy", amount: 29000 } : { ok: false, message: "", noFile: true };
      },
    });
    await handleUpdate({ update_id: 4, message: { message_id: 3, from: { id: 42 }, chat: { id: 42, type: "private" }, photo: [{ file_id: "chek1" }] } }, d);
    expect(sent[0].html).toContain("Chek saqlandi");
    expect(JSON.stringify(sent[0].opts)).toContain("pp:oy1");
    await handleUpdate(cb("pp:oy1", 42), d);
    const edit = vi.mocked(d.api.call).mock.calls.find(([m]) => m === "editMessageText");
    expect(String((edit?.[1] as { text: string }).text)).toContain("Chek qabul qilindi");
  });

  it("to‘lov ko‘rsatmasida — chekni yuborish ogohlantirishi", () => {
    expect(payInstructions({ title: "1 oy", price_uzs: 29000 }, "8600", null)).toContain("Chekni albatta yuboring");
  });

  it("savol xatosi tugmalari — decideReport chaqiriladi", async () => {
    const calls: [number, number, boolean][] = [];
    const { d } = deps({ decideReport: async (a, r, ok) => (calls.push([a, r, ok]), "✅") });
    await handleUpdate(cb("ra:5", 7), d);
    await handleUpdate(cb("rr:6", 7), d);
    expect(calls).toEqual([[7, 5, true], [7, 6, false]]);
  });

  it("admin tugmasi — decidePayment chaqiriladi", async () => {
    const calls: [number, number, boolean][] = [];
    const { d } = deps({ decidePayment: async (a, p, ok) => (calls.push([a, p, ok]), "✅") });
    await handleUpdate(cb("pa:17", 7), d);
    await handleUpdate(cb("pr:18", 7), d);
    expect(calls).toEqual([[7, 17, true], [7, 18, false]]);
  });
});

describe("manba va referal", () => {
  it("parseStartArg", () => {
    expect(parseStartArg("")).toEqual({ source: "organic" });
    expect(parseStartArg("src_Reels_1")).toEqual({ source: "reels_1" });
    expect(parseStartArg("ref_ABC1234")).toEqual({ source: "ref", ref: "abc1234" });
    expect(parseStartArg("login_" + "x".repeat(32))).toEqual({ source: "sayt" });
    expect(parseStartArg("sinov")).toEqual({ source: "sinov" });
    expect(parseStartArg("ref_x")).toEqual({ source: "organic" });
    expect(parseStartArg("src_" + "a".repeat(40))).toEqual({ source: "organic" });
  });

  it("/start src_<kod> — manba yoziladi va bepul sinov taklifi", async () => {
    const { d, sent, starts } = deps();
    await handleUpdate(msg("/start src_k1"), d);
    expect(starts).toEqual([{ id: 42, source: "k1", ref: undefined }]);
    expect(sent[0].html).toContain("3 kunlik bepul Premium");
    expect(JSON.stringify(sent[0].opts)).toContain(encodeURIComponent("/api/sinov"));
  });

  it("kanal tugmasi maqsad bilan: format — to'g'ridan-to'g'ri sinov imtihoni, quizsiz; manba yoziladi", async () => {
    const { d, sent, starts } = deps();
    await handleUpdate(msg("/start src_kanal_format"), d);
    expect(starts).toEqual([{ id: 42, source: "kanal_format", ref: undefined }]);
    expect(sent).toHaveLength(1);
    expect(sent[0].html).toContain("formatidagi sinov");
    expect(JSON.stringify(sent[0].opts)).toContain(encodeURIComponent(`/api/sinov?keyin=${encodeURIComponent("/app/imtihon")}`));
    await handleUpdate(msg("/start src_kanal_xato"), d);
    expect(JSON.stringify(sent[1].opts)).toContain(encodeURIComponent(encodeURIComponent("/app/mashq")));
    await handleUpdate(msg("/start src_k1"), d);
    expect(sent[2].html).toContain("3 kunlik bepul Premium");
  });

  it("/start ref_<kod> — kim taklif qilgani (qochirilgan) va sinov taklifi; eski foydalanuvchiga oddiy salom", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start ref_abc1234", 7), d);
    expect(sent[0].html).toContain("Vali &lt;i&gt;");
    expect(sent[0].html).toContain("3 kunlik bepul Premium");
    await handleUpdate(msg("/start ref_zzz9999", 7), d);
    expect(sent[1].html).toContain("3 kunlik bepul Premium");
    expect(sent[1].html).not.toContain("taklif qildi");
  });

  it("recordStart xatosi botni to‘xtatmaydi", async () => {
    const { d, sent } = deps({ recordStart: async () => { throw new Error("db"); } });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await handleUpdate(msg("/start"), d);
    expect(sent[0].html).toContain("Hisobingiz bog‘landi");
    err.mockRestore();
  });

  it("/dost — havola, ulashish tugmasi; bog‘lanmagan — kirish", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/dost"), d);
    expect(sent[0].html).toContain("https://t.me/aplus_bot?startapp=ref_abc1234");
    expect(sent[0].html).toContain("ikkalangizga +7 kun");
    expect(JSON.stringify(sent[0].opts)).toContain("switch_inline_query");
    expect(JSON.stringify(sent[0].opts)).not.toContain("po:cash");
    await handleUpdate(msg("/dost", 7), d);
    expect(sent[1].html).toContain("avval platformaga kiring");
  });

  it("hamkor: 20% matni va mukofot turi tugmalari; oddiy foydalanuvchi tanlay olmaydi", async () => {
    const { d, sent, payouts } = deps({ botUsername: "partner" });
    await handleUpdate(msg("/dost"), d);
    expect(sent[0].html).toContain("har bir to‘lovidan 20%");
    expect(JSON.stringify(sent[0].opts)).toContain("po:cash");
    await handleUpdate({ update_id: 2, callback_query: { id: "q", from: { id: 42 }, data: "po:cash", message: { message_id: 5, chat: { id: 42, type: "private" } } } }, d);
    expect(payouts).toEqual(["cash"]);

    const other = deps();
    await handleUpdate({ update_id: 3, callback_query: { id: "q", from: { id: 42 }, data: "po:cash" } }, other.d);
    expect(other.payouts).toEqual([]);
    expect(other.d.api.call).toHaveBeenCalledWith("answerCallbackQuery", { callback_query_id: "q", text: "Faqat hamkorlar uchun" });
  });

  it("elchi: /dost’da taklif tugmasi, /elchi va tugma — hamkor bo‘ladi; bog‘lanmagan — kirish", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/dost"), d);
    expect(sent[0].html).toContain("Elchi</b> bo‘ling");
    expect(JSON.stringify(sent[0].opts)).toContain("elchi:");

    await handleUpdate({ update_id: 2, callback_query: { id: "q", from: { id: 42 }, data: "elchi:", message: { message_id: 5, chat: { id: 42, type: "private" } } } }, d);
    expect(sent[1].html).toContain("elchisisiz");
    expect(sent[1].html).toContain("har bir to‘lovidan 20%");
    expect(sent[1].html).toContain("+50 000 so‘m");
    expect(JSON.stringify(sent[1].opts)).toContain("po:cash");
    expect(JSON.stringify(sent[1].opts)).not.toContain("elchi:");

    await handleUpdate(msg("/elchi", 7), d);
    expect(sent[2].html).toContain("avval platformaga kiring");
  });

  it("kg: sovg‘a tugmasi — a’zo bo‘lmaganga avval kanal, a’zoga +3 kun (oyna-ogohlantirish)", async () => {
    const press = async (r: "notmember" | "bonus" | "member") => {
      const { d } = deps({ channelGift: async () => r });
      await handleUpdate({ update_id: 2, callback_query: { id: "q", from: { id: 42 }, data: "kg:", message: { message_id: 5, chat: { id: 42, type: "private" } } } }, d);
      return d.api.call;
    };
    const no = await press("notmember");
    expect(no).toHaveBeenCalledWith("answerCallbackQuery", { callback_query_id: "q", show_alert: true, text: CHANNEL_GIFT_TEXT.notmember });
    expect(no).not.toHaveBeenCalledWith("sendDocument", expect.anything());
    const yes = await press("bonus");
    expect(yes).toHaveBeenCalledWith("answerCallbackQuery", { callback_query_id: "q", show_alert: true, text: CHANNEL_GIFT_TEXT.bonus });
    expect(yes).toHaveBeenCalledWith("sendDocument", expect.objectContaining({ chat_id: 42, document: `${SITE}/sovga/30-hayotiy-kazus.pdf`, caption: CHANNEL_GIFTS_CAPTION }));
    expect(JSON.stringify(vi.mocked(yes).mock.calls)).toContain("startapp=diag");
    expect(CHANNEL_GIFT_TEXT.notmember).toContain("Avval kanalga a’zo bo‘ling");
    for (const t of Object.values(CHANNEL_GIFT_TEXT)) expect(t.length).toBeLessThanOrEqual(200);
  });

  it("mukofot xabarlari", () => {
    const base = { days: 3, amount_uzs: 0, status: "credited", referee_name: "Ali" };
    expect(referralNoticeTexts({ ...base, kind: "mock" }).referrer).toContain("+3 kun");
    const paid = referralNoticeTexts({ ...base, kind: "paid", days: 7 });
    expect(paid.referee).toContain("+7 kun");
    expect(referralNoticeTexts({ ...base, kind: "commission", days: 0, amount_uzs: 19800, status: "accrued" }).referrer).toContain("19 800 so‘m");
    expect(referralNoticeTexts({ ...base, kind: "mock", referee_name: "<b>" }).referrer).toContain("&lt;b&gt;");
  });
});

describe("chegirma", () => {
  it("asosiy narx katta bo‘lsa — foiz va eski narx; aks holda oddiy", async () => {
    const { planButtonText, payInstructions } = await import("@/lib/bot/handler");
    expect(planButtonText({ title: "1 oy", price_uzs: 29000, list_price_uzs: 49000 })).toBe("1 oy — 29 000 so‘m (−41%, asli 49 000 so‘m)");
    expect(planButtonText({ title: "1 oy", price_uzs: 49000, list_price_uzs: 49000 })).toBe("1 oy — 49 000 so‘m");
    expect(planButtonText({ title: "Sertifikatgacha", price_uzs: 99000 })).toBe("Sertifikatgacha — 99 000 so‘m");
    expect(payInstructions({ title: "3 oy", price_uzs: 59000, list_price_uzs: 129000 }, "8600", null)).toContain("<s>129 000 so‘m</s> <b>59 000 so‘m</b>");
  });
});

describe("bot tuzatishlari", () => {
  it("yangi foydalanuvchi /start — salom va namuna quiz savol", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start", 7), d);
    expect(sent[0].html).toContain("3 kunlik bepul Premium");
    expect(d.api.call).toHaveBeenCalledWith("sendPoll", expect.objectContaining({
      chat_id: 7, type: "quiz", correct_option_id: 0, options: [{ text: "1992" }, { text: "1995" }], explanation: "8-dekabr",
    }));
  });

  it("bog‘langan foydalanuvchi /start — qisqa, bitta platforma tugmasi, buyruqlar ro‘yxati yo‘q", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start"), d);
    expect(sent[0].html).not.toContain("/natija");
    // 16.11 audit: bitta asosiy tugma — platforma (kunlik test ichida)
    expect((sent[0].opts as { reply_markup: { inline_keyboard: unknown[] } }).reply_markup.inline_keyboard).toHaveLength(1);
    expect(JSON.stringify(sent[0].opts)).toContain(encodeURIComponent("/app"));
    expect(d.api.call).not.toHaveBeenCalledWith("sendPoll", expect.anything());
  });

  it("sinovdan foydalangan — qayta bepul taklif emas, Premium tugmasi", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start src_k1", 99), d);
    expect(sent[0].html).toContain("allaqachon foydalangansiz");
    expect(JSON.stringify(sent[0].opts)).toContain("pm:");
  });

  it("natija: C dan past — tushunarli yozuv", () => {
    const s = statsText({ found: true, name: "Ali", streak: 0, best: 0, today: 0, due: 0, answered: 5, last_mock: { grade: null, scaled: 38, at: "" } });
    expect(s).toContain("C dan past");
    expect(s).toContain("46 ball");
  });

  it("chegirma tugash sanasi tugmada", async () => {
    const { planButtonText } = await import("@/lib/bot/handler");
    expect(planButtonText({ title: "1 oy", price_uzs: 29000, list_price_uzs: 49000, sale_until: "2026-10-04T18:59:59Z" }))
      .toBe("1 oy — 29 000 so‘m (−41%, asli 49 000 so‘m, 4-oktabrgacha)");
  });
});

describe("elchi/do‘st havolalari", () => {
  it("/start elchi va /start dost — tegishli buyruqlarni ochadi", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start elchi", 7), d);
    await handleUpdate(msg("/start dost", 7), d);
    expect(sent[0].html).toContain("/elchi");
    expect(sent[1].html).toContain("/dost");
  });
});

let cardOn = false;
describe("inline ulashish", () => {
  it("rasmli kartochkalar, havola faqat tugmada", async () => {
    const { d } = deps();
    await handleUpdate({ update_id: 9, inline_query: { id: "iq", from: { id: 42 }, query: "" } }, d);
    const [method, params] = vi.mocked(d.api.call).mock.calls.at(-1)!;
    expect(method).toBe("answerInlineQuery");
    const results = (params as { results: { caption: string; reply_markup: { inline_keyboard: { url: string }[][] } }[] }).results;
    expect(results.length).toBe(3);
    expect(results[0].caption).not.toContain("ref_");
    expect(results[0].reply_markup.inline_keyboard[0][0].url).toContain("startapp=ref_abc1234");
  });

  it("«dost» so‘rovi (Mini App zaxirasi) — birinchi kartochka do‘stga −30%", async () => {
    const { d } = deps();
    await handleUpdate({ update_id: 11, inline_query: { id: "iq3", from: { id: 42 }, query: "dost" } }, d);
    const [, params] = vi.mocked(d.api.call).mock.calls.at(-1)!;
    const results = (params as { results: { id: string; caption: string; reply_markup: { inline_keyboard: { url: string }[][] } }[] }).results;
    expect(results.length).toBe(4);
    expect(results[0].id).toBe("dost");
    expect(results[0].caption).toContain("−30%");
    expect(results[0].reply_markup.inline_keyboard[0][0].url).toContain("startapp=ref_abc1234");
  });

  it("musobaqa natijasi bo‘lsa — birinchi kartochka shaxsiy natija rasmi", async () => {
    const { d } = deps();
    cardOn = true;
    await handleUpdate({ update_id: 10, inline_query: { id: "iq2", from: { id: 42 }, query: "natija" } }, d);
    cardOn = false;
    const [, params] = vi.mocked(d.api.call).mock.calls.at(-1)!;
    const results = (params as { results: { photo_url: string; caption: string }[] }).results;
    expect(results.length).toBe(4);
    expect(results[0].photo_url).toContain("/karta/11111111-2222-3333-4444-555555555555.png");
    expect(results[0].caption).toContain("3-o‘rin");
  });
});

describe("natija kartochkasi matnlari", () => {
  it("ism tozalanadi, izoh va oraliq post", async () => {
    const { cardName, cardCaption, interimText } = await import("@/lib/contest-card");
    expect(cardName("💓💓Mehrijamol Bobomurodova😍😍")).toBe("Mehrijamol Bobomurodova");
    expect(cardName("꧁❤•༆")).toBe("Ishtirokchi");
    expect(cardName("Мохира Чутбоева")).toBe("Мохира Чутбоева");
    const info = { attempt_id: "x", title: "SHANBA OQSHOMI", rank: 1, correct: 30, total: 45, participants: 27 };
    expect(cardCaption(info)).toContain("Tabriklaymiz — 1-o‘rin");
    expect(cardCaption({ ...info, rank: 12 })).toContain("Natijangiz: 12-o‘rin");
    const t = interimText({ title: "BATTLE", participants: 27, best: 24, total: 45, ends: "21:30", prize: true });
    expect(t).toContain("27 kishi");
    expect(t).toContain("1 oylik Premium");
    expect(t).not.toContain("tugatgan");
  });
});

describe("guruh buyruqlari", () => {
  const g = (text: string) => ({ update_id: 1, message: { message_id: 5, from: { id: 7, first_name: "Ali" }, chat: { id: -100, type: "supergroup" }, text } });
  it("/dars@bot → startapp tugma, ikkala xabar 1 daqiqada o'chadi; boshqa botga tegmaydi", async () => {
    const { d } = deps();
    const del: unknown[] = [];
    vi.mocked(d.api.call).mockResolvedValue({ message_id: 6 });
    d.deleteLater = async (...a) => void del.push(a);
    await handleUpdate(g("/dars@aplus_bot") as never, d);
    const [method, p] = vi.mocked(d.api.call).mock.calls[0] as [string, { reply_markup: { inline_keyboard: { url: string }[][] } }];
    expect(method).toBe("sendMessage");
    expect(p.reply_markup.inline_keyboard[0][0].url).toBe("https://t.me/aplus_bot?startapp=dars");
    expect(del).toEqual([[-100, [5, 6], 60_000]]);
    vi.mocked(d.api.call).mockClear();
    await handleUpdate(g("/dars@other_bot") as never, d);
    expect(vi.mocked(d.api.call).mock.calls.some(([m]) => m === "sendMessage")).toBe(false);
  });
});

describe("edited_message (GIPER)", () => {
  const edit = (text: string, type = "private") => ({ update_id: 2, edited_message: { from: { id: 42, first_name: "Ali" }, chat: { id: 42, type }, text } });
  it("tahrirlangan javob faqat GIPER baholashga boradi", async () => {
    const giper = vi.fn(async (_u: unknown, t: string) => (t.startsWith("G-07") ? "📝 G-07 natijangiz" : null));
    const { d, sent } = deps({ giper });
    await handleUpdate(edit("G-07\n1B 2C") as never, d);
    expect(sent.map((s) => s.html)).toEqual(["📝 G-07 natijangiz"]);
    await handleUpdate(edit("salom") as never, d);
    await handleUpdate(edit("G-07\n1B", "supergroup") as never, d);
    expect(sent).toHaveLength(1);
    expect(giper).toHaveBeenCalledTimes(2);
  });
});
