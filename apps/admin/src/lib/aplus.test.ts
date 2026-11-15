import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Next bundler'siz: «next/headers» → next/headers.js
registerHooks({ resolve: (s, c, next) => next(s === "next/headers" ? "next/headers.js" : s, c) });

test("sinov paneli: ADMIN_APLUS_OFF=1 — A+ ga hech qanday so'rov ketmaydi", async () => {
  process.env.ADMIN_APLUS_OFF = "1";
  process.env.APLUS_API_URL = "https://aplus.example";
  const calls: string[] = [];
  globalThis.fetch = (async (u: string) => { calls.push(String(u)); return Response.json({ ok: 1 }); }) as typeof fetch;
  const { aplus, APLUS_OFF_MSG } = await import("./aplus.ts");
  for (const a of ["r.overview", "approvePayment", "grantPremium"]) assert.deepEqual(await aplus(a, { id: 1 }), { err: APLUS_OFF_MSG });
  assert.equal(calls.length, 0);
});
