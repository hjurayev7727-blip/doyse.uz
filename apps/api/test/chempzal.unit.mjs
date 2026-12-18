// 18.12 (Sultan 5-punkt): contest.hall — keyingi chempionat (yakshanba 20:00, 90 daqiqa, A+ sertifikat formati), «Doyse chempioni»,
// arxiv (sertifikat chempionatlari + eski fanlar musobaqasi); chempBoshla — hammaga bir xil savollar, bitta urinish.
// node --import ./test/_cfstub.mjs test/chempzal.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const D = new DatabaseSync(':memory:');
for (const f of ['schema.sql', 'migrate_sert.sql']) D.exec(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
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
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
await import('../src/index.mjs');
const { PUBLIC_HUB } = await import('../src/center.mjs');
const CH = await import('../src/chemp-hafta.mjs');
const S = { db: { prepare }, env: { TG_API: 'http://127.0.0.1:1' }, get: async () => null, set: async () => {} };
const ins = (cid, pk, name, score, ms, done = 1) =>
  D.prepare('INSERT INTO cres (cid, pk, name, gr, ans, ts, score, ms, done) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    cid,
    pk,
    name,
    'G1',
    '[]',
    0,
    score,
    ms,
    done,
  );
const usr = (tg, name) => D.prepare('INSERT INTO tg_user (tg, name, pk) VALUES (?, ?, ?)').run(tg, name, 'p' + tg);
const ur = (k, tg, togri, ms, tugadi = 1) =>
  D.prepare(
    'INSERT INTO sert_urinish (id, tg, tur, qonun, savollar, jami, vaqt, ts, togri, tugadi) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(k + tg, tg, 'rasmiy', k, '[]', 45, 5400, 1000, togri, tugadi ? 1000 + ms : null);
ins('c2026-12-06', 'a', 'Ali', 15, 600000);
ins('c2026-12-06', 'b', 'Vali', 17, 700000);
ins('c2026-12-06', 'c', 'Gani', 17, 500000);
ins('c2026-12-06', 'd', 'Yo‘q', 20, 1, 0); // tugatmagan — sanalmaydi
ins('c2026-12-06_dhn', 'e', 'Doniyor', 19, 400000);
ins('c2026-11-29', 'f', 'Eski', 18, 1000);
usr(1, 'Sabrina');
usr(2, 'Artur');
ur('chemp2911', 1, 25, 800000);
ur('chemp2911', 2, 12, 300000);

// chHafta: juma 18.12 → yakshanba 20.12 20:00 (TK); yakshanba 21:40 → keyingi yakshanba
assert.equal(CH.chHafta(Date.parse('2026-12-18T07:00:00Z')).k, 'chemp20261220');
assert.equal(CH.chHafta(Date.parse('2026-12-18T07:00:00Z')).open, Date.parse('2026-12-20T15:00:00Z'));
assert.equal(CH.chHafta(Date.parse('2026-12-20T16:20:00Z')).k, 'chemp20261220'); // 21:20 — hali ochiq
assert.equal(CH.chHafta(Date.parse('2026-12-20T16:40:00Z')).k, 'chemp20261227');
assert.equal(CH.chHafta(Date.parse('2026-12-27T10:00:00Z')).close, Date.parse('2026-12-27T16:30:00Z'));

let r = await PUBLIC_HUB['contest.hall'](S, { tt: Date.parse('2026-12-18T07:00:00Z') });
assert.equal(r.st, 'soon');
assert.equal(r.cid, 'chemp20261220');
assert.equal(r.n, 45);
assert.equal(r.min, 90);
assert.equal(r.champ.name, 'Gani'); // eng oxirgi hafta (06.12), teng ball — tezrog'i
assert.equal(r.weeks.length, 2);
assert.deepEqual(
  r.weeks[0].list.map(x => x.fan),
  ['jh', 'dhn'],
);
assert.deepEqual(
  r.weeks[1].list.map(x => x.fan),
  ['sert', 'jh'],
); // 29.11: sertifikat chempionati birinchi
assert.equal(r.weeks[1].list[0].top[0].name, 'Sabrina');
assert.equal(r.weeks[1].list[0].n, 45);

// 20.12 jonli: ishtirokchilar soni, joriy reyting yashirin; yopilgach — yangi chempion
usr(3, 'Jonli');
ur('chemp20261220', 3, 40, 3000000);
ur('chemp20261220', 1, 0, 0, 0);
r = await PUBLIC_HUB['contest.hall'](S, { tt: Date.parse('2026-12-20T15:30:00Z') });
assert.equal(r.st, 'open');
assert.equal(r.cnt, 2);
assert.equal(r.champ.name, 'Gani');
r = await PUBLIC_HUB['contest.hall'](S, { tt: Date.parse('2026-12-20T17:00:00Z') });
assert.equal(r.st, 'soon');
assert.equal(r.cid, 'chemp20261227');
assert.equal(r.champ.name, 'Jonli');
assert.equal(r.champ.fan, 'sert');
assert.equal(r.champ.n, 45);
console.log('chempzal: 1 to‘plam OK');
