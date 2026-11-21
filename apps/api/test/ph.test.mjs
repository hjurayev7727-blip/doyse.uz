// PostHog yordamchisi (src/ph.mjs) — serversiz: node test/ph.test.mjs
import assert from 'node:assert/strict';
import { createHmac, createHash } from 'node:crypto';
import { tgHash, stableUuid, track, ev, devHost } from '../src/ph.mjs';

// tg_hash A+ (node:crypto HMAC) bilan bir xil bo'lishi shart — bitta talabani ikki loyihada solishtirish
assert.equal(
  await tgHash({ ANALYTICS_SALT: 's3' }, 12345),
  createHmac('sha256', 's3').update('12345').digest('hex').slice(0, 16),
);
assert.equal(await tgHash({}, 12345), createHash('sha256').update('doyse:12345').digest('hex').slice(0, 16));
assert.equal(await tgHash({}, null), null);
const h = createHash('sha256').update('pay:D1').digest('hex');
assert.equal(
  await stableUuid('pay:D1'),
  `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`,
);
assert.ok(devHost('localhost') && devHost('127.0.0.1') && devHost('a.localhost') && !devHost('doyse.uz'));

const sent = [],
  jobs = [];
globalThis.fetch = async (url, o) => {
  sent.push({ url, b: JSON.parse(o.body) });
  return { ok: true };
};
const ctx = { waitUntil: p => jobs.push(p) };
track({}, ctx, 'abc', 'x.y', { a: 1 }, 'k1');
await Promise.all(jobs);
assert.equal(sent.length, 1);
assert.equal(sent[0].url, 'https://eu.i.posthog.com/i/v0/e/');
assert.equal(sent[0].b.distinct_id, 'abc');
assert.equal(sent[0].b.properties.app, 'doyse');
assert.equal(sent[0].b.uuid, await stableUuid('k1'));
assert.ok(sent[0].b.api_key.startsWith('phc_'));
track({ POSTHOG_DISABLED: '1' }, ctx, 'abc', 'x.y');
track({}, ctx, null, 'x.y');
await Promise.all(jobs);
assert.equal(sent.length, 1);
globalThis.fetch = async () => {
  throw new Error('net');
}; // tarmoq xatosi — tashlanmaydi
track({}, ctx, 'abc', 'x.y');
await Promise.all(jobs);

// ev: xom Telegram ID ketmaydi; dev va «Talaba ko'zi» — yuborilmaydi
globalThis.fetch = async (url, o) => {
  sent.push({ url, b: JSON.parse(o.body) });
  return { ok: true };
};
const S = {
  env: { ANALYTICS_SALT: 's3' },
  ctx,
  db: { prepare: () => ({ bind: () => ({ first: async () => ({ tg: 777 }) }) }) },
};
ev(S, { pk: 'a:103:X' }, 'p.q', { n: 1 });
await new Promise(r => setTimeout(r, 10));
await Promise.all(jobs);
assert.equal(sent.at(-1).b.distinct_id, await tgHash(S.env, 777));
assert.ok(!JSON.stringify(sent.at(-1).b).includes('777') && !JSON.stringify(sent.at(-1).b).includes('a:103'));
const n = sent.length;
ev({ ...S, dev: true }, { tg: 1 }, 'p.q');
ev(S, { tg: 1, pk: 'ko_p_1' }, 'p.q');
await Promise.all(jobs);
assert.equal(sent.length, n);
console.log('ph: OK');
