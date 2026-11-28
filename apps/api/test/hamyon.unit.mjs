// hamyon.mjs — akkauntga bitta hamyon, eski profil hamyonlarini qo'shish (node:sqlite bilan haqiqiy SQL): node test/hamyon.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { walletEnsure, walletMove, wkOf, cokOf, COIN_RULE } from '../src/hamyon.mjs';
const D = new DatabaseSync(':memory:');
D.exec(
  'CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT NOT NULL); CREATE TABLE act (pk TEXT, day TEXT, n INTEGER, ok INTEGER, PRIMARY KEY (pk, day)); CREATE TABLE mem (pk TEXT PRIMARY KEY, tg INTEGER, fan TEXT)',
);
const tick = () => new Promise(r => setTimeout(r, 0)); // D1 kabi: har chaqiruv orasida boshqa so'rov kirib kela oladi
function prepare(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      await tick();
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      await tick();
      return st.get(...a) ?? null;
    },
    async all() {
      await tick();
      return { results: st.all(...a) };
    },
  };
  return o;
}
const mkS = () => {
  const S = { db: { prepare }, cache: new Map() };
  S.get = async k => {
    if (!S.cache.has(k)) S.cache.set(k, (await prepare('SELECT v FROM kv WHERE k = ?').bind(k).first())?.v);
    const v = S.cache.get(k);
    return v === undefined ? null : JSON.parse(v);
  };
  return S;
};
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
// 28.11 qoidasi: c tanga = 10·c to'g'ri javob; kunlik chegaraga (30) urilmasligi uchun har 30 tanga — alohida kun
let dayN = 0;
const ins = (pk, day, ok) =>
  D.prepare(
    'INSERT INTO act (pk, day, n, ok) VALUES (?, ?, ?, ?) ON CONFLICT(pk, day) DO UPDATE SET n = n + excluded.n, ok = ok + excluded.ok',
  ).run(pk, day, ok, ok);
const act = (pk, c) => {
  for (; c > 0; c -= COIN_RULE.day)
    ins(pk, `2026-12-${String(++dayN).padStart(2, '0')}`, Math.min(c, COIN_RULE.day) * COIN_RULE.per);
};
const okAll = tg => D.prepare(`SELECT ${cokOf('(SELECT pk FROM mem WHERE tg = ?)')} ok`).get(tg).ok;
const coins = (w, ok) => Math.max(0, ok - (w.o0 || 0) + (w.b || 0) - (w.s || 0)); // v33.coinsOf
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

