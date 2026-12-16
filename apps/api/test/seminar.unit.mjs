// 15.12: bitta PIN bilan o'tadigan seminar — haqiqiy worker, xotiradagi baza, 30 talaba bitta Wi-Fi IP dan.
// node --import ./test/_cfstub.mjs test/seminar.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session, topics } from '../src/sayt.mjs';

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
const T = await tok(900, 'Ustoz');
const N = 30;
const TT = await Promise.all(
  Array.from({ length: N }, (_, i) => tok(1000 + i, i < 2 ? 'Aziza Karimova' : 'Talaba ' + i)),
);

// bosqich: hamma savolga javob beriladi, server qaytargan natija hisoblanadi
const haq = TT.map(() => ({ ok: 0, s: 0 }));
let code = '';
const berildi = [];
async function oyin(pid, sc, n) {
  for (let q = 0; q < n * 2 + 2; q++) {
    const s = await so('live.state', { code, host: 1, token: T });
    if (s.ph === 'end') return;
    if (s.ph === 'q') {
      berildi.push(s.q.q);
      const R = await Promise.all(pid.map((p, i) => so('live.ans', { code, pid: p, j: i % s.q.o.length })));
      for (const [i, r] of R.entries()) {
        haq[i].ok += r.right;
        haq[i].s += r.d;
      }
    }
    await so('web.live.next', { token: T, code });
  }
}
const och = (sc, mv) =>
  so('web.live.new', { token: T, code, gid: 'jh-m13-quiz', title: sc, sc, o: { tm: 20, mk: 'q', mv } });

const les = (
  await so('web.dars.save', {
    token: T,
    les: {
      nm: 'Seminar',
      set: 'jh-m13',
      sg: [
        { t: 'zanjir', k: 'quiz', name: 'Viktorina', n: 5 },
        { t: 'zanjir', k: 'race', name: 'Poyga', n: 5 },
        { t: 'kazus', name: 'Kazus', n: 5, txt: 'Matn' },
        { t: 'ochiq', name: 'Ochiq savol', n: 5, q: 'Nega?' },
      ],
    },
  })
).les;
const live = i => so('web.dars.live', { token: T, id: les.id, i, code, codes: code ? [code] : [] });

code = (await och('Viktorina', 5)).code;
await live(0);
const pid = (await Promise.all(TT.map(token => so('live.join', { code, token })))).map(r => r.pid);
assert.equal(pid.filter(Boolean).length, N, 'bitta IP dan 30 talaba kiradi');
await so('web.live.next', { token: T, code });
await oyin(pid, 'quiz', 5);
assert.equal((await och('Poyga', 5)).code, code, 'PIN o‘zgarmaydi');
let t1 = await so('live.state', { code, pid: pid[0] });
assert.ok(t1.ph === 'tan' && t1.nom === 'Poyga' && t1.tanEnds > Date.now(), 'yangi o‘yin oldidan tanishtiruv');
await so('web.live.next', { token: T, code });
// pauza: vaqt to'xtaydi, javob qabul qilinmaydi, davom ettirilganda qolgan vaqt saqlanadi
t1 = await so('live.state', { code, pid: pid[0] });
await so('web.live.pauza', { token: T, code, on: 1 });
assert.equal((await so('live.ans', { code, pid: pid[0], j: 0 })).err, 'pauza');
await new Promise(r => setTimeout(r, 300));
await so('web.live.pauza', { token: T, code, on: 0 });
assert.ok((await so('live.state', { code, pid: pid[0] })).ends >= t1.ends + 290, 'pauza vaqti savolga qaytariladi');
await oyin(pid, 'race', 5);
assert.equal(new Set(berildi).size, 10, 'ikki o‘yinda savol takrorlanmaydi');

// kazus: 30 ovoz bir vaqtda; telefonlar 2 soniyalik so'rovi va ustoz doskasi bitta IP da rad etilmaydi
await live(2);
for (let k = 0; k < 5; k++) {
  const R = await Promise.all(pid.map(p => so('web.dosye.live', { code, pid: p })));
  assert.ok(
    R.every(r => r.ok && r.sg?.t === 'kazus'),
    'Wi-Fi chegarasi sinfni to‘smaydi',
  );
}
await Promise.all(pid.map((p, i) => so('web.dosye.vote', { code, pid: p, v: i % 3 ? 0 : 1 })));
await so('web.dosye.vote', { code, pid: pid[0], v: 0 }); // ikkinchi ovoz hisoblanmaydi
assert.deepEqual((await so('web.dars.votes', { token: T, id: les.id, i: 2 })).v, [20, 10], 'birorta ovoz yo‘qolmaydi');
assert.equal((await so('web.dosye.live', { code, pid: pid[3] })).voted, true);
await live(3);
await Promise.all(pid.map((p, i) => so('web.dosye.ans', { code, pid: p, x: 'Fikr ' + i })));
assert.equal((await so('web.dars.ans', { token: T, id: les.id, i: 3, j: 0 })).N, N, 'birorta ochiq javob yo‘qolmaydi');

