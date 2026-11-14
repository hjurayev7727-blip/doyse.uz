import { describe, expect, it } from "vitest";
import { day1Text, salesPrompt, type ReCtx } from "@/lib/reengage-text";
import { knowledgeText, SUPPORT_SYSTEM } from "@/lib/support";

const c: ReCtx = { name: "Sulton", days: 3, pct: 64, weak: "Qasd", examDays: 47, discount: null };

describe("AI sotuvchi", () => {
  it("1-kun shablon: ism, zaif mavzu, kunlar; «AI» va kafolat yo'q", () => {
    const t = day1Text(c);
    expect(t).toContain("Sulton");
    expect(t).toContain("Qasd");
    expect(t).toContain("47 kun");
    expect(t).not.toMatch(/\bAI\b|kafolat|qaytariladi/);
  });
  it("qoralama prompti chegirmani uydirmaydi, faktlarni beradi", () => {
    const p = salesPrompt(c);
    expect(p.user).toContain("Faol chegirma: yo'q");
    expect(p.user).toContain("64%");
    expect(salesPrompt({ ...c, discount: { code: "LIMIT20", pct: 20, until: "2026-10-15T18:00:00Z" } }).user).toContain("−20% (LIMIT20)");
    expect(p.system).toMatch(/o‘ylab topmang/);
  });
  it("yordam bilim bazasi: talaba faktlari va haqiqiy bo'sh o'rinlar", () => {
    const k = knowledgeText({ plans: [], dars: [], me: ["Tarif: bepul", "Eng zaif mavzu: Qasd (33%)"], seats: [{ name: "MAGIC", free: 3, month_uzs: 149000, exam_uzs: null }, { name: "SUPER", free: 0, month_uzs: 199000, exam_uzs: null }] });
    expect(k).toContain("TALABA HAQIDA");
    expect(k).toContain("Eng zaif mavzu: Qasd");
    expect(k).toContain("MAGIC: 3 ta bo‘sh o‘rin");
    expect(k).not.toContain("SUPER:");
    expect(SUPPORT_SYSTEM).toContain("«Qimmat»");
    expect(k + SUPPORT_SYSTEM).not.toContain("AI tushuntirish");
  });
});
