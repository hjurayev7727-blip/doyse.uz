// 22.10 (docs/QARORLAR-REJIM-DUEL.md): «Har kim o'zi» rejimi va Swiss Duel (hamma juftlikda → yarim final/final, qolganlar tomosha).
// node test/rejim.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
const BASE = 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

// ---- 1) oddiy guruh, «Har kim o'zi» + Duel (12–15 savol) ----
const lg0 = JSON.stringify((await A({ a: 'cfg' })).groups['104']?.liga || null);
let r = await A({
  a: 'ses.open',
  gr: '104',
  mid: 'm01',
  solo: 1,
  plan: [
    { k: 'Q', n: 10 },
    { k: 'D', n: 15 },
  ],
});
ok(r.ok && r.room, 'solo xona ochildi', r);
const ROOM = r.room;
const N = 7,
  sids = Array.from({ length: N }, (_, i) => 'sidrejim0000000' + i),
  names = [
    'Aziza Karimova',
    'Bekzod Tursunov',
    'Dilnoza Yoldosheva',
    'Elyor Rahimov',
    'Feruza Abdullayeva',
    'Gayrat Sobirov',
    'Hilola Nazarova',
  ];
for (let i = 0; i < N; i++) {
  r = await api({ a: 'join', room: ROOM, sid: sids[i], team: 'BAYT', name: names[i] });
  if (r.err === 'pend') {
    await A({ a: 'ses.approve', room: ROOM, sid: sids[i] });
    r = await api({ a: 'join', room: ROOM, sid: sids[i], team: 'BAYT', name: names[i] });
  }
  ok(r.ok && r.team === names[i], 'solo: jamoa = ism (' + names[i] + ')', r);
}
r = await api({ a: 'st', room: ROOM, sid: sids[0] });
ok(r.ok && r.ind === 1, 'telefon: ind', r.ind);

const P0 = await A({ a: 'ses.pult', room: ROOM }),
  plan = P0.plan || {},
  dS = Object.keys(plan).find(s => plan[s] === 'D');
ok(dS, 'rejada Duel bor', plan);
const SI = ['a', 'b', 'c', 'd', 'z'].indexOf(dS);
// kuch: i kichik — ko'proq to'g'ri (har savolga to'g'ri javob ses.pult dan)
const answer = async (idx, who) => {
  const p = await A({ a: 'ses.pult', room: ROOM }),
    c = p.q?.c;
  const out = {};
  for (const i of who) {
    const good = (idx + i) % (i + 2) !== 0 || i === 0;
    out[i] = await api({
      a: 'ans',
      room: ROOM,
      sid: sids[i],
      q: p.st?.oid || p.q?.id,
      v: good ? c : (Number(c) + 1) % 4,
    });
  }
  return out;
};
let qn = 0,
  sfIdx = -1;
