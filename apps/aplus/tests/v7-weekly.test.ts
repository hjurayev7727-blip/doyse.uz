import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { weeklyMessage, type WeeklyData } from "@/lib/weekly-text";
import { weekStartOf, weeklyWindow } from "@/lib/weekly";

const d: WeeklyData = {
  headline: "Hafta yaxshi o‘tdi", score: 48, next: { label: "B+", gap: 12 },
  weak: [{ title: "Qasd", pct: 33, why: "" }, { title: "Jazo", pct: 41, why: "" }], strong: [], plan: [],
};

describe("haftalik tahlil", () => {
  it("bepulda faqat 1-zaif mavzu, Premiumda hammasi va toj", () => {
    const free = weeklyMessage("Sulton", d, false);
    expect(free).toContain("Qasd");
    expect(free).not.toContain("Jazo");
    expect(free).toContain("Premium’da");
    expect(free).not.toMatch(/\bAI\b/);
    const pro = weeklyMessage("Sulton", d, true);
    expect(pro).toContain("Jazo");
    expect(pro).toContain("👑");
  });
  it("hafta boshi — dushanba, oyna — yakshanba 20–22 (Toshkent)", () => {
    expect(weekStartOf(new Date("2026-10-18T20:30:00+05:00"))).toBe("2026-10-12");
    expect(weeklyWindow(new Date("2026-10-18T20:30:00+05:00"))).toBe(true);
    expect(weeklyWindow(new Date("2026-10-18T22:30:00+05:00"))).toBe(false);
    expect(weeklyWindow(new Date("2026-10-17T20:30:00+05:00"))).toBe(false);
  });
});
