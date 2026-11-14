// RS_GUARD: React oqimining $RS bo'lagi kechiksa qayta urinadi, topilmasa xato otmay sanaydi
import { describe, expect, it, vi } from "vitest";
import { RS_GUARD } from "@/lib/head-scripts";

function setup() {
  const ids = new Set<string>();
  const win: Record<string, unknown> = {};
  const doc = { getElementById: (id: string) => (ids.has(id) ? { id } : null) };
  new Function("window", "document", "setTimeout", RS_GUARD)(win, doc, setTimeout);
  const calls: string[] = [];
  win.$RS = (a: string, b: string) => calls.push(`${a}>${b}`); // React o'z $RS ini shunday o'rnatadi
  return { ids, win, calls, rs: win.$RS as (a: string, b: string) => void };
}

describe("RS_GUARD", () => {
  it("ikkalasi ham bor — darhol bajaradi", () => {
    const { ids, calls, rs } = setup();
    ids.add("S:1").add("P:1");
    rs("S:1", "P:1");
    expect(calls).toEqual(["S:1>P:1"]);
  });
  it("joyi kechikib paydo bo'lsa — kutib bajaradi, xato yo'q", () => {
    vi.useFakeTimers();
    const { ids, calls, rs } = setup();
    ids.add("S:2");
    rs("S:2", "P:2");
    vi.advanceTimersByTime(300);
    expect(calls).toEqual([]);
    ids.add("P:2");
    vi.advanceTimersByTime(60);
    expect(calls).toEqual(["S:2>P:2"]);
    vi.useRealTimers();
  });
  it("2 s da topilmasa — sanaydi, xato otmaydi", () => {
    vi.useFakeTimers();
    const { win, calls, rs } = setup();
    expect(() => rs("S:3", "P:3")).not.toThrow();
    vi.advanceTimersByTime(2500);
    expect(calls).toEqual([]);
    expect(win.__rsLost).toBe(1);
    vi.useRealTimers();
  });
});
