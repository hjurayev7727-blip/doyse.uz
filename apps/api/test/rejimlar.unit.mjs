// 16.12: jonli o'yinning har rejimi 30 soxta o'yinchi bilan, haqiqiy worker ustida (brauzersiz).
// Tekshiriladi: savol oqimi, to'g'ri/xato, ball yig'indisi, uzilib qaytish, pauza, o'tkazib yuborish, jamoa, maqsad.
// node --import ./test/_cfstub.mjs test/rejimlar.unit.mjs
import assert from 'node:assert/strict';
import { N, GID, so, sur, xona, jadval } from './_sinf.mjs';
import { ZK } from '../src/zanjir.mjs';

const hamma = Array.from({ length: N }, (_, i) => i);
const bilan = q => ({ gid: GID, ...q });
/** Ustoz ko'radigan to'liq savol (javobi bilan). */
const javobi = async (X, i) => (await X.amal('web.live.cfg', { qq: i })).q1;
/** i-o'yinchining i-savolga javobi: uchdan biri xato javob beradi. */
const tanla = (q, i, k) => ((i + k) % 3 ? q.c : (q.c + 1) % q.o.length);
const teng = (X, s, izoh) =>
  assert.deepEqual(
    jadval(s),
    Object.fromEntries(X.P.map(p => [p.n, p.s])),
    izoh + ': jadvaldagi ball javoblar yig‘indisiga teng',
  );
/** Lobbydan birinchi savolgacha. */
async function boshla(X) {
  await X.keyingi();
  const s = await X.host();
  assert.equal(s.board.length, N, '30 o‘yinchi xonada');
  return s;
}
async function javob(X, i, q) {
  const r = await X.tel(i, 'live.ans', q);
  if (r.ok) X.P[i].s += r.d || 0;
  return r;
}

/* ---------- 1. Birga o'ynash: sahnalar, parallel javob, uzilish ---------- */
for (const sc of ['', 'race', 'tower']) {
  const X = await xona(bilan({ sc, o: { tm: 20, mk: 'q', mv: 5 } }));
  let s = await boshla(X);
  for (let k = 0; k < 5; k++) {
    assert.equal(s.ph + s.i, 'q' + k, sc + ': savol ketma-ketligi');
    assert.equal(s.q.c, undefined, 'to‘g‘ri javob savol paytida chiqmaydi');
    const q = await javobi(X, k);
    const R = await Promise.all(hamma.map(i => javob(X, i, { j: tanla(q, i, k) })));
    for (const [i, r] of R.entries()) assert.equal(r.right, (i + k) % 3 ? 1 : 0, 'to‘g‘ri/xato belgisi');
    if (k === 2) {
      // telefon o'chib qaytdi: shu o'yinchi, balli joyida; ikkinchi javob qabul qilinmaydi
      const q0 = await X.kir(7);
      assert.equal(q0.pid, X.P[7].pid, 'qayta kirgan — o‘sha o‘yinchi');
      assert.equal((await X.tel(7, 'live.ans', { j: 0 })).dup, 1, 'ikkinchi javob hisoblanmaydi');
      assert.equal((await X.tel(7, 'live.state')).me.s, X.P[7].s, 'qaytganda ball joyida');
    }
    s = await X.host();
    assert.equal(s.ph, 'rev', 'hamma javob bergach javob ochiladi');
    assert.equal(
      s.dist.reduce((a, x) => a + x, 0),
      N,
      'taqsimotda 30 javob',
    );
    teng(X, s, sc + ' ' + k);
    await X.keyingi();
    s = await X.host();
  }
  assert.equal(s.ph, 'end');
  assert.equal(s.rep.rows.length, N);
  assert.equal(s.rep.n, 5);
}

