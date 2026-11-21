// 30.10 ochiq dars: node test/od.test.mjs [baseUrl]   (oldindan: sh test/reset.sh; wrangler dev --local)
// Tekshiriladi: ses.open od → maxfiy kalit (faqat pult/doska), play/add/ods, bosqich yakunida «Keyingi» xonani yopmaydi, od.bl, od.cmd navbati.
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

let o = await A({ a: 'ses.open', gr: '103', mid: 'm08', drv: 1, plan: [{ k: 'Q', n: 10 }] });
ok(o.room && !(await A({ a: 'ses.pult', room: o.room })).odk, 'oddiy seminarda kalit yo‘q');
await A({ a: 'ses.cmd', room: o.room, c: 'end' });

o = await A({
  a: 'ses.open',
  gr: '103',
  mid: 'm08',
  drv: 1,
  od: 1,
  ag: ['1-guruh', '2-guruh', '3-guruh', '4-guruh'],
  plan: [{ k: 'Q', n: 10 }],
});
const R = o.room,
  cmd = (c, v) => A({ a: 'ses.cmd', room: R, c, ...(v != null ? { v } : {}) });
let P = await A({ a: 'ses.pult', room: R });
const K = P.odk;
ok(/^[a-z0-9]{24}$/.test(K || '') && P.ods === 1, 'od: kalit va dars ekrani yoqilgan', P.odk);
const st = await api({ a: 'st', room: R });
ok(!JSON.stringify(st).includes(K), 'talaba holatida kalit yo‘q');
await api({ a: 'join', room: R, sid: 'odtestsid00001', team: '1-guruh', name: 'Ali Valiyev' });
await api({ a: 'join', room: R, sid: 'odtestsid00002', team: '3-guruh', name: 'Vali Aliyev' });
let r = await cmd('play', 0);
P = await A({ a: 'ses.pult', room: R });
ok(r.st?.ph === 'q' && r.st.kind === 'Q' && P.ods === 0, 'play: blits boshlandi, dars yashirildi', r.st);
await api({ a: 'ans', room: R, sid: 'odtestsid00001', q: P.q.id, v: P.q.c, ms: 2000 });
await api({ a: 'ans', room: R, sid: 'odtestsid00002', q: P.q.id, v: (P.q.c + 1) % 4, ms: 2000 });
const bl = await api({ a: 'od.bl', k: K });
ok(
  bl.n === 10 && bl.t.find(x => x.t === '1-guruh')?.ok === 1 && bl.t.find(x => x.t === '3-guruh')?.ok === 0,
  'od.bl: guruhlar bo‘yicha to‘g‘ri javoblar',
  bl,
);
r = await cmd('add', 1);
P = await A({ a: 'ses.pult', room: R });
ok(r.st?.kind === 'D' && r.st.qn % 3 === 0 && P.plan.b === 'D', '+ Duel: bo‘sh o‘ringa qo‘shildi va boshlandi', r.st);
for (let i = 0; i < 20 && r.st?.ph !== 'se'; i++) r = await cmd('skip');
r = await cmd('next');
P = await A({ a: 'ses.pult', room: R });
ok(!r.st?.ended && P.ods === 1, 'bosqich yakunida «Keyingi» — darsga qaytadi, xona yopilmaydi', r.st);
await cmd('add', 2);
await cmd('add', 3);
r = await cmd('add', 1);
ok(r.err === 'full', '3 ta o‘yindan keyin o‘rin yo‘q', r);
ok((await cmd('ods', 0)).ok && (await A({ a: 'ses.pult', room: R })).ods === 0, 'ods: o‘yin doskada');
// od.cmd navbati: ketma-ket ball buyruqlari yo‘qolmaydi
for (const v of [3, 5, 7]) await api({ a: 'od.cmd', k: K, c: 'ball', p: { k: 'jig', g: 1, v } });
const g = await api({ a: 'od.get', k: K });
ok(
  g.q
    .filter(x => x.c === 'ball')
    .map(x => x.p.v)
    .join() === '3,5,7',
  'od.cmd: navbatda 3 ta ball',
  g.q,
);
ok((await api({ a: 'od.cmd', k: 'qisqa', c: 'next' })).err, 'noto‘g‘ri kalit rad etiladi');
// 3-tur: qotib qoladigan bayroqlar yopiq, blits ikki marta boshlanmaydi, qaytishda Dars «ret» oladi, holat serverda
for (const c of ['rank', 'qr', 'lock', 'mus']) ok((await cmd(c)).err === 'od', c + ': dars rejimida rad etiladi');
ok((await cmd('play', 0)).err === 'played', 'blits ikkinchi marta boshlanmaydi');
const q0 = (await api({ a: 'od.get', k: K })).s;
await cmd('ods', 1);
const g2 = await api({ a: 'od.get', k: K });
ok(
  g2.q.some(x => x.c === 'ret' && x.s > q0),
  'darsga qaytish → Dars navbatida «ret»',
  g2.q.slice(-2),
);
P = await A({ a: 'ses.pult', room: R });
ok(P.ods === 1 && P.odp.join() === 'a,b,c,d', 'odp: o‘ynalgan o‘rinlar', P.odp);
ok(
  (await api({ a: 'od.sv', k: K, v: { i: 7, jig: [1, 2, 3, 4], ts: 5 } })).ok &&
    (await api({ a: 'od.lv', k: K })).v?.i === 7,
  'od.sv/od.lv: holat serverda',
);
ok(
  (await api({ a: 'od.st', k: K, st: { b: 6, gm: 1 } })).ok && (await api({ a: 'od.get', k: K })).st.gm === 1,
  'od.st: gm (o‘yin boshlanadigan ekran)',
);
await cmd('end');
// quiet: sinov xonasi ochiladi (bot xabari tekshiruvi — tg testlarida)
const oq = await A({ a: 'ses.open', gr: '103', mid: 'm08', drv: 1, od: 1, quiet: 1, plan: [{ k: 'Q', n: 10 }] });
ok(oq.room, 'quiet: sinov xonasi ochildi', oq);
await A({ a: 'ses.cmd', room: oq.room, c: 'end' });

console.log(`od: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