// 9140: uch fan profili — A (hamyon: 60 tanga), B (hamyon: 55), C (hamyonsiz, 7 to'g'ri javob — tangaga aylanmaydi)
D.exec("INSERT INTO mem VALUES ('pA', 9140, 'jh'), ('pB', 9140, 'dhn'), ('pC', 9140, 'xoh'), ('pX', NULL, 'jh')");
act('pA', 40);
act('pB', 5);
act('pC', 7);
put('w3_pA', {
  o0: 10,
  b: 50,
  s: 20,
  xs: 0,
  fz: 1,
  h5: 0,
  hn: 1,
  own: { fr_oltin: 1 },
  fr: 'fr_oltin',
  m7: 1,
  rk: 1,
  ct_c20261101: 1,
});
put('w3_pB', { o0: 0, b: 50, s: 0, xs: 0, fz: 0, h5: 2, hn: 0, own: { cert: 1 }, ci: 'ABC', rk: 2, pt: 5 });
ok(
  (await wkOf(mkS(), 'pA')) === 'w3t_9140' && (await wkOf(mkS(), 'pX')) === 'w3_pX',
  'kalit: Telegramli — w3t_<tg>, Telegramsiz — w3_<pk>',
);
// poyga: uch profil bir vaqtda kiradi — hamyon bitta, tanga ikki marta qo'shilmaydi
const [w1, w2, w3] = await Promise.all(['pA', 'pB', 'pC'].map(pk => walletEnsure(mkS(), pk, 0, 50)));
let W = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'w3t_9140'").get().v);
ok(coins(W, okAll(9140)) === 115, "qo'shilgan tanga = 60 + 55 (+ hamyonsiz profil 0): " + coins(W, okAll(9140)));
ok(
  [w1, w2, w3].every(w => coins(w, okAll(9140)) === 115),
  "uch parallel so'rov bir xil hamyonni ko'radi",
);
ok(
  W.fz === 1 && W.h5 === 2 && W.hn === 1 && W.own.fr_oltin && W.own.cert && W.fr === 'fr_oltin' && W.ci === 'ABC',
  "inventar va kosmetika yig'ildi: " + JSON.stringify(W),
);
ok(
  W.m7 === 1 && W.ct_c20261101 === 1 && W.rk === 2 && W.pt === 5 && W.b === 100 && W.s === 20,
  'bir martalik belgilar, unvon, oxirgi xarid saqlandi',
);
ok(Object.keys(W.pks).sort().join() === 'pA,pB,pC', 'hamma profil belgilandi');
// takror kirish — hech narsa o'zgarmaydi; yangi javob istalgan profildan — umumiy hamyonga
await walletEnsure(mkS(), 'pB', 0, 50);
act('pC', 3);
W = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'w3t_9140'").get().v);
ok(coins(W, okAll(9140)) === 118, "takror kirish qo'shmaydi, pC dagi 3 to'g'ri javob +3: " + coins(W, okAll(9140)));
// keyin bog'langan eski profil (o'z hamyoni 30 tanga) + shu payt boshqa so'rov bonus yozadi — ikkalasi ham saqlanadi
D.exec("INSERT INTO mem VALUES ('pD', 9140, 'kon')");
act('pD', 20);
put('w3_pD', { o0: 0, b: 10, s: 0, h5: 1 });
const bonus = (async () => {
  await tick();
  D.prepare("UPDATE kv SET v = json_set(v, '$.b', json_extract(v, '$.b') + 7) WHERE k = 'w3t_9140'").run();
})();
await Promise.all([walletEnsure(mkS(), 'pD', 0, 50), bonus, walletEnsure(mkS(), 'pD', 0, 50)]);
W = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'w3t_9140'").get().v);
ok(
  coins(W, okAll(9140)) === 118 + 30 + 7 && W.h5 === 3 && W.pks.pD,
  'pD ning 30 tangasi bir marta + parallel bonus 7: ' + coins(W, okAll(9140)),
);
// Telegramsiz profil — o'z hamyoni (eski tartib); yangi akkaunt — bitta xush kelibsiz bonusi
const x = await walletEnsure(mkS(), 'pX', 12, 50);
ok(x.o0 === 12 && x.b === 50 && !D.prepare("SELECT 1 FROM kv WHERE k = 'w3t_'").get(), 'Telegramsiz: w3_pX, 50 bonus');
D.exec("INSERT INTO mem VALUES ('pE', 9141, 'jh'), ('pF', 9141, 'dhn')");
act('pE', 9);
await Promise.all([walletEnsure(mkS(), 'pE', 0, 50), walletEnsure(mkS(), 'pF', 0, 50)]);
W = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'w3t_9141'").get().v);
ok(
  coins(W, okAll(9141)) === 50,
  'yangi akkaunt: faqat bitta 50 bonus, eski javoblar tangaga aylanmaydi: ' + coins(W, okAll(9141)),
);
// admin akkaunt ko'chirishi: 9141 profillari 9140 ga — hamyon ham (155 + 50), eski kalit o'chadi, qayta qo'shilmaydi
D.exec('UPDATE mem SET tg = 9140 WHERE tg = 9141');
await walletMove(mkS(), 9141, 9140);
await walletEnsure(mkS(), 'pE', 0, 50);
W = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'w3t_9140'").get().v);
ok(
  coins(W, okAll(9140)) === 205 && W.pks.pE && W.pks.pF && !D.prepare("SELECT 1 FROM kv WHERE k = 'w3t_9141'").get(),
  "akkaunt ko'chirildi: 155 + 50 = 205: " + coins(W, okAll(9140)),
);
// 28.11: qoida — 28.11 dan oldingi javoblar, 10 dan kami tanga bermaydi; kuniga ≤ 30 (akkaunt bo'yicha)
D.exec("INSERT INTO mem VALUES ('pR1', 9150, 'jh'), ('pR2', 9150, 'dhn')");
ins('pR1', '2026-11-27', 5000);
ins('pR1', '2026-11-28', 19);
ins('pR1', '2026-11-29', 400);
ins('pR2', '2026-11-29', 400);
ins('pR2', '2026-11-30', 25);
ok(
  okAll(9150) === 1 + 30 + 2,
  'qoida: 28.11 dan, ⌊/10⌋, kuniga ≤ 30 (ikki profil bir kunda — bitta chegara): ' + okAll(9150),
);
console.log(`hamyon: ${pass} o'tdi, ${bad.length} yiqildi`);
for (const b of bad) console.log('  ✗', b);
process.exit(bad.length ? 1 : 0);