for (let idx = 0; idx < 15; idx++) {
  r = await A({ a: 'ses.push', room: ROOM, ph: 'q', si: SI, idx });
  if (r.err === 'idx') break;
  ok(r.ok, 'push ' + idx, r);
  qn = idx + 1;
  const st = await api({ a: 'st', room: ROOM, sid: sids[0] }),
    d = st.duel;
  if (idx === 0) {
    ok(d && d.sw && d.ph === 'sw' && d.k === 0, '1-raund: Swiss', d);
    ok(d && d.p.length === 4 && d.p.filter(x => x[1] === '~').length === 1, '7 kishi: 3 juft + 1 soya', d && d.p);
    ok(d && new Set(d.p.flat().filter(x => x !== '~')).size === 7, 'hamma juftlikda', d && d.p);
  }
  if (d && d.ph === 'sf' && sfIdx < 0) {
    sfIdx = idx;
    ok(d.on.length === 4 && d.p.length === 2, 'yarim final: 4 kishi, 2 juft', d);
    const watcher = names.findIndex(n => !d.on.includes(n)),
      wi = watcher;
    const p = await A({ a: 'ses.pult', room: ROOM });
    r = await api({ a: 'ans', room: ROOM, sid: sids[wi], q: p.q?.id, v: p.q?.c });
    ok(r.err === 'watch', 'tomoshabin javob bera olmaydi', r);
    ok(p.cnt.act === 4 && p.duel?.ph === 'sf', 'pult: faqat maydondagilar kutiladi', p.cnt);
    const on = d.on.map(n => names.indexOf(n));
    await answer(idx, on);
    continue;
  }
  if (d && d.ph === 'f') {
    ok(d.on.length === 2 && d.p.length === 1, 'final: 2 kishi', d);
    await answer(
      idx,
      d.on.map(n => names.indexOf(n)),
    );
    continue;
  }
  await answer(idx, [...Array(N).keys()]);
  if (idx % 3 === 2) {
    r = await A({ a: 'ses.push', room: ROOM, ph: 'q', si: SI, idx, reveal: 1 });
  }
}
ok(qn % 3 === 0 && qn >= 9, 'Duel savollari 3 ga karrali (' + qn + ')', qn);
ok(sfIdx === qn - 6, 'yarim final oxiridan oldingi raund', [sfIdx, qn]);
const bv = await A({ a: 'dk.view', room: ROOM });
ok(bv.x && bv.x.dz && bv.x.dz.ph === 'f', 'doska: joriy raund hisobi (dz)', bv.x && bv.x.dz);
r = await A({ a: 'ses.push', room: ROOM, ph: 'se', si: SI, idx: qn - 1 });
r = await api({ a: 'st', room: ROOM, sid: sids[0] });
ok(r.res?.duel?.sw && r.res.duel.champ, 'bosqich yakuni: Swiss chempioni', r.res?.duel);
r = await A({ a: 'ses.end', room: ROOM });
ok(
  r.ok && r.rec?.solo === 1 && r.rec.studs.length === N,
  'yakun: solo yozuv',
  r.rec && { solo: r.rec.solo, n: r.rec.studs.length },
);
ok(
  JSON.stringify((await A({ a: 'cfg' })).groups['104']?.liga?.cum || {}) === JSON.stringify(JSON.parse(lg0)?.cum || {}),
  'jamoa ligasi o‘zgarmadi',
);

// ---- 2) ma'ruza + «Har kim o'zi»: jamoa = «Ism · guruh», hisobot va doskada guruhlar ----
r = await A({ a: 'ses.open', gr: '104', lec: ['104', '105'], solo: 1, mid: 'm01', plan: [{ k: 'Q', n: 10 }] });
ok(r.ok && r.room, 'ma’ruza solo ochildi', r);
const LR = r.room;
r = await api({ a: 'join', room: LR, sid: 'sidlecsolo00001', team: '104', name: 'Yangi Talaba' });
ok(r.ok && r.team === 'Yangi Talaba · 104', 'ma’ruza solo: «Ism · 104»', r);
r = await api({ a: 'join', room: LR, sid: 'sidlecsolo00002', team: '105', name: 'Ikkinchi Talaba' });
ok(r.ok && r.team === 'Ikkinchi Talaba · 105', '105', r);
const pq = await A({ a: 'ses.push', room: LR, ph: 'q', si: 0, idx: 0 }),
  lp = await A({ a: 'ses.pult', room: LR });
