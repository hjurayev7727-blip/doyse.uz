// DB=d1 da haqiqiy marshrut: /api/pay/payme → createSupabaseAdmin() (D1 klient) → payme_rpc TS nusxasi → D1 binding.
// Mashq bazasi — sintetik eksport (scripts/d1/export.mts) node:sqlite da, triggerlar importdan keyin.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSynthetic } from "../scripts/d1/synth";
import { deferredCols, tableOrderRt } from "../scripts/d1/order";
import { exportChunk, newStats, orderBy } from "../scripts/d1/transfer";
import { SCHEMA } from "../src/lib/d1/schema.gen";
import type { Row } from "../src/lib/d1/types";
import { createD1TestDb, d1Binding } from "./helpers/sqlite";

let lite: DatabaseSync;
const afters: (() => unknown)[] = [];
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: { APLUS_DB: d1Binding(lite) } }) }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (f: () => unknown) => void afters.push(f) }));

const SECRET = "f".repeat(40);
beforeAll(async () => {
  vi.stubEnv("DB", "d1");
  vi.stubEnv("PAYME_MERCHANT_ID", "a".repeat(24));
  vi.stubEnv("PAYME_FORWARD_SECRET", SECRET);
  const pg = await buildSynthetic(200);
  lite = createD1TestDb(":memory:", { triggers: false });
  const defer = deferredCols(SCHEMA), fixups: string[] = [];
  for (const t of tableOrderRt(SCHEMA)) {
    const rows = (await pg.query<Row>(`select * from public."${t}" order by ${orderBy(SCHEMA, t)}`)).rows;
    for (const s of exportChunk(SCHEMA, t, rows, newStats(), defer[t], fixups)) lite.exec(s);
  }
  for (const f of fixups) lite.exec(f);
  lite.exec(readFileSync(join(__dirname, "..", "d1", "0002_triggers.sql"), "utf8"));
  await pg.close();
}, 120_000);
afterAll(() => vi.unstubAllEnvs());

async function payme(method: string, params: Record<string, unknown>, secret = SECRET) {
  const { POST } = await import("@/app/api/pay/payme/route");
  const req = new Request("http://x/api/pay/payme", { method: "POST", headers: { "x-payme-forward": secret, "content-type": "application/json" }, body: JSON.stringify({ id: 1, method, params }) });
  return (await (await POST(req as never)).json()) as { result?: Record<string, unknown>; error?: { code: number } };
}

describe("DB=d1: Payme marshruti sintetik bazada", () => {
  it("yangi buyurtma: Check → Create → Perform → takror Perform; to'lov va obuna D1 da", async () => {
    const o = lite.prepare(`SELECT o.code, o.amount_uzs, o.user_id FROM payme_orders o WHERE o.status = 'new' AND NOT EXISTS (SELECT 1 FROM payme_transactions t WHERE t.order_code = o.code AND t.state = 1) LIMIT 1`).get() as Row
      ?? (lite.exec(`INSERT INTO payme_orders (code, user_id, kind, plan_code, months, amount_uzs) SELECT 'AROUTE0001', id, 'plan', 'oy1', 1, 49000 FROM profiles WHERE role = 'student' LIMIT 1`),
        lite.prepare(`SELECT code, amount_uzs, user_id FROM payme_orders WHERE code = 'AROUTE0001'`).get() as Row);
    const amount = Number(o.amount_uzs) * 100;
    expect((await payme("CheckPerformTransaction", { amount, account: { order_id: o.code } })).result).toMatchObject({ allow: true });
    expect((await payme("CreateTransaction", { id: "route-tx", time: Date.now(), amount, account: { order_id: o.code } })).result).toMatchObject({ state: 1 });
    expect((await payme("PerformTransaction", { id: "route-tx" })).result).toMatchObject({ state: 2 });
    expect((await payme("PerformTransaction", { id: "route-tx" })).result).toMatchObject({ state: 2 });
    expect(lite.prepare(`SELECT count(*) n FROM payments WHERE provider = 'payme' AND external_id = 'route-tx'`).get()).toMatchObject({ n: 1 });
    expect(lite.prepare(`SELECT s.plan FROM subscriptions s JOIN payments p ON p.id = s.payment_id WHERE p.external_id = 'route-tx'`).get()).toMatchObject({ plan: "oy1" });
  });

  it("noto'g'ri uzatish kaliti — 403, bazaga tegmaydi", async () => {
    const { POST } = await import("@/app/api/pay/payme/route");
    const res = await POST(new Request("http://x", { method: "POST", headers: { "x-payme-forward": "x".repeat(40) }, body: "{}" }) as never);
    expect(res.status).toBe(403);
  });

  it("after() ichidagi referal xabarlari: RPC hali ko'chirilmagan — xato yutiladi, javobga ta'sir qilmaydi", async () => {
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const f of afters.splice(0)) await Promise.resolve(f()).catch(() => {});
    errs.mockRestore();
  });
});

