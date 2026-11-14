import { describe, expect, it } from "vitest";
import { readiness } from "@/lib/readiness";
import { shouldNudge } from "@/components/v7/premium-nudge";

describe("readiness", () => {
  it("20 tadan kam javob — null", () => {
    expect(readiness([{ title: "a", answered: 19, correct: 19 }])).toBeNull();
  });
  it("aniqlik, taxminiy ball va keyingi daraja", () => {
    const r = readiness([{ title: "a", answered: 50, correct: 32 }, { title: "b", answered: 50, correct: 32 }])!;
    expect(r.pct).toBe(64);
    expect(r.score).toBe(48);
    expect(r.grade).toBe("C");
    expect(r.next).toEqual({ label: "B+", gap: 12 });
    expect(readiness([{ title: "a", answered: 100, correct: 99 }])!.next).toBeNull();
  });
});

class Mem implements Storage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe("shouldNudge", () => {
  it("kuniga bir marta, sessiyada bitta oyna", () => {
    const ls = new Mem();
    expect(shouldNudge("limit", ls, new Mem())).toBe(true);
    expect(shouldNudge("limit", ls, new Mem())).toBe(false); // shu kun yana — yo'q
    const ss = new Mem();
    expect(shouldNudge("good", ls, ss)).toBe(true);
    expect(shouldNudge("limit", new Mem(), ss)).toBe(false); // shu sessiyada avto oyna bo'lgan
  });
  it("3-ochilishda bir marta", () => {
    const ls = new Mem();
    expect(shouldNudge("open3", ls, new Mem())).toBe(false);
    expect(shouldNudge("open3", ls, new Mem())).toBe(false);
    expect(shouldNudge("open3", ls, new Mem())).toBe(true);
    expect(shouldNudge("open3", ls, new Mem())).toBe(false);
  });
  it("yakshanba 18–20 dan tashqari — yo'q", () => {
    expect(shouldNudge("sunday", new Mem(), new Mem(), new Date("2026-10-18T19:00:00+05:00"))).toBe(true);
    expect(shouldNudge("sunday", new Mem(), new Mem(), new Date("2026-10-18T12:00:00+05:00"))).toBe(false);
    expect(shouldNudge("sunday", new Mem(), new Mem(), new Date("2026-10-17T19:00:00+05:00"))).toBe(false);
  });
});
