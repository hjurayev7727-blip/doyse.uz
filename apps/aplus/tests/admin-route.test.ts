// admin.doyse.uz ichki yo'li (src/app/api/admin/[amal]): Access JWT → egasi → mavjud server-action egasi nomidan chaqiriladi.
import { beforeAll, describe, expect, it, vi } from "vitest";

const TEAM = "doyse.cloudflareaccess.com", AUD = "aud-admin";
const OWNER = { id: "00000000-0000-0000-0000-0000000000aa", role: "admin", telegram_id: 1912830573, blocked_at: null, perms: [] };
let profile: Record<string, unknown> | null = OWNER;
const calls: { name: string; args: unknown[]; user?: unknown }[] = [];

vi.mock("@/lib/supabase/server", () => {
  const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: profile, error: null }) };
  return { createSupabaseAdmin: () => ({ from: () => q }), createSupabase: async () => { throw new Error("cookie sessiyasi chaqirilmasligi kerak"); } };
});
// Haqiqiy requireUser — ichki yo'l uni ALS orqali egasiga yo'naltirishi kerak
const spy = (name: string) => async (...args: unknown[]) => {
  const { requireUser } = await import("@/lib/auth");
  calls.push({ name, args, user: (await requireUser()).userId });
  if (name === "setRole") throw Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/admin;307;" });
  if (name === "approvePayment") throw new Error("To'lov topilmadi");
};
vi.mock("@/app/admin/foydalanuvchilar/actions", () => ({ grantPremium: spy("grantPremium"), setRole: spy("setRole"), bulkMessage: spy("bulkMessage") }));
vi.mock("@/app/admin/tolovlar/actions", () => ({ approvePayment: spy("approvePayment") }));
vi.mock("@/app/admin/xabar/actions", () => ({ sendBatch: spy("sendBatch"), scheduleBroadcast: spy("scheduleBroadcast") }));
vi.mock("@/app/admin/lidlar/actions", () => ({ sendAllReengageAction: spy("sendAllReengageAction") }));
for (const m of ["bot-matnlar", "elonlar", "guruhlar", "manbalar", "musobaqalar", "promo", "sozlamalar", "tariflar"]) vi.doMock(`@/app/admin/${m}/actions`, () => ({}));
vi.mock("@/app/app/kontent/actions", () => ({}));
vi.mock("@/app/api/admin/[amal]/reads", () => ({ READS: { "r.counts": async () => ({ payments: 3 }) } }));

const b64u = (u8: Uint8Array) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = (o: unknown) => b64u(new TextEncoder().encode(JSON.stringify(o)));
let sign: (pl: Record<string, unknown>) => Promise<string>;
let POST: (req: Request, ctx: { params: Promise<{ amal: string }> }) => Promise<Response>;

beforeAll(async () => {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "k1" };
  sign = async (pl) => { const h = enc({ alg: "RS256", kid: "k1" }), p = enc(pl);
    return `${h}.${p}.${b64u(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(`${h}.${p}`))))}`; };
  vi.stubGlobal("fetch", async (u: string) => (String(u).endsWith("/cdn-cgi/access/certs") ? Response.json({ keys: [jwk] }) : new Response("", { status: 404 })));
  Object.assign(process.env, { CF_ACCESS_TEAM_DOMAIN: TEAM, CF_ACCESS_AUD_ADMIN: AUD, ADMIN_EMAILS: "egasi@doyse.uz=1912830573", SAYT_ADMINS: "1912830573" });
  ({ POST } = await import("@/app/api/admin/[amal]/route"));
});

const call = async (amal: string, p: unknown, email: string | null = "egasi@doyse.uz") => {
  const headers: Record<string, string> = {};
  if (email) headers["cf-access-jwt-assertion"] = await sign({ iss: `https://${TEAM}`, aud: [AUD], exp: Math.floor(Date.now() / 1000) + 60, email });
  const r = await POST(new Request(`https://aplus/api/admin/${amal}`, { method: "POST", headers, body: JSON.stringify({ p }) }), { params: Promise.resolve({ amal }) });
  return { status: r.status, body: (await r.json()) as Record<string, unknown> };
};

describe("A+ ichki admin yo'li", () => {
  it("kirish: tokensiz, begona email, admin bo'lmagan profil — rad", async () => {
    expect((await call("grantPremium", {}, null)).status).toBe(401);
    expect((await call("grantPremium", {}, "begona@x.uz")).status).toBe(401);
    profile = { ...OWNER, role: "teacher" };
    expect((await call("grantPremium", {})).status).toBe(403);
    profile = { ...OWNER, blocked_at: "2026-11-01" };
    expect((await call("grantPremium", {})).status).toBe(403);
    profile = OWNER;
    expect(calls).toHaveLength(0);
  });

  it("noma'lum amal — 404", async () => {
    expect((await call("deleteEverything", {})).status).toBe(404);
  });

  it("forma amali: FormData bilan, requireUser egasini qaytaradi (cookie sessiyasi emas)", async () => {
    const r = await call("grantPremium", { user: "u-1", amount: 30, unit: "kun" });
    expect(r.body).toEqual({ ok: 1, result: null });
    const c = calls.at(-1)!;
    expect(c.user).toBe(OWNER.id);
    const fd = c.args[0] as FormData;
    expect([fd.get("user"), fd.get("amount"), fd.get("unit")]).toEqual(["u-1", "30", "kun"]);
  });

  it("(prev, form) shakli, getAll uchun massiv", async () => {
    await call("bulkMessage", { ids: ["a", "b"], text: "Salom" });
    const [prev, fd] = calls.at(-1)!.args as [unknown, FormData];
    expect(prev).toBeUndefined();
    expect(fd.getAll("ids")).toEqual(["a", "b"]);
  });

  it("id va (id, at) shakllari, parametrsiz amal", async () => {
    await call("sendBatch", { id: "12" });
    expect(calls.at(-1)!.args).toEqual([12]);
    await call("scheduleBroadcast", { id: 5, at: "2026-11-16T10:00" });
    expect(calls.at(-1)!.args).toEqual([5, "2026-11-16T10:00"]);
    await call("sendAllReengageAction", {});
    expect(calls.at(-1)!.args).toEqual([]);
  });

  it("redirect — muvaffaqiyat, xato — matni bilan qaytadi", async () => {
    expect((await call("setRole", { user: "u-1", role: "teacher" })).body).toEqual({ ok: 1, result: null });
    expect((await call("approvePayment", { id: 9 })).body).toEqual({ err: "To'lov topilmadi" });
  });

  it("o'qish amali", async () => {
    expect((await call("r.counts", {})).body).toEqual({ ok: 1, payments: 3 });
  });

  it("ALS dan tashqarida requireUser odatdagidek cookie sessiyasiga boradi", async () => {
    const { requireUser } = await import("@/lib/auth");
    await expect(requireUser()).rejects.toThrow("cookie sessiyasi");
  });
});
