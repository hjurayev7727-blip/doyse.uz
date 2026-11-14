// v6g sof yordamchilari: seriya haftaligi, liga zonalari, e'lon amallari (faqat Mini App), LOW sinf aniqlash.
import { describe, expect, it } from "vitest";
import { weekStrip } from "@/lib/week";
import { toPromote, untilReset, zoneOf } from "@/lib/league";
import { resolveAction } from "@/lib/news";
import { isLowClassUA } from "@/lib/head-scripts";

describe("weekStrip", () => {
  // 2026-10-09 — juma (Toshkent)
  const fri = new Date("2026-10-09T10:00:00+05:00");
  it("4 kunlik seriya (Du–Pa), bugun hali yo'q — Ju «t»", () => {
    expect(weekStrip(4, "2026-10-08", fri)).toEqual(["y", "y", "y", "y", "t", "", ""]);
  });
  it("bugun ham faol — Ju «y»", () => {
    expect(weekStrip(5, "2026-10-09", fri)).toEqual(["y", "y", "y", "y", "y", "", ""]);
  });
  it("seriya yo'q", () => {
    expect(weekStrip(0, null, fri)).toEqual(["", "", "", "", "t", "", ""]);
  });
});

describe("liga", () => {
  it("zonalar: top 3 ↑, oxirgi 3 ↓ (Bronzada tushish yo'q, A+ ligasida ko'tarilish yo'q)", () => {
    expect([1, 3, 4, 7, 8, 10].map((r) => zoneOf(r, 10, 1))).toEqual(["u", "u", "", "", "d", "d"]);
    expect(zoneOf(10, 10, 0)).toBe("");
    expect(zoneOf(1, 10, 3)).toBe("");
    expect(zoneOf(3, 3, 1)).toBe("u"); // kichik guruhda tushish zonasi yo'q
  });
  it("ko'tarilishgacha javoblar", () => {
    const rows = [168, 161, 155, 142].map((score, i) => ({ rank: i + 1, name: String(i), score, isMe: i === 3 }));
    expect(toPromote(rows)).toBe(14);
    expect(toPromote(rows.map((r) => ({ ...r, isMe: r.rank === 2 })))).toBe(0);
  });
  it("yangilanishgacha — keyingi dushanba 00:00 (Toshkent)", () => {
    expect(untilReset(Date.parse("2026-10-09T09:41:00+05:00"))).toBe("2 kun 14 soat");
    expect(untilReset(Date.parse("2026-10-11T23:30:00+05:00"))).toBe("0 soat");
  });
});

describe("e'lon amali", () => {
  it("ilova yo'li, o'z Mini App'i va hamkor bot — Telegram ichida; sayt havolasi rad etiladi", () => {
    expect(resolveAction("/app/imtihon")).toEqual({ href: "/app/imtihon" });
    expect(resolveAction("startapp=musobaqa")).toEqual({ href: "/app/musobaqa" });
    expect(resolveAction("tg:doyse_uz_bot?startapp=src_aplus")).toEqual({ tg: "https://t.me/doyse_uz_bot?startapp=src_aplus" });
    expect(resolveAction("tg:ilmiyagentbot")).toEqual({ tg: "https://t.me/ilmiyagentbot?startapp" });
    expect(resolveAction("https://doyse.uz")).toBeNull();
    expect(resolveAction("startapp=nomalum")).toBeNull();
  });
});

describe("lite", () => {
  it("Telegram Android LOW sinfi", () => {
    expect(isLowClassUA("Mozilla/5.0 (Linux; Android 10) Telegram-Android/11.2.3 (Samsung SM-A105F; Android 10; SDK 29; LOW)")).toBe(true);
    expect(isLowClassUA("Mozilla/5.0 (Linux; Android 14) Telegram-Android/11.2.3 (Google Pixel 8; Android 14; SDK 34; HIGH)")).toBe(false);
  });
});
