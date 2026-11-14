import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
// Ilmiy agent'dan ko'chirilgan Mini App yordamchilari (lib/miniapp.ts, lib/share-cards.ts) — sof funksiyalar.
import { describe, expect, it, vi } from "vitest";
import {
  backTarget,
  badgeCelebrationKey,
  choiceAttr,
  chromeColors,
  CLOUD_MAX_CHARS,
  cloudKey,
  contestCelebrationKey,
  decodeChoice,
  decodeTextDraft,
  draftKey,
  DRAFT_TTL_MS,
  encodeChoice,
  encodeTextDraft,
  isNestedPath,
  isRealMiniApp,
  mockCelebrationKey,
  normalizeHex,
  parentPath,
  paymentCelebrationKey,
  pickShareRoute,
  versionAtLeast,
} from "@/lib/miniapp";
import { contestResult, diagCaption, diagResult, plainText, referralResult, REFERRAL_CARD, SHARE_CARDS, shareCardResult } from "@/lib/share-cards";

const NOW = Date.parse("2026-10-09T12:00:00Z");

describe("versiya va Mini App", () => {
  it("versiyalarni raqam bo'yicha solishtiradi", () => {
    expect(versionAtLeast("8.0", "8.0")).toBe(true);
    expect(versionAtLeast("7.10", "7.2")).toBe(true);
    expect(versionAtLeast("7.2", "7.10")).toBe(false);
    expect(versionAtLeast("6.9", "8.0")).toBe(false);
    expect(versionAtLeast(undefined, "6.0")).toBe(false);
  });
  it("haqiqiy Mini App — initData yoki ma'lum platforma", () => {
    expect(isRealMiniApp(undefined)).toBe(false);
    expect(isRealMiniApp({ initData: "", platform: "unknown" })).toBe(false);
    expect(isRealMiniApp({ initData: "query_id=1", platform: "unknown" })).toBe(true);
    expect(isRealMiniApp({ initData: "", platform: "ios" })).toBe(true);
  });
});

describe("ranglar", () => {
  it("hex normallashtiriladi", () => {
    expect(normalizeHex(" #FFF ")).toBe("#ffffff");
    expect(normalizeHex("#0F2138")).toBe("#0f2138");
    expect(normalizeHex("rgb(1,2,3)")).toBeNull();
  });
  it("sarlavha/pastki panel — --card, fon — --bg; o'qib bo'lmasa — zaxira", () => {
    const vars: Record<string, string> = { "--card": " #ffffff", "--bg": "#f5f7fa" };
    expect(chromeColors("light", (n) => vars[n] ?? "")).toEqual({ header: "#ffffff", bg: "#f5f7fa", bottom: "#ffffff" });
    expect(chromeColors("dark", () => "")).toEqual({ header: "#0f2138", bg: "#0a1628", bottom: "#0f2138" });
  });
});

describe("BackButton yo'llari", () => {
  it("tab ildizlarida va tanishtiruvda yo'q, ichki sahifalarda bor", () => {
    for (const p of ["/app", "/app/", "/app/mashq", "/app/aplus", "/app/dars", "/app/profil", "/app/xush", "/kirish"]) expect(isNestedPath(p)).toBe(false);
    for (const p of ["/app/premium", "/app/musobaqa/3", "/app/mashq/s/abc", "/app/dars/oqish/5", "/app/imtihon?x=1"]) expect(isNestedPath(p)).toBe(true);
  });
  it("ota bo'lim", () => {
    expect(parentPath("/app/mashq/s/abc/natija")).toBe("/app/mashq");
    expect(parentPath("/app/imtihon/abc/natija")).toBe("/app/imtihon");
    expect(parentPath("/app/imtihon")).toBe("/app/mashq");
    expect(parentPath("/app/takrorlash")).toBe("/app/mashq");
    expect(parentPath("/app/musobaqa/7")).toBe("/app/musobaqa");
    expect(parentPath("/app/dars/quiz/2")).toBe("/app/dars");
    expect(parentPath("/app/premium")).toBe("/app");
  });
  it("natija sahifalari tarix bo'yicha emas — ota bo'limga (runner qayta yo'naltiradi)", () => {
    expect(backTarget("/app/premium", 3)).toEqual({ kind: "history" });
    expect(backTarget("/app/premium", 1)).toEqual({ kind: "push", href: "/app" });
    expect(backTarget("/app/mashq/s/abc/natija", 5)).toEqual({ kind: "push", href: "/app/mashq" });
    expect(backTarget("/app/musobaqa/12", 5)).toEqual({ kind: "push", href: "/app/musobaqa" });
  });
});

