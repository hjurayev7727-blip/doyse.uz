// 16.12: o'yin mexanikasi — haqiqiy worker, xotiradagi baza: sur'at, jamoalar, ball tarkibi, kuchaytirgich, ism va laqab.
// node --import ./test/_cfstub.mjs test/mexanika.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
const kut = () => new Promise(r => setTimeout(r, 1 + Math.random() * 4)); // parallel yozuvlar haqiqatan aralashsin
const prepare = q => {
  const st = D.prepare(q);
  let a = [];
  const hamma = () => ({ results: st.all(...a), meta: {} });
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => (await kut(), { meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => (await kut(), st.get(...a) ?? null),
    all: async () => (await kut(), hamma()),
    _h: hamma,
  };
  return o;
};
const env = { DB: { prepare, batch: async L => L.map(s => s._h()) } };
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
const W = (await import('../src/index.mjs')).default;
const so = async (a, b = {}) =>
  (
    await W.fetch(
      new Request('https://doyse.uz/api', {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '10.0.0.1' },
        body: JSON.stringify({ a, ...b }),
      }),
      env,
      { waitUntil: p => p?.catch?.(() => {}) },
    )
  ).json();
const tok = async (tg, n) => (await session(new Store(env.DB, env), tg, n)).token;
import { ballHisob, ballTarkib } from '../src/jonli-sozlama.mjs';
import { oldingi } from '../src/shoh.mjs';
const T = await tok(900, 'Ustoz');
const BEGONA = await tok(901, 'Boshqa ustoz');
const TT = await Promise.all(Array.from({ length: 30 }, (_, i) => tok(1000 + i, 'Talaba ' + i)));
const qs = Array.from({ length: 6 }, (_, i) => ({ q: 'Savol ' + i, o: ['a', 'b', 'c', 'd'], c: 0 }));
const och = async (o, k = {}) => (await so('web.live.new', { token: T, qs, faqatOz: 1, title: 'Sinov', o, ...k })).code;
const kir = async (code, n) => Promise.all(TT.slice(0, n).map(token => so('live.join', { code, token })));
const xost = (code, b = {}) => so('live.state', { code, token: T, host: 1, ...b });
const ust = (a, code, b = {}) => so('web.live.' + a, { token: T, code, ...b });
const javob = (code, pid, b) => so('live.ans', { code, pid, ...b });

// ---- ball tarkibi: (asos + tezlik) × karra = ball
{
  const R = { tm: 20, o: { pt: 2 } };
  for (const left of [0, 1, 3333, 7777, 20000]) {
    const x = ballTarkib(R, { q: 's' }, left);
    assert.equal((x.asos + x.tez) * x.kar, ballHisob(R, { q: 's' }, left));
    assert.ok(x.asos === 500 && x.tez === Math.round((500 * left) / 20000) && x.kar === 2);
  }
  assert.deepEqual(ballTarkib({ tm: 20, o: { tz: 0 } }, { q: 's' }, 5000), { asos: 1000, tez: 0, kar: 1 });
  assert.equal(ballHisob(R, { q: 's', p: 0 }, 20000), 0);
  // seriya: doska o'yinida tartibsiz savollar; og'zaki, so'rovnoma, boshqa jamoa navbati va o'tkazilgan savol uzmaydi
  const D = { used: [7, 2, 9, 4, 5], qs: Array.from({ length: 10 }, (_, i) => ({ q: 's' + i })), nq: { 9: 1 } };
  assert.equal(oldingi(D, 4, 0), 2, '9-savol 1-jamoaniki edi');
  assert.equal(oldingi(D, 4, 1), 9);
  D.qs[2].tur = 'og';
  assert.equal(oldingi(D, 4, 0), 7);
  D.skip = [7];
  assert.equal(oldingi(D, 4, 0), -1);
  assert.equal(oldingi({ qs: D.qs, i: 1 }, 1), 0);
}

