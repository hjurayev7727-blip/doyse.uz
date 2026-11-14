// monorepo testi (scripts/aplus-ustiga dan ko'chiriladi): DOYSE yuboradigan HAR amalga A+ route'i ishlov beradimi.
// 14.11: DOYSE 8 ta amal yuborgan, A+ prod esa ularni bilmagan — javob {err:"action"} edi. Ro'yxat — packages/api (APLUS_ACTIONS).
import { APLUS_ACTIONS } from "@doyse/api";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

// Soxta Supabase: har zanjir {data: [], error: null}; bitta qator so'ralsa — profil qatori; rpc — {data: null}.
const ROW = { id: "00000000-0000-4000-8000-000000000001", full_name: "Sinov", streak_days: 0, last_active_on: null, diagnostic_at: null };
function chain(): unknown {
  const res = { data: [], error: null };
  return new Proxy(function () {}, {
    get(_, k) {
      if (k === "then") return (ok: (v: unknown) => unknown) => Promise.resolve(res).then(ok);
      if (k === "maybeSingle" || k === "single") return () => Promise.resolve({ data: ROW, error: null });
      if (k === "rpc") return () => Promise.resolve({ data: null, error: null });
      return chain;
    },
    apply: () => chain(),
  });
}
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => chain(), createSupabaseServer: () => chain() }));

const SECRET = "s".repeat(40);
beforeAll(() => vi.stubEnv("DOYSE_SSO_SECRET", SECRET));

async function call(a: string) {
  const { POST } = await import("@/app/api/doyse/route");
  const req = new NextRequest("https://aplus.test/api/doyse", {
    method: "POST", headers: { "x-doyse-secret": SECRET, "content-type": "application/json" },
    body: JSON.stringify({ tg: 777, name: "Sinov", a, doyse_premium: false }),
  });
  try {
    const r = await POST(req);
    return { status: r.status, body: ((await r.json()) ?? {}) as Record<string, unknown> };   // ba'zi amallar null qaytaradi (masalan, blitz.start)
  } catch (e) {
    // soxta baza ichida yiqilish — amal o'z ishlovchisiga yetgan (ro'yxatdan o'tgan), shu test uchun yetarli
    return { status: 0, body: { thrown: String(e) } };
  }
}

describe("/api/doyse — DOYSE amallari ro'yxati (packages/api)", () => {
  it("nazorat: ro'yxatda yo'q amal — {err:'action'}; groups.open — ishlaydi", async () => {
    expect((await call("yoq.amal")).body).toEqual({ err: "action" });
    expect((await call("groups.open")).body).toEqual({ ok: 1, list: [] });
  });
  it.each(APLUS_ACTIONS.map((a) => [a]))("%s — {err:'action'} qaytarmaydi", async (a) => {
    const r = await call(a);
    expect(r.body.err).not.toBe("action");
  });
});