/* ---------- 2. Hamma savol turi, ballsizlari bilan ---------- */
{
  const qs = [
    { tur: 'test', q: 'Test savoli', o: ['a', 'b', 'c'], c: 1 },
    { tur: 'tf', q: 'Rost savoli', c: 1 },
    { tur: 'yoz', q: 'Yozma savol', w: 'JINOYAT' },
    { tur: 'sl', q: 'Son savoli', mn: 0, mx: 100, v: 18, tol: 1 },
    { tur: 'tr', q: 'Tartib savoli', o: ['bir', 'ikki', 'uch'] },
    { tur: 'so', q: 'So‘rovnoma', o: ['ha', 'yo‘q'] },
    { tur: 'bu', q: 'So‘z buluti' },
  ];
  const ok = (k, s) =>
    [
      { j: 1 },
      { j: 1 },
      { w: 'jinoyat' },
      { v: 18 },
      { ord: ['bir', 'ikki', 'uch'].map(x => s.q.o?.indexOf(x)) },
      { j: 0 },
      { txt: 'adolat' },
    ][k];
  const xato = k => [{ j: 0 }, { j: 0 }, { w: 'boshqa' }, { v: 90 }, null, { j: 1 }, { txt: 'qonun' }][k];
  const X = await xona({ qs, faqatOz: 1, o: { tm: 20, sr: 1 } });
  let s = await boshla(X);
  for (let k = 0; k < qs.length; k++) {
    assert.equal(s.ph + s.i, 'q' + k);
    const ord = ok(4, s).ord;
    const R = await Promise.all(
      hamma.map(i => javob(X, i, i % 2 ? ok(k, s) : k === 4 ? { ord: [...ord].reverse() } : xato(k))),
    );
    R.forEach((r, i) => {
      if (k > 4) assert.deepEqual([r.right, r.d], [null, 0], 'so‘rovnoma va bulut — ballsiz');
      else if (k === 2 && i % 2 === 0) assert.equal(r.no, 1, 'yozma javob — qayta urinish mumkin');
      else assert.equal(r.right, i % 2, qs[k].tur + ': to‘g‘ri/xato');
    });
    if (k === 2) sur(22_000); // yarmi topolmadi — vaqt tugaydi
    s = await X.host();
    assert.equal(s.ph, 'rev', qs[k].tur);
    teng(X, s, qs[k].tur);
    await X.keyingi();
    s = await X.host();
  }
  assert.equal(s.ph, 'end');
  const b = s.board.find(x => x.n === X.P[1].n);
  assert.equal(b.ok, 7, 'hammasini topgan o‘yinchi');
}

/* ---------- 3. Pauza va o'tkazib yuborish ---------- */
{
  const X = await xona(bilan({ o: { tm: 20, mk: 'q', mv: 3 } }));
  await boshla(X);
  let q = await javobi(X, 0);
  await X.amal('web.live.pauza', { on: 1 });
  sur(120_000);
  assert.equal((await X.host()).ph, 'q', 'pauzada vaqt tugamaydi');
  assert.equal((await X.tel(0, 'live.ans', { j: q.c })).err, 'pauza');
  await X.amal('web.live.pauza', { on: 0 });
  const R = await Promise.all(hamma.map(i => X.tel(i, 'live.ans', { j: q.c })));
  assert.ok(
    R.every(r => r.d > 900),
    'pauza tezlik ballini yemaydi',
  );
  await X.amal('web.live.otkaz');
  let s = await X.host();
  assert.equal(s.ph + s.i, 'q1');
  assert.ok(
    s.board.every(x => x.s === 0),
    'o‘tkazib yuborilgan savol balli qaytarildi',
  );
  q = await javobi(X, 1);
  await Promise.all(hamma.map(i => javob(X, i, { j: tanla(q, i, 1) })));
  s = await X.host();
  teng(X, s, 'o‘tkazishdan keyin');
  const b = s.board.find(x => x.n === X.P[0].n);
  assert.deepEqual([b.ok, b.no], [1, 0], 'o‘tkazilgan savol hisobga kirmaydi');
}

/* ---------- 4. Jamoa: teng bo'linish, jamoa balli ---------- */
{
  const X = await xona(bilan({ o: { tm: 20, mk: 'q', mv: 3, jam: 3 } }));
  let s = await boshla(X);
  const soni = [0, 1, 2].map(t => s.board.filter(x => x.tm === t).length);
  assert.deepEqual(soni, [10, 10, 10], 'parallel kirgan 30 talaba teng bo‘lindi');
  for (let k = 0; k < 3; k++) {
    const q = await javobi(X, k);
    await Promise.all(hamma.map(i => javob(X, i, { j: X.P[i].tm === 1 ? q.c : tanla(q, i, k) })));
    s = await X.host();
    teng(X, s, 'jamoa');
    await X.keyingi();
    s = await X.host();
  }
  const b = [0, 1, 2].map(t => s.board.filter(x => x.tm === t).reduce((a, x) => a + x.s, 0));
  assert.equal(b.indexOf(Math.max(...b)), 1, 'hammasini topgan jamoa birinchi');
}

