// 20.12 (Sultan: kanal havolasidan kirsa har safar qayta kirish so'raladi): kirish tokeni HttpOnly cookie'da ham saqlanadi,
// localStorage bo'sh bo'lsa web.login.cookie uni tiklaydi; chiqishda cookie o'chadi; tanadagi _ck e'tiborga olinmaydi.
// node --import ./test/_cfstub.mjs test/kirishcookie.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const prepare = q => {
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => ({ meta: { changes: Number(D.prepare(q).run(...a).changes) } }),
    first: async () => D.prepare(q).get(...a) ?? null,
    all: async () => ({ results: D.prepare(q).all(...a), meta: {} }),
  };
  return o;
};
const env = { DB: { prepare, batch: async L => Promise.all(L.map(s => s.all())) } };
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
const W = (await import('../src/index.mjs')).default;
const { session } = await import('../src/sayt.mjs');
const { Store } = await import('../src/store.mjs');

const ip = { n: 0 };
const post = async (body, cookie = '') => {
  const r = await W.fetch(
    new Request('https://doyse.uz/api', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://doyse.uz',
        'CF-Connecting-IP': '10.0.0.' + ++ip.n,
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: JSON.stringify(body),
    }),
    env,
    { waitUntil: p => p?.catch?.(() => {}) },
  );
  return { j: await r.json(), ck: r.headers.getSetCookie() };
};

const { token } = await session(new Store(env.DB, env, { waitUntil: () => {} }), 777, 'Ali Valiyev');

// cookie'siz — tiklanmaydi, hech narsa qo'yilmaydi... (err auth → o'chirish sarlavhasi)
let r = await post({ a: 'web.login.cookie' });
assert.equal(r.j.err, 'auth');
assert.ok(r.ck.every(c => /Max-Age=0/.test(c)));

// tirik token bilan — cookie qo'yiladi: HttpOnly token /api da, belgi JS uchun
r = await post({ a: 'web.login.cookie', token });
assert.equal(r.j.token, token);
const tCk = r.ck.find(c => c.startsWith('dy_t='));
assert.match(tCk, new RegExp(`^dy_t=${token}; Max-Age=34560000; Path=/api; HttpOnly; Secure; SameSite=Lax$`));
assert.ok(r.ck.some(c => /^dy_k=1; Max-Age=34560000; Path=\/; Secure/.test(c) && !/HttpOnly/.test(c)));

// localStorage o'chgan brauzer: faqat cookie bilan — o'sha token qaytadi
r = await post({ a: 'web.login.cookie' }, `foo=1; dy_k=1; dy_t=${token}`);
assert.equal(r.j.token, token);
assert.equal(r.j.name, 'Ali Valiyev');

// tanada _ck yuborib bo'lmaydi (sarlavhadan olinadi)
r = await post({ a: 'web.login.cookie', _ck: token });
assert.equal(r.j.err, 'auth');

// soxta token cookie'si — auth, cookie o'chiriladi
r = await post({ a: 'web.login.cookie' }, 'dy_t=' + 'a'.repeat(32));
assert.equal(r.j.err, 'auth');
assert.ok(r.ck.some(c => c.startsWith('dy_t=;') && /Max-Age=0/.test(c)));

// chiqish — sessiya o'chadi, cookie ham
r = await post({ a: 'web.logout', token });
assert.ok(r.ck.some(c => c.startsWith('dy_t=;') && /Max-Age=0/.test(c)));
r = await post({ a: 'web.login.cookie' }, `dy_t=${token}`);
assert.equal(r.j.err, 'auth');

// boshqa amallar cookie qo'ymaydi
r = await post({ a: 'web.login.start' });
assert.equal(r.ck.length, 0);
console.log('kirishcookie: ok');
