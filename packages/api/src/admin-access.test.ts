import assert from "node:assert/strict";
import { test } from "node:test";
import { accessKeys } from "./admin-access.ts";

const tok = (kid: string) => `${btoa(JSON.stringify({ alg: "RS256", kid })).replace(/=+$/, "")}.e30.x`;

test("Access kalitlari: noma'lum kid — kesh yangilanadi, daqiqada ko'pi bilan bir marta", async () => {
  let calls = 0, kids = ["a"], now = 1_000_000;
  const realFetch = globalThis.fetch, realNow = Date.now;
  globalThis.fetch = (async () => { calls++; return new Response(JSON.stringify({ keys: kids.map((kid) => ({ kid })) })); }) as typeof fetch;
  Date.now = () => now;
  try {
    assert.deepEqual((await accessKeys("t.cloudflareaccess.com", tok("a"))).map((k) => k.kid), ["a"]);
    await accessKeys("t.cloudflareaccess.com", tok("a"));
    assert.equal(calls, 1, "ma'lum kid — keshdan");
    kids = ["b"]; now += 30e3;
    await accessKeys("t.cloudflareaccess.com", tok("b"));
    assert.equal(calls, 1, "60 s ichida qayta so'ralmaydi");
    now += 31e3;
    assert.deepEqual((await accessKeys("t.cloudflareaccess.com", tok("b"))).map((k) => k.kid), ["b"]);
    assert.equal(calls, 2, "yangi kid — qayta yuklandi");
    await accessKeys("t.cloudflareaccess.com");
    assert.equal(calls, 2, "tokensiz (eski chaqiruv) — keshdan");
    now += 3600e3;
    await accessKeys("t.cloudflareaccess.com");
    assert.equal(calls, 3, "1 soatdan keyin eskiradi");
  } finally { globalThis.fetch = realFetch; Date.now = realNow; }
});