/* ---------- 5. Hamkorlik: bitta jamoa — bitta javob ---------- */
{
  const X = await xona(bilan({ o: { tm: 20, mk: 'q', mv: 3, jam: 3, hk: 1 } }));
  let s = await boshla(X);
  const jami = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const q = await javobi(X, k);
    const K = await Promise.all(hamma.map(i => X.tel(i, 'live.state')));
    for (const t of [0, 1, 2]) {
      const a = hamma.filter(i => X.P[i].tm === t);
      assert.equal(new Set(a.flatMap(i => K[i].me.ko)).size, q.o.length, 'jamoa birga hamma variantni ko‘radi');
      const i = a.find(i => K[i].me.ko.includes(q.c));
      const r = await X.tel(i, 'live.ans', { j: q.c });
      assert.equal(r.right, 1);
      jami[t] += r.d;
    }
    s = await X.host();
    assert.equal(s.ph, 'rev', 'har jamoadan bitta javob yetadi');
    for (const x of s.board) assert.equal(x.s, jami[x.tm], 'jamoadoshlar balli bir xil');
    await X.keyingi();
    s = await X.host();
  }
  assert.equal(s.ph, 'end');
}

/* ---------- 6. O'z tezligida ---------- */
{
  const X = await xona(bilan({ o: { tm: 20, rj: 'self', mk: 'q', mv: 4 } }));
  let s = await boshla(X);
  const Q = await Promise.all([0, 1, 2, 3].map(i => javobi(X, i)));
  const tezlik = i => (i % 5 === 0 ? 2 : 4); // har beshinchisi yarmida to'xtaydi
  await Promise.all(
    hamma.map(async i => {
      for (let k = 0; k < tezlik(i); k++) {
        const z = await X.tel(i, 'live.state');
        assert.equal(z.i, k, 'har kim o‘z savolida');
        assert.equal((await javob(X, i, { j: tanla(Q[k], i, k) })).right, (i + k) % 3 ? 1 : 0);
      }
    }),
  );
  s = await X.host();
  assert.equal(s.ph, 'q', 'tugatmaganlar kutiladi');
  teng(X, s, 'o‘z tezligida');
  // telefoni o'chgan talaba ikkinchi savoldan davom etadi
  assert.equal((await X.kir(5)).pid, X.P[5].pid);
  assert.equal((await X.tel(5, 'live.state')).i, 2, 'qaytganda o‘z savolidan davom etadi');
  await Promise.all(
    hamma
      .filter(i => tezlik(i) === 2)
      .map(async i => {
        for (const k of [2, 3]) {
          await X.tel(i, 'live.state');
          await javob(X, i, { j: Q[k].c });
        }
      }),
  );
  s = await X.host();
  assert.equal(s.ph, 'end', 'hamma tugatgach yakunlanadi');
  teng(X, s, 'o‘z tezligida yakun');
  assert.equal(s.board.find(x => x.n === X.P[0].n).ok, 3);
}

/* ---------- 7. Savol taxtasi ---------- */
{
  const X = await xona(bilan({ o: { tm: 20, rj: 'tx' } }));
  let s = await boshla(X);
  assert.equal(s.ph, 'tx');
  const kat = s.tx.flatMap(g => g.q);
  for (const [n, c] of kat.entries()) {
    assert.ok((await X.amal('web.live.pick', { i: c.i })).ok);
    assert.equal((await X.amal('web.live.pick', { i: c.i })).err, 'phase', 'ikki marta bosilsa bitta savol');
    const q = await javobi(X, c.i);
    const R = await Promise.all(hamma.map(i => javob(X, i, { j: tanla(q, i, n) })));
    assert.ok(
      R.every(r => r.d === (r.right ? c.v : 0)),
      'ball — katak qiymati',
    );
    assert.equal((await X.host()).ph, 'rev');
    await X.keyingi();
    s = await X.host();
    teng(X, s, 'taxta');
    if (n + 1 < kat.length) assert.equal(s.ph, 'tx');
  }
  assert.equal(s.ph, 'end', 'hamma katak ochilgach yakun');
}

