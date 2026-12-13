// 13.12: /api/ichki/init — Doyse API A+ Mini App initData ni shu route orqali tekshirtiradi (DOYSE_SSO_SECRET bilan).
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const TOKEN = "123456:TEST_token-abc";
const SIR = "s".repeat(40);

function initData(user: object, auth = Math.floor(Date.now() / 1000)) {
  const f: Record<string, string> = { auth_date: String(auth), query_id: "q1", user: JSON.stringify(user) };
  const dcs = Object.keys(f).sort().map(k => `${k}=${f[k]}`).join("\n");
  const key = createHmac("sha256", "WebAppData").update(TOKEN).digest();
  const hash = createHmac("sha256", key).update(dcs).digest("hex");
  return new URLSearchParams({ ...f, hash }).toString();
}
const req = (body: unknown, sir?: string) =>
  new NextRequest("https://huquq.doyse.uz/api/ichki/init", {
    method: "POST",
    headers: { "content-type": "application/json", ...(sir ? { "x-doyse-secret": sir } : {}) },
    body: JSON.stringify(body),
  });

describe("api/ichki/init", () => {
  const eski = { ...process.env };
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    process.env.TELEGRAM_WEBHOOK_SECRET = "w".repeat(30);
    process.env.DOYSE_SSO_SECRET = SIR;
  });
  afterEach(() => {
    process.env = { ...eski };
  });

  it("to'g'ri sir va imzo — foydalanuvchi qaytadi", async () => {
    const { POST } = await import("@/app/api/ichki/init/route");
    const r = await POST(req({ init: initData({ id: 777, first_name: "Ali" }) }, SIR));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, user: expect.objectContaining({ id: 777, first_name: "Ali" }) });
  });
  it("sirsiz yoki noto'g'ri sir — 403", async () => {
    const { POST } = await import("@/app/api/ichki/init/route");
    expect((await POST(req({ init: initData({ id: 1 }) }))).status).toBe(403);
    expect((await POST(req({ init: initData({ id: 1 }) }, "x".repeat(40)))).status).toBe(403);
  });
  it("buzilgan imzo yoki eskirgan sana — ok:false", async () => {
    const { POST } = await import("@/app/api/ichki/init/route");
    const buz = initData({ id: 5 }).replace("q1", "q2");
    expect(await (await POST(req({ init: buz }, SIR))).json()).toEqual({ ok: false });
    const eskirgan = initData({ id: 5 }, Math.floor(Date.now() / 1000) - 2 * 86400);
    expect(await (await POST(req({ init: eskirgan }, SIR))).json()).toEqual({ ok: false });
  });
});
