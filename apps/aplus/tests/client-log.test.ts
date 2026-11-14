// 10.10: qotgan streaming ($RS) aniqlash — sahifa skeleti yoki Suspense fallback (data-skeleton) + joyiga qo'yilmagan bo'lak
import { describe, expect, it } from "vitest";
import { streamStuck } from "@/components/client-log";

const doc = (...present: string[]) => ({ querySelector: (s: string) => (present.some((p) => s.includes(p)) ? ({} as Element) : null) });

describe("streamStuck", () => {
  it("Suspense skeleti + kelgan, lekin qo'yilmagan bo'lak — qotgan", () => {
    expect(streamStuck(doc("[data-skeleton]", 'div[hidden][id^="S:"]'), true)).toBe(true);
  });
  it("skelet bor, bo'lak hali kelmagan — sekin, qayta yuklanmaydi", () => {
    expect(streamStuck(doc("[data-skeleton]"), true)).toBe(false);
  });
  it("skelet yo'q — qotmagan", () => {
    expect(streamStuck(doc('div[hidden][id^="S:"]'), true)).toBe(false);
  });
  it("$RS xatosidan keyin skeletning o'zi yetarli", () => {
    expect(streamStuck(doc('aria-label="Yuklanmoqda"'), false)).toBe(true);
  });
});