// yakun: ikkala o'yin jamlanadi, ismi bir xil ikki talaba alohida
const run = (await so('web.dars.live', { token: T, id: les.id, end: 1, codes: [code] })).run;
assert.equal(run.rows.length, N);
for (const [i, h] of haq.entries()) {
  const r = run.rows.find(x => x.tg === 1000 + i);
  assert.deepEqual([r.ok, r.tot, r.s], [h.ok, 10, h.s], 'talaba ' + i);
  assert.deepEqual(
    r.bl.map(x => x.t),
    ['Viktorina', 'Poyga'],
  );
}
assert.ok(
  run.rows.every((r, i, a) => !i || a[i - 1].s >= r.s),
  'o‘rin umumiy ball bo‘yicha',
);

// shu dars boshqa guruh bilan qayta o'tilsa — eski ovozlar ko'rinmaydi
code = '';
code = (await och('Viktorina', 5)).code;
await live(2);
assert.deepEqual((await so('web.dars.votes', { token: T, id: les.id, i: 2 })).v, [0, 0]);

// dars doskasi: 30 talaba birga kirganda jamoalar teng; savollar tugasa qayta beriladi va javob qabul qilinadi
code = (
  await so('web.live.new', {
    token: T,
    gid: 'jh-m13-quiz',
    title: 'Doska',
    qs: [{ tur: 'og', q: 'Og‘zaki savol' }],
    o: { rj: 'dg', tm: 20 },
  })
).code;
const dp = (await Promise.all(TT.map(token => so('live.join', { code, token })))).map(r => r);
assert.deepEqual(
  [0, 1].map(t => dp.filter(r => r.tm === t).length),
  [15, 15],
  'jamoalar teng',
);
await so('web.live.next', { token: T, code });
let s = await so('live.state', { code, host: 1, token: T });
assert.equal(s.ph, 'dg');
// 17.12: mavzu savollari soni yangi bazadan (src/baza.mjs) — qattiq son o'rniga bankdan
const M13 = Math.min(40, topics('jh').find(x => x.t === 'm13').mc.length);
assert.equal(s.savol.length, M13, 'mavzuning hamma savoli');
assert.deepEqual(s.ogzaki, [M13], 'og‘zaki savol alohida');
for (const _ of [1, 2]) {
  assert.ok((await so('web.live.pick', { token: T, code, i: 3, pts: 300 })).ok);
  s = await so('live.state', { code, host: 1, token: T });
  const r = await so('live.ans', { code, pid: dp[5].pid, j: 0 });
  assert.ok(r.ok && !r.dup, 'qayta berilgan savolga javob qabul qilinadi');
  await so('web.live.next', { token: T, code });
  await so('web.live.next', { token: T, code });
}
s = await so('live.state', { code, host: 1, token: T });
assert.equal(s.ph, 'dg');
assert.equal(
  s.board.find(x => x.n === 'Talaba 5').ok + s.board.find(x => x.n === 'Talaba 5').no,
  2,
  'faqat berilgan savollar hisoblanadi',
);
// o'tkazib yuborilgan savol: ball qaytadi, hisobga kirmaydi
await so('web.live.pick', { token: T, code, i: 7, pts: 500 });
const oldin = (await so('live.state', { code, host: 1, token: T })).board.reduce((a, x) => a + x.s, 0);
await Promise.all(dp.map((r, i) => so('live.ans', { code, pid: r.pid, j: i % 4 })));
assert.equal((await so('web.live.otkaz', { token: T, code })).ph, 'dg');
s = await so('live.state', { code, host: 1, token: T });
assert.equal(
  s.board.reduce((a, x) => a + x.s, 0),
  oldin,
  'o‘tkazilgan savol balli qaytariladi',
);
// telefonsiz doska: ro'yxat kiritiladi, jamoalar teng, ball ismga yoziladi
code = (await so('web.live.new', { token: T, gid: 'jh-m13-quiz', title: 'Doska', o: { rj: 'dg', tel0: 1 } })).code;
assert.equal((await so('web.live.ism', { token: T, code, L: ['Ali', 'Vali', 'Guli', 'Nodira'] })).n, 4);
await so('web.live.next', { token: T, code });
await so('web.live.ball', { token: T, code, n: 'Guli', d: 500 });
s = await so('live.state', { code, host: 1, token: T });
assert.ok(s.ph === 'dg' && s.board[0].n === 'Guli' && s.board.filter(x => x.tm === 0).length === 2);
console.log('seminar.unit: hammasi o‘tdi');
process.exit(0);
