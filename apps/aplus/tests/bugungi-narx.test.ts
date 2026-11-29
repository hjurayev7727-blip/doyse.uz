// «Bugungi narx» (16.11): Toshkent 23:59:59 gacha taymer, chegirma foizi, Doyse stats javobi va bot qatorlari.
import { describe, expect, it } from "vitest";
import { chegirma, hms, NARX_ZAXIRA, narxQatorlar, parseNarx, qolganSoniya } from "@/lib/bugungi-narx";

const t = (iso: string) => Date.parse(iso);

describe("taymer — Toshkent vaqti (UTC+5)", () => {
  it("yarim tunda 23:59:59 dan boshlanadi, 23:59:59 da 0", () => {
    expect(qolganSoniya(t("2026-11-15T19:00:00Z"))).toBe(86_399);   // Toshkent 00:00:00
    expect(qolganSoniya(t("2026-11-16T18:59:59Z"))).toBe(0);        // Toshkent 23:59:59
    expect(qolganSoniya(t("2026-11-16T19:00:00Z"))).toBe(86_399);   // keyingi kun — qaytadan
  });
  it("kun o'rtasida va soniya ichida (ms) to'g'ri", () => {
    expect(qolganSoniya(t("2026-11-16T07:00:00Z"))).toBe(11 * 3600 + 3599);   // Toshkent 12:00:00 → 11:59:59
    expect(qolganSoniya(t("2026-11-16T07:00:00.999Z"))).toBe(11 * 3600 + 3599);
  });
  it("HH:MM:SS", () => {
    expect(hms(0)).toBe("00:00:00");
    expect(hms(3725)).toBe("01:02:05");
    expect(hms(86_399)).toBe("23:59:59");
  });
});

describe("narxlar", () => {
  it("chegirma: Premium 80%, VIP 83%; odatiy yo'q — 0", () => {
    expect(chegirma(19990, 100000)).toBe(80);
    expect(chegirma(49990, 300000)).toBe(83);
    expect(chegirma(19990, 0)).toBe(0);
    expect(chegirma(19990, 19990)).toBe(0);
  });
  it("stats javobi: p dan olinadi; Premium yoki VIP yo'q / xato — zaxira", () => {
    expect(parseNarx({ ok: 1, p: { m: 19000, mw: 90000, y: 0, trial: 3, v: 45000, vw: 0 } })).toEqual({ m: 19000, mw: 90000, v: 45000, vw: 0 });
    expect(parseNarx({ ok: 1, p: { m: 19990, v: 0 } })).toEqual(NARX_ZAXIRA);
    expect(parseNarx(null)).toEqual(NARX_ZAXIRA);
    expect(parseNarx({ err: "srv" })).toEqual(NARX_ZAXIRA);
  });
  it("bot qatorlari: «odatiy narx» so'zi, odatiy 0 bo'lsa chizilgan narx yo'q", () => {
    const q = narxQatorlar(NARX_ZAXIRA);
    expect(q).toContain("Premium (oylik) — <b>19 990 so‘m</b> (odatiy narx <s>100 000</s>, −80%)");
    expect(q).toContain("VIP (30 kun) — <b>49 990 so‘m</b> (odatiy narx <s>300 000</s>, −83%)");
    expect(q).toContain("bugun 23:59 gacha");
    expect(narxQatorlar({ ...NARX_ZAXIRA, vw: 0 })).not.toContain("<s>300 000</s>");
  });
});