await api({ a: 'ans', room: LR, sid: 'sidlecsolo00001', q: lp.q?.id, v: lp.q?.c });
await api({ a: 'ans', room: LR, sid: 'sidlecsolo00002', q: lp.q?.id, v: (Number(lp.q?.c) + 1) % 4 });
await A({ a: 'ses.push', room: LR, ph: 'q', si: 0, idx: 0, reveal: 1 });
r = await A({ a: 'dk.view', room: LR });
ok(
  r.x?.grp?.length === 2 &&
    r.x.grp.find(g => g.g === '104').m === 1 &&
    !(r.x.race || []).length &&
    r.x.top?.length === 2,
  'doska: TOP va guruhlar o‘rtachasi',
  r.x && { grp: r.x.grp, race: r.x.race },
);
ok(
  r.x.top[0].e === 1 && r.x.top[0].ok === 1 && r.x.top[1].ok === 0 && r.x.acc === undefined,
  'doska: aniqlik (to‘g‘ri / tushgan savol), yakun bloki hali yo‘q',
  r.x.top,
);
r = await A({ a: 'ses.report', room: LR });
ok(
  r.ok &&
    r.lec?.find(g => g.g === '104')?.x === 1 &&
    r.lec.find(g => g.g === '105')?.x === 1 &&
    r.lec.every(g => g.r > 0),
  'ma’ruza hisoboti: guruhlar kesimi',
  r.lec,
);
await A({ a: 'ses.end', room: LR });
r = await A({ a: 'dk.view', room: LR });
ok(
  r.x?.acc === 50 && r.x.exn === 0 && r.x.hard?.length === 1 && r.x.hard[0].p === 50 && r.x.hard[0].q,
  'doska yakuni: guruh aniqligi, chiqishlar, eng qiyin savol',
  r.x && { acc: r.x.acc, exn: r.x.exn, hard: r.x.hard, ended: r.ended },
);

// ---- 3) DHN (arena, bitta jamoali guruh): Quiz + Duel, «Har kim o'zi» + akademik guruhlar; jamoa ligasiga to'kilmaydi ----
await A({ a: 'dhn.setup' }); // test bazasida DHN guruhi
const lgD = JSON.stringify((await A({ a: 'cfg' })).groups['DHN']?.liga?.cum || {});
r = await A({
  a: 'ses.open',
  gr: 'DHN',
  mid: 'dmx',
  ts: ['d01', 'd02', 'd03'],
  solo: 1,
  ag: ['101', '102'],
  plan: [
    { k: 'Q', n: 10 },
    { k: 'D', n: 15 },
  ],
});
ok(r.ok && r.room && r.fan === 'dhn', 'DHN: Quiz + Duel ochildi', r);
const DR = r.room,
  DP = await A({ a: 'ses.pult', room: DR });
ok(DP.plan && Object.values(DP.plan).join() === 'Q,D', 'DHN reja: Quiz, Duel', DP.plan);
r = await api({ a: 'room', room: DR });
ok(r.ag === 1 && r.teams.join() === '101,102', 'xona: akademik guruhlar ro‘yxati', r);
r = await api({ a: 'join', room: DR, sid: 'siddhnsolo00001', name: 'Dhn Birinchi' });
ok(r.err === 'team', 'akademik guruh so‘raladi', r);
r = await api({ a: 'join', room: DR, sid: 'siddhnsolo00001', name: 'Dhn Birinchi', ag: '101' });
if (r.err === 'pend') {
  await A({ a: 'ses.approve', room: DR, sid: 'siddhnsolo00001' });
  r = await api({ a: 'join', room: DR, sid: 'siddhnsolo00001', name: 'Dhn Birinchi', ag: '101' });
}
ok(r.ok && r.team === 'Dhn Birinchi · 101' && r.tmp === 1, 'DHN solo: «Ism · 101», tmp', r);
r = await api({ a: 'join', room: DR, sid: 'siddhnsolo00002', name: 'Dhn Ikkinchi', team: 'DHN', ag: '102' });
if (r.err === 'pend') {
  await A({ a: 'ses.approve', room: DR, sid: 'siddhnsolo00002' });
  r = await api({ a: 'join', room: DR, sid: 'siddhnsolo00002', name: 'Dhn Ikkinchi', ag: '102' });
}
ok(r.ok && r.team === 'Dhn Ikkinchi · 102', 'ikkinchi talaba 102', r);
await A({ a: 'ses.push', room: DR, ph: 'q', si: 0, idx: 0 });
const dq = await A({ a: 'ses.pult', room: DR });
ok(dq.q && dq.q.typ !== 'tf', 'Quiz: variantli savol', dq.q && dq.q.typ);
await api({ a: 'ans', room: DR, sid: 'siddhnsolo00001', q: dq.q.id, v: dq.q.c });
await api({ a: 'ans', room: DR, sid: 'siddhnsolo00002', q: dq.q.id, v: (Number(dq.q.c) + 1) % 4 });
await A({ a: 'ses.push', room: DR, ph: 'q', si: 0, idx: 0, reveal: 1 });
r = await A({ a: 'dk.view', room: DR });
ok(
  r.x?.grp?.length === 2 && r.x.grp.every(g => g.m === 1),
  'doska: akademik guruhlar o‘rtachasi',
  r.x ? { grp: r.x.grp, ph: r.ph, rev: r.reveal, stg: r.stg } : r,
);
r = await A({ a: 'ses.report', room: DR });
ok(
  r.ok && r.ag?.length === 2 && r.solo === 1 && /101/.test(r.text) && /TOP-10/.test(r.text),
  'hisobot: akademik guruhlar kesimi, TOP-10',
  r.text,
);
// 22.10: arenada Duel juftligi (avval !r.fan sharti tufayli Duel ishlamas edi)
{
  const dP = await A({ a: 'ses.pult', room: DR }),
    dSi = ['a', 'b', 'c', 'd', 'z'].indexOf(Object.keys(dP.plan).find(k => dP.plan[k] === 'D'));
  await A({ a: 'ses.push', room: DR, ph: 'q', si: dSi, idx: 0 });
  const ds = await api({ a: 'st', room: DR, sid: 'siddhnsolo00001' });
  ok(ds.duel && ds.duel.sw && ds.duel.p.length >= 1, 'DHN: Duel juftligi bor', ds.duel);
}
r = await A({ a: 'ses.end', room: DR });
ok(r.ok, 'DHN yakun', r.err);
ok(JSON.stringify((await A({ a: 'cfg' })).groups['DHN']?.liga?.cum || {}) === lgD, 'DHN jamoa ligasi o‘zgarmadi');