describe("konfetti kalitlari", () => {
  it("to'lov: 3 kun ichidagi eng so'nggi tasdiqlangan", () => {
    const day = 86_400_000;
    expect(paymentCelebrationKey([
      { id: 1, status: "paid", paid_at: new Date(NOW - 2 * day).toISOString() },
      { id: 2, status: "paid", paid_at: new Date(NOW - 3600_000).toISOString() },
      { id: 3, status: "pending", paid_at: null },
    ], NOW)).toBe("pay:2");
    expect(paymentCelebrationKey([{ id: 1, status: "paid", paid_at: new Date(NOW - 4 * day).toISOString() }], NOW)).toBeNull();
    expect(paymentCelebrationKey([], NOW)).toBeNull();
  });
  it("sinov: faqat A+ va A", () => {
    expect(mockCelebrationKey({ id: "a", grade: "A+", finished_at: "x" })).toBe("mock:a");
    expect(mockCelebrationKey({ id: "a", grade: "A", finished_at: "x" })).toBe("mock:a");
    expect(mockCelebrationKey({ id: "a", grade: "B+", finished_at: "x" })).toBeNull();
    expect(mockCelebrationKey({ id: "a", grade: "A", finished_at: null })).toBeNull();
  });
  it("nishon: 7 kun ichidagi eng yangisi; musobaqa: 1–3-o'rin", () => {
    expect(badgeCelebrationKey([
      { badge_code: "eski", earned_at: new Date(NOW - 10 * 86_400_000).toISOString() },
      { badge_code: "streak7", earned_at: new Date(NOW - 86_400_000).toISOString() },
      { badge_code: "mock_a_plus", earned_at: new Date(NOW - 3600_000).toISOString() },
    ], NOW)).toBe("badge:mock_a_plus");
    expect(badgeCelebrationKey([{ badge_code: "eski", earned_at: new Date(NOW - 10 * 86_400_000).toISOString() }], NOW)).toBeNull();
    expect(contestCelebrationKey(5, 3)).toBe("contest:5");
    expect(contestCelebrationKey(5, 4)).toBeNull();
    expect(contestCelebrationKey(5, null)).toBeNull();
  });
});

describe("bulut qoralamasi (Dars yozma javobi)", () => {
  it("kalit faqat ruxsat etilgan belgilar, 128 gacha", () => {
    const k = draftKey("11111111-2222-3333-4444-555555555555", 42);
    expect(k).toBe("yd_11111111-2222-3333-4444-555555555555_42");
    expect(cloudKey("a b", "c/d")).toBe("ab_cd");
    expect(cloudKey("x".repeat(200)).length).toBe(128);
  });
  it("saqlash va o'qish, 7 kunlik muddat", () => {
    const raw = encodeTextDraft("Javobim: 12-modda", NOW);
    expect(decodeTextDraft(raw, NOW + 1000)).toBe("Javobim: 12-modda");
    expect(decodeTextDraft(raw, NOW + DRAFT_TTL_MS + 1)).toBeNull();
    expect(decodeTextDraft("buzilgan", NOW)).toBeNull();
    expect(decodeTextDraft(JSON.stringify({ v: 1, t: "", exp: NOW + 10 }), NOW)).toBeNull();
  });
  it("uzun va ko'p qochiriladigan matn ham 4096 belgidan oshmaydi", () => {
    for (const text of ["a".repeat(10_000), '"\\\n'.repeat(3000)]) {
      const raw = encodeTextDraft(text, NOW);
      expect(raw.length).toBeLessThan(CLOUD_MAX_CHARS);
      expect(decodeTextDraft(raw, NOW)?.length).toBeGreaterThan(100);
    }
  });
});

describe("oxirgi mashq tanlovi", () => {
  it("mavzu va rejim saqlanadi, noto'g'risi rad etiladi", () => {
    const t = decodeChoice(encodeChoice({ k: "topic", slug: "modul-1-jk", title: "Jinoyat kodeksi", at: NOW }), NOW);
    expect(t).toEqual({ k: "topic", slug: "modul-1-jk", title: "Jinoyat kodeksi", at: NOW });
    expect(decodeChoice(encodeChoice({ k: "mode", mode: "blitz", title: "Blits", at: NOW }), NOW)?.k).toBe("mode");
    expect(decodeChoice(JSON.stringify({ k: "mode", mode: "hack", title: "x", at: NOW }), NOW)).toBeNull();
    expect(decodeChoice(JSON.stringify({ k: "topic", slug: "../x", title: "x", at: NOW }), NOW)).toBeNull();
    expect(decodeChoice(encodeChoice({ k: "mode", mode: "daily", title: "Kunlik", at: NOW - 61 * 86_400_000 }), NOW)).toBeNull();
    expect(decodeChoice("{", NOW)).toBeNull();
  });
  it("forma atributi + vaqt → tanlov", () => {
    const attr = choiceAttr({ k: "mode", mode: "smart", title: "Aqlli mashq" });
    expect(decodeChoice(JSON.stringify({ ...JSON.parse(attr), at: NOW }), NOW)).toEqual({ k: "mode", mode: "smart", title: "Aqlli mashq", at: NOW });
  });
});