// ---- ball: tezlik, 2x savol, seriya — server javobidagi tarkib yig'indisi ballga teng
{
  const code = await och({ tm: 20, sr: 1, pu: 0 }, { qt: { 1: { p: 2 }, 3: { p: 0 } } });
  const [a, b] = (await kir(code, 2)).map(x => x.pid);
  await ust('next', code);
  let jami = 0;
  for (let i = 0; i < 6; i++) {
    const s = await xost(code);
    assert.deepEqual([s.ph, s.i], ['q', i]);
    const r = await javob(code, a, { j: 0 });
    if (i === 3) assert.ok(r.d === 0 && !r.tar, 'ballsiz savolda seriya bonusi ham yo‘q');
    else {
      const x = r.tar;
      assert.equal((x.asos + x.tez) * x.kar + x.ser, r.d, 'tarkib = ball');
      assert.equal(x.kar, i === 1 ? 2 : 1);
      assert.equal(x.ser, Math.min(5, i) * 100, 'seriya ' + i);
    }
    assert.equal(r.gift, undefined, 'kuchaytirgich o‘chiq — sovg‘a yo‘q');
    jami += r.d;
    assert.equal(r.s, jami);
    // b: 2-savolni javobsiz qoldiradi — seriya uziladi
    if (i !== 2)
      assert.equal((await javob(code, b, { j: 0 })).tar?.ser ?? 0, [0, 100, 0, 0, 100, 200][i], 'b, savol ' + i);
    await ust('next', code);
    await ust('next', code);
  }
  assert.equal((await so('live.pu', { code, pid: a, k: 'ff' })).err, 'phase');
}
// bitta kalit: o'yin paytida o'chirilsa ham sovg'a va kuchaytirgich yo'q
{
  const code = await och({ tm: 20 });
  const [a] = (await kir(code, 1)).map(x => x.pid);
  await ust('next', code);
  assert.equal((await ust('cfg', code, { o: { pu: 0 } })).o.pu, 0);
  assert.equal((await so('live.pu', { code, pid: a, k: 'ff' })).err, 'pu');
  for (let i = 0; i < 3; i++) {
    assert.equal((await javob(code, a, { j: 0 })).gift, undefined);
    assert.equal((await so('live.state', { code, pid: a })).me.gift, undefined);
    await ust('next', code);
    await ust('next', code);
  }
  // panel holati: hamma kalit ochiq qismda
  const o = (await xost(code)).o;
  assert.deepEqual([o.pt, o.tz, o.sr, o.pu, o.ism], [1, 1, 0, 0, 'haq']);
  assert.equal((await ust('cfg', code, { o: { mus: '' } })).o.mus, '', '«Musiqasiz» saqlanadi');
}

// ---- sur'at
{
  let code = await och({ tm: 20 });
  const pid = (await kir(code, 3)).map(x => x.pid);
  assert.equal((await so('web.live.cfg', { token: BEGONA, code, sur: 'ozi' })).err, 'own');
  assert.equal((await ust('cfg', code, { sur: 'zzz' })).err, 'sur');
  // har kim o'z tezligida
  assert.equal((await ust('cfg', code, { sur: 'ozi' })).o.rj, 'self');
  assert.equal((await ust('cfg', code, { sur: 'ustoz' })).o.rj, 'oddiy');
  await ust('cfg', code, { sur: 'ozi' });
  await ust('next', code);
  assert.equal((await ust('cfg', code, { sur: 'avto' })).err, 'phase', 'o‘yin ichida o‘z tezligidan chiqilmaydi');
  for (const [k, p] of pid.entries())
    for (let i = 0; i < 6; i++) {
      assert.equal((await so('live.state', { code, pid: p })).i, i);
      assert.equal((await javob(code, p, { j: k === 2 && i > 3 ? 1 : 0 })).ok, 1);
    }
  const y = await xost(code);
  assert.equal(y.ph, 'end', 'hamma tugatdi');
  assert.equal(y.rep.n, 6, 'hisobotda hamma savol');
  assert.deepEqual(y.rep.rows.map(r => r.a.filter(Boolean).length).sort(), [4, 6, 6]);

  // ustoz boshqaradi: javob ochilgach o'zi o'tmaydi; avtomatga qaytsa — vaqt belgilanadi
  code = await och({ tm: 20 });
  await kir(code, 1);
  await ust('cfg', code, { sur: 'ustoz' });
  await ust('next', code);
  await ust('next', code);
  let s = await xost(code);
  assert.ok(s.ph === 'rev' && !s.auto && !s.revEnds);
  await ust('cfg', code, { sur: 'avto' });
  s = await xost(code);
  assert.ok(s.auto && s.revEnds > Date.now());
  assert.equal((await ust('cfg', code, { sur: 'ozi' })).err, 'phase');
  // darsning keyingi o'yinida tanlov saqlanadi
  await ust('cfg', code, { sur: 'ustoz', o: { pu: 0 } });
  assert.equal(await och({ tm: 20 }, { code }), code);
  s = await xost(code);
  assert.ok(!s.auto && s.o.pu === 0, 'sur‘at va kalit keyingi o‘yinga o‘tdi');
  const dg = await och({ rj: 'dg' });
  assert.equal((await ust('cfg', dg, { sur: 'ozi' })).err, 'mode');
}