// ---- 4) jamoa = akademik guruh (solo emas): 104 da 101/102 jamoalar ----
r = await A({ a: 'ses.open', gr: '104', mid: 'm01', ag: ['101'], plan: [{ k: 'Q', n: 10 }] });
ok(r.err === 'ag', 'jamoa rejimida kamida 2 akademik guruh', r);
r = await A({ a: 'ses.open', gr: '104', mid: 'm01', ag: ['101', '102'], plan: [{ k: 'Q', n: 10 }] });
const GR4 = r.room;
r = await api({ a: 'join', room: GR4, sid: sids[0], name: names[0], team: 'BAYT', ag: '102' });
if (r.err === 'pend') {
  await A({ a: 'ses.approve', room: GR4, sid: sids[0] });
  r = await api({ a: 'join', room: GR4, sid: sids[0], name: names[0], ag: '102' });
}
ok(r.ok && r.team === '102' && r.tmp === 1, 'jamoa = akademik guruh 102', r);
r = await api({ a: 'st', room: GR4, sid: sids[0] });
ok(r.teams?.join() === '101,102' && !r.ind, 'telefon: jamoalar = akademik guruhlar', r.teams);
const lg4 = JSON.stringify((await A({ a: 'cfg' })).groups['104']?.liga?.cum || {});
await A({ a: 'ses.end', room: GR4 });
ok(
  JSON.stringify((await A({ a: 'cfg' })).groups['104']?.liga?.cum || {}) === lg4,
  'akademik guruhlar — jamoa ligasiga yozilmadi',
);

// ---- 5) panel tezligi: arxivning yengil ro'yxati ----
r = await A({ a: 'arch.list', slim: 1 });
const full = await A({ a: 'arch.list' });
ok(
  r.ok &&
    r.list.length === full.list.length &&
    r.list[0].id &&
    r.list[0].gr &&
    !r.list[0].studs &&
    JSON.stringify(r).length < JSON.stringify(full).length / 3,
  'arch.list slim: studs siz',
  r.list[0],
);
const LT = r.list.find(x => x.lec);
ok(!LT || Array.isArray(LT.lec), 'slim: lec massiv', LT && LT.lec);

console.log(pass + ' ✓' + (fails.length ? '\n✗ ' + fails.join('\n✗ ') : ''));
process.exit(fails.length ? 1 : 0);