describe("ulashish yo'li", () => {
  const app = { version: "8.0", shareMessage: () => {}, switchInlineQuery: () => {}, openTelegramLink: () => {} };
  it("tayyor xabar → inline → t.me/share → navigator.share → oyna", () => {
    expect(pickShareRoute({ app, preparedId: "p1", inline: true, hasNavigatorShare: false })).toBe("shareMessage");
    expect(pickShareRoute({ app: { ...app, version: "7.10" }, preparedId: "p1", inline: true, hasNavigatorShare: false })).toBe("inline");
    expect(pickShareRoute({ app, preparedId: null, inline: false, hasNavigatorShare: false })).toBe("telegramLink");
    expect(pickShareRoute({ app: undefined, preparedId: "p1", inline: true, hasNavigatorShare: true })).toBe("native");
    expect(pickShareRoute({ app: undefined, preparedId: null, inline: true, hasNavigatorShare: false })).toBe("window");
  });
});

describe("ulashish kartochkalari (inline va shareMessage — bitta natija)", () => {
  const SITE = "https://aplus.test";
  const LINK = "https://t.me/aplushuquq_bot?startapp=ref_abc1234";
  it("musobaqa: shaxsiy PNG, havola faqat tugmada", () => {
    const r = contestResult({ attempt_id: "11111111-2222-3333-4444-555555555555", title: "Shanba", rank: 2, correct: 30, total: 45, participants: 20 }, SITE, LINK) as {
      type: string; photo_url: string; caption: string; reply_markup: { inline_keyboard: { url: string }[][] };
    };
    expect(r.type).toBe("photo");
    expect(r.photo_url).toBe(`${SITE}/karta/11111111-2222-3333-4444-555555555555.png`);
    expect(r.caption).toContain("2-o‘rin");
    expect(r.caption).not.toContain("startapp");
    expect(r.reply_markup.inline_keyboard[0][0].url).toBe(LINK);
  });
  it("diagnostika va do‘stga −30%", () => {
    const d = diagResult({ attempt_id: "abcdef12-0000", correct: 9, total: 12 }, SITE, LINK) as { id: string; caption: string };
    expect(d.id).toBe("diag_abcdef12");
    expect(d.caption).toContain("9 / 12");
    expect(diagCaption({ attempt_id: "x", correct: 9, total: 12 })).toContain("75%");
    const f = referralResult(SITE, LINK) as { caption: string; reply_markup: { inline_keyboard: { text: string; url: string }[][] } };
    expect(f.caption).toContain("−30%");
    expect(f.reply_markup.inline_keyboard[0][0]).toEqual({ text: REFERRAL_CARD.button, url: LINK });
    expect((shareCardResult(SHARE_CARDS[0], SITE, LINK) as { photo_url: string }).photo_url).toBe(`${SITE}/share/sinov.jpg`);
  });
  it("oddiy matn zaxirasi teglarsiz", () => {
    expect(plainText("Men <b>1-o‘rin</b> &amp; 30 👇")).toBe("Men 1-o‘rin & 30");
  });
});

describe("Telegram ona tugmasi", () => {
  // 06.11: ba'zi mijozlarda MainButton chiqmadi, talabalar javob bera olmadi; asosiy harakat faqat sahifa tugmasi bo'lsin
  it("ilova kodida MainButton ishlatilmaydi", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    const used = files.filter((f) => /\.MainButton\b|useMainButton\(/.test(readFileSync(join("src", f), "utf8")));
    expect(used).toEqual([]);
  });

  // 06.11: native <select> Telegram Android WebView'da ochilmaydi; o'rniga SheetSelect
  it("ilova kodida native select teg yo'q", () => {
    const files = (readdirSync("src", { recursive: true }) as string[])
      .filter((f) => f.endsWith(".tsx") && !f.startsWith(join("app", "dev")) && !f.endsWith("sheet-select.tsx"));
    const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const used = files.filter((f) => /<select\b/.test(noComments(readFileSync(join("src", f), "utf8"))));
    expect(used).toEqual([]);
  });
});