/* ---------- 8. Maqsad: ball va vaqt ---------- */
{
  const X = await xona(bilan({ o: { tm: 0, tz: 0, mk: 's', mv: 2000 } }));
  let s = await boshla(X);
  for (let k = 0; k < 2; k++) {
    const q = await javobi(X, k);
    await Promise.all(hamma.map(i => javob(X, i, { j: q.c })));
    await X.host();
    await X.keyingi();
    s = await X.host();
  }
  assert.equal(s.ph, 'end', '2000 ballga yetgach yakun');
  const Y = await xona(bilan({ o: { tm: 20, mk: 't', mv: 1 } }));
  await boshla(Y);
  sur(61_000);
  assert.equal((await Y.host()).ph, 'rev');
  await Y.keyingi();
  assert.equal((await Y.host()).ph, 'end', 'bir daqiqalik o‘yin vaqtida tugadi');
}

/* ---------- 9. Zanjir: 23 mexanikaning hammasi, 30 o'yinchi parallel ---------- */
{
  const X = await xona({ chain: ZK.map(k => ({ k, n: 2 })), sets: ['jh-m13'], teams: 2 });
  await X.keyingi();
  for (const [st, k] of ZK.entries()) {
    let s = await X.host();
    assert.deepEqual([s.ph, s.st, s.chain[s.st].k], ['play', st, k]);
    await Promise.all(
      hamma.map(async i => {
        for (let n = 0; n < 2; n++) {
          const r = await X.tel(i, 'live.hit', { st, ok: (i + n + st) % 3 ? 1 : 0, q: 'Savol' });
          assert.ok(r.ok, k + ': ' + JSON.stringify(r));
          X.P[i].s += r.d;
        }
        if (st === 3 && i === 4) assert.equal((await X.kir(4)).pid, X.P[4].pid, 'zanjirda ham qaytib kiradi');
        await X.tel(i, 'live.fin', { st });
      }),
    );
    s = await X.host();
    assert.equal(s.ph, st + 1 < ZK.length ? 'gap' : 'end', k + ': hamma tugatgach bosqich yopiladi');
    assert.equal(s.log.length, st + 1, 'bosqich jurnalga bir marta yozildi');
    teng({ P: X.P.map((p, i) => ({ ...p, n: p.n || 'Talaba ' + (i + 1) })) }, s, k);
    if (s.ph === 'gap') await X.keyingi();
  }
}

/* ---------- 10. Hamkorlikda hamma bir lahzada bosadi; o'z tezligida hisobot; ikki qurilmadan yakunlash ---------- */
{
  const X = await xona(bilan({ o: { tm: 20, tz: 0, mk: 'q', mv: 3, jam: 3, hk: 1 } }));
  await boshla(X);
  const q = await javobi(X, 0);
  const K = await Promise.all(hamma.map(i => X.tel(i, 'live.state')));
  await Promise.all(hamma.map(i => X.tel(i, 'live.ans', { j: K[i].me.ko.includes(q.c) ? q.c : K[i].me.ko[0] })));
  const s = await X.host();
  for (const t of [0, 1, 2])
    assert.equal(new Set(s.board.filter(x => x.tm === t).map(x => x.s)).size, 1, 'jamoadoshlar balli bir xil');

  const Y = await xona(bilan({ o: { tm: 20, rj: 'self', mk: 'q', mv: 4 } }));
  await boshla(Y);
  for (let k = 0; k < 4; k++) {
    const { c } = await javobi(Y, k);
    await Promise.all(hamma.map(async i => (await Y.tel(i, 'live.state'), Y.tel(i, 'live.ans', { j: c }))));
  }
  const z = await Y.host();
  assert.deepEqual([z.ph, z.rep.n, z.rep.rows[0].a], ['end', 4, [1, 1, 1, 1]], 'hisobotda hamma savol');

  const les = (
    await so('web.dars.save', {
      token: X.T,
      les: { nm: 'Dars', set: 'jh-m13', sg: [{ t: 'zanjir', k: 'quiz', name: 'V', n: 3 }] },
    })
  ).les;
  const L = { token: X.T, id: les.id, i: 0, code: X.code, codes: [X.code] };
  await so('web.dars.live', L);
  const R = await Promise.all([1, 2].map(() => so('web.dars.live', { ...L, end: 1 })));
  assert.equal(R.filter(r => r.ok).length, 1);
  assert.equal((await so('web.dars.runs', { token: X.T })).runs.length, 1, 'natija bir marta saqlanadi');
}

console.log('rejimlar.unit: hammasi o‘tdi');
process.exit(0);