// ---- jamoalar: 30 talaba birga kiradi, ko'chirish, chiqarish, keyingi o'yin
const sanoq = B => {
  const m = {};
  for (const x of B) m[x.tm ?? x.t] = (m[x.tm ?? x.t] || 0) + 1;
  return Object.keys(m)
    .sort()
    .map(k => m[k]);
};
{
  const code = await och({ tm: 20, jam: 3 });
  // kirish paytida ustoz sozlamani ham o'zgartiradi — jamoalar yo'qolmaydi
  const [J] = await Promise.all([
    kir(code, 30),
    ust('cfg', code, { sur: 'ustoz' }),
    ust('cfg', code, { o: { tm: 30 } }),
  ]);
  let B = (await xost(code)).board;
  assert.deepEqual(sanoq(B), [10, 10, 10]);
  const x = B[0];
  const yangi = (x.tm + 1) % 3;
  assert.equal((await so('web.live.oyinchi', { token: BEGONA, code, n: x.n, tm: yangi })).err, 'own');
  assert.equal((await ust('oyinchi', code, { n: x.n, tm: 3 })).err, 'tm');
  assert.equal((await ust('oyinchi', code, { n: x.n, tm: yangi })).ok, 1);
  B = (await xost(code)).board;
  assert.equal(B.find(p => p.n === x.n).tm, yangi);
  // chiqarilgan o'yinchining joyiga yangi kelgan tushadi
  const y = B.find(p => p.tm === (x.tm + 2) % 3);
  assert.equal((await ust('kick', code, { n: y.n })).n, 1);
  const yp = J.find(j => j.n === y.n).pid;
  assert.equal((await so('live.state', { code, pid: yp })).chiq, 1, 'telefon chiqarilganini biladi');
  const qayta = await so('live.join', { code, token: TT[J.findIndex(j => j.n === y.n)] });
  assert.equal(qayta.err, 'ban');
  await ust('next', code);
  assert.equal((await ust('oyinchi', code, { n: x.n, tm: x.tm })).err, 'phase', 'ochiq savolda ko‘chirilmaydi');
  await ust('next', code);
  assert.equal((await ust('oyinchi', code, { n: x.n, tm: x.tm })).ok, 1, 'javob ochilgach mumkin');
  await ust('oyinchi', code, { n: x.n, tm: yangi });
  // keyingi o'yin: ko'chirilgan o'yinchi o'z jamoasida
  await och({ tm: 20, jam: 3 }, { code });
  assert.equal((await xost(code)).board.find(p => p.n === x.n).tm, yangi);
  // jamoalar soni o'zgarsa — qayta teng bo'linadi
  await och({ tm: 20, jam: 2 }, { code });
  assert.deepEqual(sanoq((await xost(code)).board).sort(), [14, 15]);
}
// zanjir xonasi: birga kirish, ko'chirish, dars davomida jamoa saqlanadi
{
  const z = { token: T, sets: ['jh-m13'], chain: [{ k: 'race', n: 5 }], teams: 2 };
  const { code } = await so('web.live.new', z);
  assert.ok(code);
  await kir(code, 30);
  let B = (await xost(code)).board;
  assert.deepEqual(sanoq(B), [15, 15]);
  const x = B[0];
  assert.equal((await ust('oyinchi', code, { n: x.n, tm: 1 - x.t })).ok, 1);
  B = (await xost(code)).board;
  assert.equal(B.find(p => p.n === x.n).t, 1 - x.t);
  assert.equal((await so('web.live.new', { ...z, code })).qayta, 1);
  B = (await xost(code)).board;
  assert.ok(B.every(p => p.t != null) && B.find(p => p.n === x.n).t === 1 - x.t, 'keyingi o‘yinda ham jamoali');
}

