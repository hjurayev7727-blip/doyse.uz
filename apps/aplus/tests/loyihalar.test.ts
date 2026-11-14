import { describe, expect, it } from "vitest";
import { profileCode, projectRows } from "@/lib/loyihalar";

describe("Mening loyihalarim", () => {
  it("Profil ID 6 xonali, HJ- bilan", () => {
    expect(profileCode(1283)).toBe("HJ-001283");
    expect(profileCode(1)).toBe("HJ-000001");
  });
  it("joriy ilova birinchi, havolasiz; boshqalar startapp=src_<joriy>", () => {
    const rows = projectRows({ profile_no: 5, apps: [{ app: "aplus", premium: false, until: null }, { app: "doyse", premium: true, until: null }] }, "ilmiy");
    expect(rows.map((r) => [r.app, r.status])).toEqual([["ilmiy", "here"], ["aplus", "joined"], ["doyse", "premium"]]);
    expect(rows[0].url).toBeNull();
    expect(rows[1].url).toBe("https://t.me/aplushuquq_bot?startapp=src_ilmiy");
  });
  it("hech qayerda yo'q loyiha — «Ochish»", () => {
    const rows = projectRows({ profile_no: null, apps: [] }, "aplus");
    expect(rows.map((r) => r.status)).toEqual(["here", "open", "open"]);
  });
  it("Premium muddati sanasi bilan", () => {
    const [r] = projectRows({ profile_no: 1, apps: [{ app: "aplus", premium: true, until: "2026-12-12T10:00:00Z" }] }, "aplus");
    expect(r.note).toMatch(/^Premium .*12.*gacha$/);
  });
});
