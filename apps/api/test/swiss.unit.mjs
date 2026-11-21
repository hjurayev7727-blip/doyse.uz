// 22.10 (QARORLAR-REJIM-DUEL): Swiss Duel — sof hisob (server kerak emas). node test/swiss.unit.mjs
import '../../web/site/score.js';
const SC = globalThis.SEMSCORE;
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const ids = Array.from({ length: 15 }, (_, i) => 'q' + i);
// 7 kishi (toq): kuch — i kichik bo'lsa ko'proq to'g'ri va tezroq
const N = 7,
  persons = Array.from({ length: N }, (_, i) => ({ name: 'P' + i, team: 'P' + i, ans: {} }));
for (const [i, p] of persons.entries())
  for (const [j, id] of ids.entries()) p.ans[id] = { ok: j % (N + 1 - i) === 0 ? 0 : 1, ms: 1000 + i * 300 };
const seed = persons.map(p => p.team);
let D = SC.duelX({ persons }, ids, seed, 0, 1);
ok(
  D.nr === 5 && D.sw === 3 && D.r.length === 1 && D.r[0].ph === 'sw',
  '15 savol: 3 Swiss + yarim final + final; 1-raund juftligi',
  D,
);
ok(D.r[0].m.length === 4 && D.r[0].m[3].b === '~' && D.r[0].m[3].a === 'P6', 'toq: oxirgisi soyaga qarshi', D.r[0].m);
ok(new Set(D.r[0].m.flatMap(m => [m.a, m.b]).filter(x => x !== '~')).size === 7, 'hamma o‘ynaydi');
D = SC.duelX({ persons }, ids, seed, 15, 1);
ok(D.r.length === 5 && D.r[3].ph === 'sf' && D.r[4].ph === 'f' && D.champ, 'to‘liq: chempion bor', D.champ);
const sf = D.r[3].m,
  top4 = D.st.slice(0, 4).map(x => x.t);
ok(sf[0].a === top4[0] && sf[0].b === top4[3] && sf[1].a === top4[1] && sf[1].b === top4[2], 'yarim final 1–4, 2–3', [
  sf,
  top4,
]);
ok(
  D.r[4].m[0].a === sf[0].w && D.r[4].m[0].b === sf[1].w && D.champ === D.r[4].m[0].w,
  'final — yarim final g‘oliblari',
  D.r[4],
);
// takror raqib yo'q (Swiss raundlari)
const met = {};
let rep = 0;
for (const r of D.r.filter(r => r.ph === 'sw'))
  for (const m of r.m) {
    if (m.b === '~') continue;
    const k = [m.a, m.b].sort().join();
    if (met[k]) rep++;
    met[k] = 1;
  }
ok(rep === 0, 'Swiss: bir raqib qaytarilmaydi', met);
// soya har raundda boshqa odamga
const byes = D.r.filter(r => r.ph === 'sw').map(r => r.m.find(m => m.b === '~').a);
ok(new Set(byes).size === byes.length, 'soya navbati almashadi', byes);
// kuchli birinchi o'rinda
ok(D.st[0].t === 'P0', 'kuchli (P0) Swiss jadvali boshida', D.st);
// jonli: 2-raundning 1-savolida (idx 4) — 2-raund juftligi 1-raund natijasidan
const L4 = SC.duelX({ persons }, ids, seed, 4, 1);
ok(
  L4.r.length === 2 && L4.r[0].m.every(m => m.w) && !L4.r[1].m.some(m => m.w),
  'jonli: 2-raund ochiq, natijasiz',
  L4.r,
);
// 9 savol: 1 Swiss + yarim final + final; 6 savol: faqat Swiss
ok(
  SC.duelX({ persons }, ids.slice(0, 9), seed, 9, 1)
    .r.map(r => r.ph)
    .join() === 'sw,sf,f',
  '9 savol',
);
const S6 = SC.duelX({ persons }, ids.slice(0, 6), seed, 6, 1);
ok(
  S6.r.map(r => r.ph).join() === 'sw,sw' && S6.champ === S6.st[0].t,
  '6 savol: faqat Swiss, chempion — jadval boshi',
  S6,
);
// 4 tagacha — eski tartib
const old = SC.duelX({ persons: persons.slice(0, 4) }, ids.slice(0, 9), seed.slice(0, 4), 9, 1);
ok(!old.st && old.r.length === 3 && old.champ, '4 kishi — eski 1–2, 3–4, final', old);
// score(): yarim final/finalda tomosha qilganlarning duel balli kamaymaydi
const rows = [],
  t0 = 1000;
for (const p of persons) rows.push({ kind: 'join', sid: 's' + p.name, name: p.name, team: p.team, ts: t0 });
const fin = SC.duelX({ persons }, ids, seed, 15, 1),
  on = new Set();