// ---- ism: filtr, ustoz tuzatishi, laqab
{
  let code = await och({ tm: 20 });
  const yomon = await so('live.join', { code, token: await tok(1500, 'Jalab Bola') });
  const sid = await so('live.join', { code, token: await tok(1501, 'Siddiq Sikandarov') });
  assert.equal(sid.n, 'Siddiq Sikandarov', 'haqiqiy ism ushlanmaydi');
  assert.ok(yomon.ok && !/jalab/i.test(yomon.n));
  let B = (await xost(code)).board;
  assert.equal(B.find(p => p.n === yomon.n).hn, 'Jalab Bola', 'ustoz asl ismni ko‘radi');
  assert.ok(
    (await so('live.state', { code })).board.every(p => !p.hn),
    'boshqalar ko‘rmaydi',
  );
  assert.equal((await so('web.live.oyinchi', { token: BEGONA, code, n: yomon.n, nom: 'X Y' })).err, 'own');
  assert.equal((await ust('oyinchi', code, { n: yomon.n, nom: ' ' })).err, 'name');
  assert.equal((await ust('oyinchi', code, { n: yomon.n, nom: 'Siddiq Sikandarov' })).n, 'Siddiq Sikandarov 2');
  assert.equal((await so('live.state', { code, pid: yomon.pid })).me.n, 'Siddiq Sikandarov 2');
  assert.equal(
    (await so('live.laqab', { code, pid: sid.pid, n: 'Lochin' })).err,
    'phase',
    'laqabsiz xonada tanlanmaydi',
  );
  // zanjir xonasida ham filtr bor
  const z = await so('web.live.new', { token: T, sets: ['jh-m13'], chain: [{ k: 'race', n: 5 }] });
  assert.ok(!/jalab/i.test((await so('live.join', { code: z.code, token: await tok(1500, 'Jalab Bola') })).n));

  code = await och({ tm: 20, ism: 'laqab' });
  const [a, b] = await kir(code, 2);
  assert.ok(a.n !== 'Talaba 0' && a.n !== b.n);
  assert.equal((await so('live.laqab', { code, pid: a.pid, n: 'qo‘t0q' })).err, 'name');
  assert.equal((await so('live.laqab', { code, pid: a.pid, n: b.n })).err, 'band');
  assert.equal((await so('live.laqab', { code, pid: a.pid, n: '  Oq   Bars ' })).n, 'Oq Bars');
  B = (await xost(code)).board;
  assert.equal(B.find(p => p.n === 'Oq Bars').hn, 'Talaba 0');
  await ust('next', code);
  assert.equal((await so('live.laqab', { code, pid: a.pid, n: 'Boshqa' })).err, 'phase');
  // hamma birga kiradi — laqablar takrorlanmaydi
  for (let k = 0; k < 10; k++) {
    const L = await kir(await och({ tm: 20, ism: 'laqab' }), TT.length);
    assert.equal(new Set(L.map(x => x.n)).size, TT.length, 'bir vaqtda kirganlarga alohida laqab');
  }
}
console.log('mexanika.unit: hammasi o‘tdi');
