import { describe, expect, it } from "vitest";
import { bahorReja, type Oqim } from "@/lib/bahor";

const now = new Date("2026-12-20T10:00:00Z");
const ago = (d: number) => new Date(now.getTime() - d * 86400_000).toISOString();
const g = (id: number, d: number, members: number, open = 1): Oqim => ({ id, name: `A+ BAHOR · ${id}-oqim`, created_at: ago(d), accepts_requests: open, members });

describe("bahorReja", () => {
  it("oqim yo'q — yangisi ochiladi", () => expect(bahorReja([], now, {})).toEqual({ create: true }));
  it("yosh va bo'sh joy bor — tegilmaydi", () => expect(bahorReja([g(1, 3, 5)], now, {})).toEqual({ create: false }));
  it("15 kishi — yopiladi, yangisi", () => expect(bahorReja([g(1, 2, 15)], now, {})).toEqual({ close: 1, create: true }));
  it("7 kun o'tdi, 4 kishi — yopiladi", () => expect(bahorReja([g(1, 7.5, 4)], now, {})).toEqual({ close: 1, create: true }));
  it("7 kun, 2 kishi, oldingisi bor — qo'shiladi", () => expect(bahorReja([g(1, 14, 9, 0), g(2, 8, 2)], now, {})).toEqual({ merge: { from: 2, to: 1 }, create: true }));
  it("7 kun, 1 kishi, oldingisi yo'q — yopilib davom etadi", () => expect(bahorReja([g(1, 8, 1)], now, {})).toEqual({ close: 1, create: true }));
  it("7 kun, 0 kishi — ochiq qoladi", () => expect(bahorReja([g(1, 9, 0)], now, {})).toEqual({ create: false }));
});
