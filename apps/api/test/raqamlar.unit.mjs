// P3 (16.12): GET /api?action=raqamlar — sonlar bazadan, yashirin savol va «tez kunda» fan sanalmaydi, yozuv va shaxsiy maydon yo'q, edge keshi.
// node --import ./test/_cfstub.mjs test/raqamlar.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const D = new DatabaseSync(':memory:');
for (const f of ['schema.sql', 'migrate_sert.sql']) D.exec(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const sorov = [];
const prepare = q => {
  sorov.push(q);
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
const kesh = new Map();
globalThis.caches = {
  default: { match: async k => kesh.get(k.url)?.clone(), put: async (k, r) => void kesh.set(k.url, r) },
};
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
const W = (await import('../src/index.mjs')).default;
const { raqamlar } = await import('../src/raqamlar.mjs');
const { Store } = await import('../src/store.mjs');
const ol = () => raqamlar(new Store(env.DB, env));
const fanlar = o =>
  D.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').run(
    'fanlar',
    JSON.stringify(o),
  );

const bosh = await ol();
assert.deepEqual(Object.keys(bosh).sort(), ['fan', 'ok', 'oyin', 'qonun', 'savol']);
assert.equal(bosh.qonun, D.prepare('SELECT COUNT(*) n FROM sert_qonun').get().n);

// 2 ta ko'rinadigan, 1 ta yashirin savol — faqat 2 taga oshadi
const qid = D.prepare('SELECT id FROM sert_qonun LIMIT 1').get().id;
for (const [q, h] of [
  ['a', 'ok'],
  ['b', 'ok'],
  ['c', 'yashirin'],
])
  D.prepare("INSERT INTO sert_savol (qonun, mavzu, tur, q, holat, ts) VALUES (?, '1', 'y1', ?, ?, 1)").run(qid, q, h);
assert.equal((await ol()).savol, bosh.savol + 2);

// fan yopilsa — fani, savollari va o'yinlari ham ayriladi
fanlar({ dht: { st: 'soon' } });
const yopiq = await ol();
assert.equal(yopiq.fan, bosh.fan - 1);
assert.ok(yopiq.savol < bosh.savol + 2 && yopiq.oyin < bosh.oyin);
fanlar({});

// endpoint: bazani o'zgartirmaydi, ikkinchi so'rov keshdan
const get = () =>
  W.fetch(new Request('https://doyse.uz/api?action=raqamlar'), env, { waitUntil: p => p?.catch?.(() => {}) });
sorov.length = 0;
const r = await get();
assert.equal(r.headers.get('Cache-Control'), 'public, max-age=3600');
assert.equal((await r.json()).savol, bosh.savol + 2);
assert.ok(
  sorov.some(q => /sert_savol/.test(q)) &&
    !sorov.some(q => /sert_.*(INSERT|UPDATE|DELETE)|(INSERT|UPDATE|DELETE).*sert_/i.test(q)),
);
sorov.length = 0;
assert.equal((await (await get()).json()).savol, bosh.savol + 2);
assert.ok(!sorov.some(q => /sert_/.test(q)), 'ikkinchi so‘rov keshdan');

// jadval bo'lmasa — xato qaytadi (sayt blokni yashiradi), keshlanmaydi
kesh.clear();
D.exec('DROP TABLE sert_savol');
assert.equal((await (await get()).json()).err, 'srv');
assert.equal(kesh.size, 0);
console.log('raqamlar: hammasi o‘tdi', JSON.stringify(bosh));
process.exit(0);
