import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { isLocalHost, parseAdmins, resolveAdmin } from "./auth.ts";

const TEAM = "doyse.cloudflareaccess.com";
const AUD = "aud-tag-123";
const env = { CF_ACCESS_TEAM_DOMAIN: TEAM, CF_ACCESS_AUD_ADMIN: AUD, ADMIN_EMAILS: "Egasi@Doyse.uz=1912830573,boshqa@x.uz=555", SAYT_ADMINS: "1912830573", NODE_ENV: "production" };

const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
const keys = createLocalJWKSet({ keys: [jwk] });
const other = await generateKeyPair("RS256");

const sign = (claims: Record<string, unknown>, o: { aud?: string; iss?: string; exp?: string; key?: CryptoKey } = {}) =>
  new SignJWT(claims)
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(o.iss ?? `https://${TEAM}`)
    .setAudience(o.aud ?? AUD)
    .setIssuedAt()
    .setExpirationTime(o.exp ?? "5m")
    .sign(o.key ?? privateKey);

const req = (h: Record<string, string>) => new Headers(h);

test("to'g'ri JWT + ro'yxatdagi email → admin", async () => {
  const t = await sign({ email: "egasi@doyse.uz" });
  assert.deepEqual(await resolveAdmin(req({ "cf-access-jwt-assertion": t, host: "admin.doyse.uz" }), env, keys), { email: "egasi@doyse.uz", tg: 1912830573, dev: false });
});

test("rad: token yo'q, boshqa aud, boshqa issuer, muddati o'tgan, boshqa kalit", async () => {
  const h = (t: string) => req({ "cf-access-jwt-assertion": t, host: "admin.doyse.uz" });
  assert.equal(await resolveAdmin(req({ host: "admin.doyse.uz" }), env, keys), null);
  assert.equal(await resolveAdmin(h(await sign({ email: "egasi@doyse.uz" }, { aud: "boshqa" })), env, keys), null);
  assert.equal(await resolveAdmin(h(await sign({ email: "egasi@doyse.uz" }, { iss: "https://evil.cloudflareaccess.com" })), env, keys), null);
  assert.equal(await resolveAdmin(h(await sign({ email: "egasi@doyse.uz" }, { exp: "-1m" })), env, keys), null);
  assert.equal(await resolveAdmin(h(await sign({ email: "egasi@doyse.uz" }, { key: other.privateKey })), env, keys), null);
  assert.equal(await resolveAdmin(h("bu.jwt.emas"), env, keys), null);
});

test("rad: email ro'yxatda yo'q yoki Telegram ID SAYT_ADMINS da yo'q", async () => {
  const h = async (email: string) => req({ "cf-access-jwt-assertion": await sign({ email }), host: "admin.doyse.uz" });
  assert.equal(await resolveAdmin(await h("begona@x.uz"), env, keys), null);
  assert.equal(await resolveAdmin(await h("boshqa@x.uz"), env, keys), null); // 555 SAYT_ADMINS da yo'q
});

test("rad: Access sozlanmagan (team/aud bo'sh)", async () => {
  const t = await sign({ email: "egasi@doyse.uz" });
  assert.equal(await resolveAdmin(req({ "cf-access-jwt-assertion": t }), { ...env, CF_ACCESS_AUD_ADMIN: "" }, keys), null);
});

test("dev rejim: faqat localhost, faqat production emas, faqat ADMIN_DEV=1", async () => {
  const dev = { ...env, ADMIN_DEV: "1", NODE_ENV: "development" };
  assert.equal((await resolveAdmin(req({ host: "localhost:3030" }), dev))?.dev, true);
  assert.equal((await resolveAdmin(req({ host: "127.0.0.1:3030" }), dev))?.tg, 1912830573);
  assert.equal(await resolveAdmin(req({ host: "admin.doyse.uz" }), dev), null);
  assert.equal(await resolveAdmin(req({ host: "localhost:3030", "x-forwarded-host": "admin.doyse.uz" }), dev), null);
  assert.equal(await resolveAdmin(req({ host: "localhost:3030" }), { ...dev, NODE_ENV: "production" }), null);
  assert.equal(await resolveAdmin(req({ host: "localhost:3030" }), { ...dev, ADMIN_DEV: "0" }), null);
});

test("yordamchilar", () => {
  assert.deepEqual([...parseAdmins(" a@b.uz=1 , bad , c@d.uz=x, e@f.uz=2", "1 2")], [["a@b.uz", 1], ["e@f.uz", 2]]);
  assert.equal(isLocalHost("localhost.evil.com"), false);
  assert.equal(isLocalHost("[::1]:3000"), true);
  assert.equal(isLocalHost(null), false);
});
