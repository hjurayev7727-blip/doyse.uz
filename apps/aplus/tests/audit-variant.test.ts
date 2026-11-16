// 16.11 audit: unlockVariant — avval tanga yechiladi, ochish qatori faqat muvaffaqiyatdan keyin (parallel startVariant bepul ochmasin).
import { beforeEach, describe, expect, it, vi } from "vitest";

const order: string[] = [];
let spendResult: unknown = { ok: 1, coin: 0, fz: 0, own: [] };

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(`REDIRECT ${u}`); } }));
vi.mock("@/lib/auth", () => ({
  requireUser: async () => ({ userId: "11111111-1111-1111-1111-111111111111", profile: { telegram_id: 5 }, supabase: { rpc: async () => ({ data: false }) } }),
}));
vi.mock("@/lib/doyse-wallet", async (orig) => ({
  ...(await orig<typeof import("@/lib/doyse-wallet")>()),
  spendCoins: async () => { order.push("spend"); return spendResult; },
}));
vi.mock("@/lib/supabase/server", () => {
  const q = (table: string) => {
    const b: Record<string, unknown> = {};
    for (const op of ["select", "eq"]) b[op] = () => b;
    b.maybeSingle = async () => ({ data: table === "mock_variants" ? { number: 3, is_free: false } : null });
    b.upsert = async () => { order.push(`upsert:${table}`); return { error: null }; };
    b.insert = async () => { order.push(`insert:${table}`); return { error: null }; };
    return b;
  };
  return { createSupabaseAdmin: () => ({ from: q }) };
});

const { unlockVariant } = await import("@/app/app/v8-actions");
const form = () => { const f = new FormData(); f.set("variant", "3"); return f; };

describe("unlockVariant", () => {
  beforeEach(() => { order.length = 0; });

  it("tanga yechildi — keyin qator yoziladi", async () => {
    spendResult = { ok: 1, coin: 10, fz: 0, own: [] };
    await expect(unlockVariant(form())).rejects.toThrow("REDIRECT /app/dokon?ok=variant&variant=3");
    expect(order).toEqual(["spend", "upsert:variant_unlocks"]);
  });

  it("tanga yetmadi — qator umuman yozilmaydi", async () => {
    spendResult = { err: "coins" };
    await expect(unlockVariant(form())).rejects.toThrow("REDIRECT /app/dokon?variant=3&xato=coins");
    expect(order).toEqual(["spend"]);
  });
});
