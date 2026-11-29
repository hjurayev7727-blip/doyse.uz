// 16.11 audit: settleDuel (poyga, server vaqti, tanga faqat berilsa), earnCoins (kunlik chegara, «+N» faqat muvaffaqiyatda),
// unlockVariant (avval tanga, keyin ochish), bot xabari me'yori (jim soat, ko'prik, zaxira hisob).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Call = { table: string; op: string; args: unknown[] };
const calls: Call[] = [];
let handler: (table: string, ops: { op: string; args: unknown[] }[]) => unknown = () => null;
const rpc = vi.fn(async (...a: [string, unknown?]): Promise<{ data: unknown; error: unknown }> => (void a, { data: null, error: null }));

/** Supabase so'rov quruvchisining soddalashtirilgan nusxasi: zanjir yoziladi, oxirida handler javob beradi */
function builder(table: string) {
  const ops: { op: string; args: unknown[] }[] = [];
  const done = async () => ({ data: handler(table, ops), error: null });
  const b: Record<string, unknown> = {};
  for (const op of ["select", "update", "insert", "upsert", "delete", "eq", "or", "in", "is", "gte", "gt", "lt", "limit", "order", "match", "not", "neq", "returns", "like"]) {
    b[op] = (...args: unknown[]) => { ops.push({ op, args }); calls.push({ table, op, args }); return b; };
  }
  b.maybeSingle = done; b.single = done;
  b.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => done().then(res, rej);
  return b;
}
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => ({ from: builder, rpc }), createSupabase: async () => ({ from: builder, rpc }) }));

beforeEach(() => { calls.length = 0; rpc.mockClear(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("settleDuel", async () => {
  const { settleDuel } = await import("@/lib/social");
  const C = "c0000000-0000-0000-0000-000000000000", O = "d0000000-0000-0000-0000-000000000000";
  const duel = { id: "e0000000-0000-0000-0000-000000000000", creator: C, opponent: O, c_attempt: "ca", o_attempt: "oa" };

  it("ikkinchi tugatgan: update…returning raqib natijasini ham ko'radi — g'olibga tanga, birinchisiga xabar; vaqt serverdan", async () => {
    handler = (t, ops) => {
      if (t === "attempts") return { correct_count: 7, started_at: "2026-11-16T10:00:00Z", finished_at: "2026-11-16T10:05:00Z" };
      if (t === "duels" && ops.some((o) => o.op === "eq" && o.args[0] === "o_attempt")) {
        const set = ops.find((o) => o.op === "update")!.args[0] as Record<string, number>;
        return { ...duel, c_correct: 7, c_ms: 400_000, ...set };   // raqib (yaratuvchi) avval yozgan
      }
      if (t === "profiles") return { telegram_id: 55 };
      return null;
    };
    const give = vi.fn(async () => 10);
    const notify = vi.fn(async () => null);
    await settleDuel("oa", give, notify);
    const upd = calls.find((c) => c.table === "duels" && c.op === "update" && (c.args[0] as Record<string, unknown>).o_ms != null)!;
    expect(upd.args[0]).toEqual({ o_correct: 7, o_ms: 300_000 });   // 5 daqiqa — mijozning time_ms emas
    expect(give).toHaveBeenCalledWith(55, 10, `duel_${duel.id.replace(/-/g, "")}`, O);   // teng to'g'ri, O tezroq
    expect(notify).toHaveBeenCalledWith(C, expect.stringContaining("raqib yutdi"), `/app/duel/${duel.id}`);
    expect(calls.some((c) => c.table === "duels" && c.op === "update" && (c.args[0] as Record<string, unknown>).coin_paid === true)).toBe(true);
  });

  it("tanga berilmasa (0) — coin_paid yozilmaydi; birinchi tugatgan — hech kimga xabar yo'q", async () => {
    handler = (t, ops) => {
      if (t === "attempts") return { correct_count: 9, started_at: "2026-11-16T10:00:00Z", finished_at: "2026-11-16T10:01:00Z" };
      if (t === "duels" && ops.some((o) => o.op === "eq" && o.args[0] === "c_attempt")) return { ...duel, c_correct: 9, c_ms: 60_000, o_correct: 3, o_ms: 1 };
      if (t === "profiles") return { telegram_id: null };
      return null;
    };
    const give = vi.fn(async () => 0);
    await settleDuel("ca", give);
    expect(give).toHaveBeenCalled();
    expect(calls.some((c) => (c.args[0] as Record<string, unknown> | undefined)?.coin_paid)).toBe(false);

    calls.length = 0;
    handler = (t) => (t === "attempts" ? { correct_count: 1, started_at: "2026-11-16T10:00:00Z", finished_at: "2026-11-16T10:01:00Z" } : t === "duels" ? { ...duel, opponent: null, o_correct: null } : null);
    const notify = vi.fn(async () => null);
    await settleDuel("ca", give, notify);
    expect(notify).not.toHaveBeenCalled();
  });
});

describe("earnCoins", async () => {
  const { earnCoins, COIN_DAY_MAX } = await import("@/lib/doyse-wallet");
  const bridge = (body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => body })));
  beforeEach(() => vi.stubEnv("DOYSE_SSO_SECRET", "x".repeat(40)));

  it("berilgan miqdorni qaytaradi; chegara kunlik", async () => {
    bridge({ ok: 1, coin: 50, fz: 0, own: [] });
    rpc.mockResolvedValueOnce({ data: 7, error: null });
    expect(await earnCoins("u", 99, 7, "att_1")).toBe(7);
    expect(rpc).toHaveBeenCalledWith("coin_quota", { p_user: "u", p_n: 7, p_max: COIN_DAY_MAX });
  });

  it("Doyse profili yo'q (nopk) — 0 va kvota qaytariladi; chegara tugagan — so'ralmaydi ham", async () => {
    bridge({ err: "nopk" });
    rpc.mockResolvedValueOnce({ data: 5, error: null });
    expect(await earnCoins("u", 99, 5, "att_2")).toBe(0);
    expect(rpc).toHaveBeenLastCalledWith("coin_quota", { p_user: "u", p_n: -5, p_max: COIN_DAY_MAX });
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    rpc.mockResolvedValueOnce({ data: 0, error: null });
    expect(await earnCoins("u", 99, 5, "att_3")).toBe(0);
    expect(f).not.toHaveBeenCalled();
  });

  it("Telegram yo'q — 0", async () => {
    expect(await earnCoins("u", null, 5, "k")).toBe(0);
  });
});

