// Guruh postlari: ketma-ket kunlar bir xil matn olmasin (16-poll 04.11)
import { describe, expect, it } from "vitest";
import { LAZY_BODY, LAZY_HEAD, MORNING_GREET, QUIZ_HEAD, QUIZ_LOW, QUIZ_NOBODY_TOP, daysLeft, pick } from "@/lib/guruh-matn";

const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 86400_000).toISOString().slice(0, 10));

describe("pick", () => {
  it("ro'yxat uzunligicha ketma-ket kunda takror yo'q", () => {
    for (const list of [MORNING_GREET, LAZY_HEAD, LAZY_BODY(30), QUIZ_HEAD, QUIZ_LOW("X"), QUIZ_NOBODY_TOP(12, 20)]) {
      const got = days("2026-11-04", list.length).map((d) => pick(`${d}lh`, list));
      expect(new Set(got).size).toBe(list.length);
    }
  });
  it("eski xato: 04.11 va 13.11 endi bir xil emas", () => {
    expect(pick("2026-11-04", LAZY_HEAD)).not.toBe(pick("2026-11-13", LAZY_HEAD));
  });
  it("sanasiz kalit ham ishlaydi", () => {
    expect(LAZY_HEAD).toContain(pick("quiz sarlavha", LAZY_HEAD));
  });
});

describe("daysLeft", () => {
  it("imtihon 23.12", () => {
    expect(daysLeft("2026-11-04")).toBe(49);
    expect(daysLeft("2026-12-23")).toBe(0);
  });
});

describe("taskPostsOn", () => {
  it("GIPER (8) ga vazifa posti chiqmaydi, boshqalarga chiqadi", async () => {
    const { taskPostsOn } = await import("@/lib/guruh");
    expect(taskPostsOn(8)).toBe(false);
    expect(taskPostsOn(1)).toBe(true);
  });
});
