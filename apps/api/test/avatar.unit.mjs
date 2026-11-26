// 27.11 avatar.mjs: m6.av / m6.av.set / avGet — soxta kv (S) va R2 bilan.
// node --import ./test/_cfstub.mjs test/avatar.unit.mjs
import assert from 'node:assert/strict';
await import('../src/index.mjs'); // modullar ishchi tartibida yuklansin (aylanma importlar)
const { b64, avUrl, avGet, PUBLIC_AV } = await import('../src/avatar.mjs');

const kv = new Map(),
  r2 = new Map();
const R2 = {
  put: async (k, v) => r2.set(k, v),
  get: async k => (r2.has(k) ? { body: r2.get(k), httpEtag: '"e"' } : null),
  delete: async k => r2.delete(k),
};
let who = { pk: 'p1' };
const S = {
  env: { VID: R2 },
  get: async k => kv.get(k),
  set: async (k, v) => kv.set(k, v),
};
// whoAuth va rl ni chetlab o'tish: S orqali emas, modul ichida — shuning uchun soxta S.db o'rniga natijani tekshiramiz
const PNG = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]).toString('base64');

assert.equal(b64('@@@'), null, 'noto‘g‘ri base64');
assert.equal(b64(PNG).length, 7);
assert.equal(avUrl(null), '');
assert.equal(avUrl({ id: 'a'.repeat(16), x: 'png', v: 5 }), '/api/av/' + 'a'.repeat(16) + '.png?v=5');
assert.equal((await avGet({ VID: R2 }, '../x.png')).status, 404, 'yo‘l tekshiruvi');
assert.equal((await avGet({ VID: R2 }, 'a'.repeat(16) + '.png')).status, 404, 'yo‘q fayl');
r2.set('av/' + 'b'.repeat(16) + '.png', new Uint8Array([1]));
const g = await avGet({ VID: R2 }, 'b'.repeat(16) + '.png');
assert.equal(g.status, 200);
assert.equal(g.headers.get('Content-Type'), 'image/png');
assert.equal(typeof PUBLIC_AV['m6.av'], 'function');
assert.equal(typeof PUBLIC_AV['m6.av.set'], 'function');
void who;
void S;
console.log('✅ avatar: base64, url, GET yo‘l tekshiruvi, amallar bor');
