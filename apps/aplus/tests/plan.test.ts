import { describe, expect, it } from "vitest";
import { buildTodayPlan, DAILY_TARGET, prepProgress, type PlanInput } from "@/lib/plan";

const base: PlanInput = {
  premium: false,
  diagnosticDone: true,
  reviewDue: 0,
  usedToday: 0,
  dailyDone: false,
  weakestTitle: "Saylov kodeksi",
  lastMockAt: null,
  nextVariant: 1,
  now: new Date("2026-10-01T10:00:00+05:00"),
};

describe("buildTodayPlan", () => {
  it("yangi foydalanuvchi: diagnostika birinchi, ko'pi bilan 4 qadam", () => {
    const p = buildTodayPlan({ ...base, diagnosticDone: false, reviewDue: 5 });
    expect(p.steps.map((s) => s.key)).toEqual(["diagnostic", "smart", "review", "daily"]);
  });

  it("aqlli mashq: zaif mavzu nomi va qolgan savollar; maqsad tarifga bog'liq", () => {
    const p = buildTodayPlan({ ...base, usedToday: 8 });
    const smart = p.steps.find((s) => s.key === "smart")!;
    expect(smart.title).toBe("Saylov kodeksi");
    expect(smart.detail).toContain(`yana ${DAILY_TARGET.free - 8} ta`);
    expect(p.progress).toBe(40);
    expect(buildTodayPlan({ ...base, premium: true }).target).toBe(DAILY_TARGET.premium);
  });

  it("bajarilgan qadamlar pastga tushadi", () => {
    const p = buildTodayPlan({ ...base, usedToday: 20, dailyDone: true, lastMockAt: "2026-09-30T10:00:00+05:00" });
    expect(p.steps.every((s) => s.done)).toBe(true);
    const q = buildTodayPlan({ ...base, usedToday: 20 });
    expect(q.steps.at(-1)!.key).toBe("smart");
    expect(q.steps[0].key).toBe("daily");
  });

  it("haftalik sinov: 7 kundan ko'p o'tgan bo'lsa — navbatdagi variant; bepulda variant qolmasa — ko'rsatilmaydi", () => {
    expect(buildTodayPlan({ ...base, lastMockAt: "2026-09-20T10:00:00+05:00" }).steps.some((s) => s.key === "variant" && s.variant === 1)).toBe(true);
    expect(buildTodayPlan({ ...base, lastMockAt: "2026-09-28T10:00:00+05:00" }).steps.some((s) => s.key === "variant")).toBe(false);
    expect(buildTodayPlan({ ...base, nextVariant: null }).steps.some((s) => s.key === "variant" || s.key === "random_mock")).toBe(false);
    expect(buildTodayPlan({ ...base, premium: true, nextVariant: null }).steps.some((s) => s.key === "random_mock")).toBe(true);
  });
});

describe("prepProgress", () => {
  it("ro'yxatdan o'tgandan imtihongacha oraliqdagi ulush", () => {
    expect(prepProgress("2026-12-01T00:00:00+05:00", new Date("2026-11-01T00:00:00+05:00"))).toBe(0);
    expect(prepProgress("2026-10-01T00:00:00+05:00", new Date("2027-01-01T00:00:00+05:00"))).toBe(100);
    const mid = prepProgress("2026-10-01T00:00:00+05:00", new Date("2026-11-11T12:00:00+05:00"));
    expect(mid).toBeGreaterThan(40);
    expect(mid).toBeLessThan(60);
  });
});