for (const r of fin.r) for (const m of r.m) if (r.ph !== 'sw') on.add(m.a), on.add(m.b);
for (const p of persons)
  for (const [j, id] of ids.entries()) {
    if (j >= 9 && !on.has(p.team)) continue;
    rows.push({
      kind: 'ans',
      sid: 's' + p.name,
      name: p.name,
      team: p.team,
      q: id,
      ok: p.ans[id].ok,
      ms: p.ans[id].ms,
      ts: t0 + 10 + j,
    });
  }
const shown = Object.fromEntries(ids.map((id, j) => [id, t0 + 5 + j]));
const sc = SC.score({
  rows,
  stages: { a: ids },
  plan: { a: 'D' },
  shown,
  duel: { s: 'a', seed },
  ind: 1,
  teamOf: t => t,
});
const w = sc.persons.find(p => !on.has(p.team));
ok(w && w.st.a.e === 9, 'tomoshabin: faqat Swiss savollari hisobda (9)', w && w.st.a);
ok(sc.duelChamp === fin.champ, 'score: chempion bir xil', [sc.duelChamp, fin.champ]);
// katta: 101 kishi, tez va takrorsiz
{
  const M = 101,
    P2 = Array.from({ length: M }, (_, i) => ({
      name: 'X' + i,
      team: 'X' + i,
      ans: Object.fromEntries(
        ids.map((id, j) => [id, { ok: (i * 7 + j * 3) % 5 ? 1 : 0, ms: 900 + ((i * 37) % 500) }]),
      ),
    }));
  const t = Date.now(),
    B = SC.duelX(
      { persons: P2 },
      ids,
      P2.map(p => p.team),
      15,
      1,
    ),
    dt = Date.now() - t,
    met = {};
  let rep = 0;
  for (const r of B.r.filter(r => r.ph === 'sw'))
    for (const m of r.m) {
      if (m.b === '~') continue;
      const k = [m.a, m.b].sort().join();
      if (met[k]) rep++;
      met[k] = 1;
    }
  ok(rep === 0 && B.champ && dt < 500, '101 kishi: takrorsiz, chempion, ' + dt + ' ms', { rep, dt });
}
// jamoaviy: 6 jamoa (har birida 3 kishi) — to'g'ri % bo'yicha
{
  const T = ['A', 'B', 'C', 'D', 'E', 'F'],
    P3 = [];
  T.forEach((tm, ti) => {
    for (let k = 0; k < 3; k++)
      P3.push({
        name: tm + k,
        team: tm,
        ans: Object.fromEntries(ids.map((id, j) => [id, { ok: (j + k) % (ti + 2) ? 1 : 0, ms: 1500 }])),
      });
  });
  const C = SC.duelX({ persons: P3 }, ids, T, 15, 0);
  ok(C.r.length === 5 && C.r[0].m.length === 3 && C.champ, '6 jamoa: Swiss + yarim final + final', C);
}
// 22.10: 4 tagacha ishtirokchi, 15 savol — hamma raund o'ynaladi
{
  const ph = k => SC.duelX({ persons: persons.slice(0, k) }, ids, seed.slice(0, k), 15, 1);
  const a4 = ph(4),
    a3 = ph(3),
    a2 = ph(2);
  ok(
    a4.r.map(r => r.ph).join() === 'sw,sw,sw,sf,f' && a4.champ,
    '4 kishi: 3 Swiss + yarim final + final',
    a4.r.map(r => r.ph),
  );
  ok(
    a3.r.map(r => r.ph).join() === 'sw,sw,sw,sw,f' && a3.r[4].m.length === 1 && a3.champ,
    '3 kishi: 4 Swiss (soya bilan) + final',
    a3.r.map(r => r.ph),
  );
  ok(
    a2.r.length === 5 && a2.r.every(r => r.ph === 'sw') && a2.champ === a2.st[0].t,
    '2 kishi: 5 raund o‘zaro, ko‘p yutgan',
    a2.st,
  );
  ok(
    !SC.duelX({ persons: persons.slice(0, 4) }, ids.slice(0, 9), seed.slice(0, 4), 9, 1).st,
    '4 kishi, 9 savol — eski tartib',
  );
}
// onk: server saqlagan maydon to'plami ustun (qayta hisob o'zgarsa ham)
{
  const fixed = { 3: ['P5', 'P6', 'P4', 'P3'], 4: ['P5', 'P6'] };
  const sc2 = SC.score({
    rows,
    stages: { a: ids },
    plan: { a: 'D' },
    shown,
    duel: { s: 'a', seed, onk: fixed },
    ind: 1,
    teamOf: t => t,
  });
  ok(
    sc2.persons.find(p => p.team === 'P0').st.a.e === 9,
    'onk: P0 tomoshabin deb olindi',
    sc2.persons.find(p => p.team === 'P0').st.a,
  );
}
console.log(pass + ' ✓' + (fails.length ? '\n✗ ' + fails.join('\n✗ ') : ''));
process.exit(fails.length ? 1 : 0);
