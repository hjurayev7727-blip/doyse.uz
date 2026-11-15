// admin.doyse.uz v2 o'qishlari: r.daily (14 kunlik tushum, Toshkent kuni) va r.receipt (chek havolasi)
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/app/admin/_ui/data", () => ({ adminCounts: async () => ({}) }));
vi.mock("@/app/admin/guruhlar/form-data", () => ({ groupFormData: async () => ({ common: [] }) }));
vi.mock("@/app/admin/guruhlar/load", () => ({ loadGroups: async () => [] }));
vi.mock("@/app/admin/guruhlar/report", () => ({ groupReport: async () => ({}) }));
vi.mock("@/lib/payments", () => ({ receiptSignedUrl: async (p: string) => `https://imzo/${p}` }));

const day = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
function sb(rows: unknown, one?: unknown) {
  const q: Record<string, unknown> = {};
  for (const k of ["select", "eq", "gte", "limit"]) q[k] = () => q;
  q.then = (r: (v: unknown) => void) => r({ data: rows, error: null });
  q.maybeSingle = async () => ({ data: one ?? null, error: null });
  return { from: () => q } as never;
}

describe("A+ admin o'qishlari (v2)", async () => {
  const { READS } = await import("@/app/api/admin/[amal]/reads");
  const ctx = {} as never;
  it("r.daily: 14 kun, bugun oxirida, kunlar bo'yicha yig'indi", async () => {
    const now = Date.now();
    const r = (await READS["r.daily"]!(sb([{ amount_uzs: 99000, paid_at: new Date(now).toISOString() }, { amount_uzs: 1000, paid_at: new Date(now).toISOString() },
      { amount_uzs: 5, paid_at: new Date(now - 864e5).toISOString() }]), {}, ctx)) as { rev14: { d: string; s: number }[] };
    expect(r.rev14).toHaveLength(14);
    expect(r.rev14[13]).toEqual({ d: day(now), s: 100000 });
    expect(r.rev14[12]!.s).toBe(5);
  });
  it("r.receipt: yo'li bor — imzolangan havola, yo'q — null", async () => {
    expect(await READS["r.receipt"]!(sb([], { receipt_path: "u/1.pdf" }), { id: 1 }, ctx)).toEqual({ url: "https://imzo/u/1.pdf", pdf: true });
    expect(await READS["r.receipt"]!(sb([], null), { id: 2 }, ctx)).toEqual({ url: null, pdf: false });
  });
});