describe("capTake (bot xabari me'yori)", async () => {
  const { capTake, quietHour } = await import("@/lib/bot/cap");
  const noon = new Date("2026-11-16T07:00:00Z");   // Toshkent 12:00
  const night = new Date("2026-11-16T18:30:00Z");  // Toshkent 23:30

  it("jim soat: 22:00–08:00 (Toshkent)", () => {
    expect(quietHour(night)).toBe(true);
    expect(quietHour(new Date("2026-11-16T02:59:00Z"))).toBe(true);   // 07:59
    expect(quietHour(new Date("2026-11-16T03:00:00Z"))).toBe(false);  // 08:00
    expect(quietHour(noon)).toBe(false);
  });

  it("istisnolar (pay, group, seminar, admin) — har doim; oddiy xabar kechasi — yo'q", async () => {
    for (const k of ["pay", "group", "seminar", "admin"] as const) expect(await capTake(1, k, night)).toBe(true);
    expect(await capTake(1, "info", night)).toBe(false);
  });

  it("ko'prik javobi hal qiladi (ap.cap)", async () => {
    vi.stubEnv("DOYSE_SSO_SECRET", "x".repeat(40));
    const f = vi.fn(async () => ({ json: async () => ({ ok: 1, allow: false }) }));
    vi.stubGlobal("fetch", f);
    expect(await capTake(1, "info", noon)).toBe(false);
    const [, init] = f.mock.calls[0] as unknown as [string, { body: string; headers: Record<string, string> }];
    expect(JSON.parse(init.body)).toEqual({ a: "ap.cap", tg: 1, kind: "info" });   // sir tanada yo'q
    // imzo: HMAC-SHA256(sir, ts + "." + tana) — apbridge.mjs shartnomasi
    const { createHmac } = await import("node:crypto");
    expect(init.headers["x-ap-sig"]).toBe(createHmac("sha256", "x".repeat(40)).update(`${init.headers["x-ap-ts"]}.${init.body}`).digest("hex"));
  });

  it("ko'prik ishlamasa — A+ hisobi: kuniga 3 ta (bot_notices kalitlari)", async () => {
    vi.stubEnv("DOYSE_SSO_SECRET", "");
    const taken = new Set<string>();
    handler = () => null;
    const insert = vi.fn();
    vi.doMock("@/lib/supabase/server", () => ({
      createSupabaseAdmin: () => ({ from: () => ({ insert: async (row: { key: string }) => { insert(row.key); if (taken.has(row.key)) return { error: { code: "23505" } }; taken.add(row.key); return { error: null }; } }) }),
    }));
    vi.resetModules();
    const fresh = await import("@/lib/bot/cap");
    const r = [];
    for (let i = 0; i < 4; i++) r.push(await fresh.capTake(7, "info", noon));
    expect(r).toEqual([true, true, true, false]);
    expect([...taken]).toEqual(["cap:7:2026-11-16:1", "cap:7:2026-11-16:2", "cap:7:2026-11-16:3"]);
    vi.doUnmock("@/lib/supabase/server");
  });
});
