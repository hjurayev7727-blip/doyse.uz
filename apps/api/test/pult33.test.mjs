// 13.10 pult (QARORLAR-QUIZ-NURPAY 50–53, 78–79, 82): javob vaqtlari, A/B/C/D taqsimoti, ◀ ⏭ 🔄 ⚠ ⬆⬇, Verdikt ixtiyoriy, ovozsiz yakun.
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled (8787). Ishga tushirish: node test/pult33.test.mjs [baseUrl]
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sid = n => ('pult' + n).padEnd(14, 'x');
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

// Verdikt ixtiyoriy: rejada yo'q bo'lsa — qo'shilmaydi
let r = await A({
  a: 'ses.open',
  gr: '104',
  mid: 'm05',
  plan: [
    { k: 'Q', n: 10 },
    { k: 'a', n: 4 },
  ],
});
ok(r.ok && r.plan?.a === 'Q' && !r.plan.z, 'Verdikt majburan qo‘shilmaydi', r.plan);
const ROOM = r.room,
  Q0 = r.stages.a;
for (const n of [1, 2, 3]) await api({ a: 'join', room: ROOM, sid: sid(n), team: 'BAYT', name: 'Pult Talaba' + n });
const cmd = (c, v) => A({ a: 'ses.cmd', room: ROOM, c, ...(v != null ? { v } : {}) });
r = await cmd('next');
ok(r.ok && r.st.ph === 'q' && r.st.idx === 0, '1-savol', r.st);
let P = await A({ a: 'ses.pult', room: ROOM });
const q0 = P.q;
ok(
  q0 && Array.isArray(q0.o) && q0.o.length === 4 && q0.c >= 0 && q0.sx && q0.d >= 1,
  'pult: variantlar, kalit, manba, qiyinlik',
  q0,
);
await api({ a: 'ans', room: ROOM, sid: sid(1), q: Q0[0], v: q0.c });
await api({ a: 'ans', room: ROOM, sid: sid(2), q: Q0[0], v: (q0.c + 1) % 4 });
P = await A({ a: 'ses.pult', room: ROOM });
ok(
  P.al.length === 2 && P.al.every(x => x.ms > 0 && x.n) && P.al.filter(x => x.ok).length === 1,
  'pult: javob berganlar vaqti bilan',
  P.al,
);
ok(P.dist[String(q0.c)] === 1 && P.dist[String((q0.c + 1) % 4)] === 1, 'pult: A/B/C/D taqsimoti', P.dist);
let V = await A({ a: 'dk.view', room: ROOM });
ok(!V.x?.fast, 'doska: savol paytida vaqt ko‘rinmaydi', V.x?.fast);
// doskada eng tez 3 — javob ochilgach (keyingi savolda tekshiriladi, chunki swap ochilmagan savolda)
// 🔄 boshqasi
r = await cmd('swap');
P = await A({ a: 'ses.pult', room: ROOM });
ok(r.ok && P.st.idx === 0 && P.q.t !== q0.t && P.al.length === 0, '🔄 boshqa savol (javoblar yangidan)', {
  e: r.err,
  t: P.q?.t,
});
// ⬆ qiyinroq: qolgan savollar qiyinlik bo'yicha kamaymaydi
r = await cmd('lv', 1);
P = await A({ a: 'ses.pult', room: ROOM });
ok(r.ok && P.lv === 1, '⬆ qiyinroq', P.lv);
// ⏭ o'tkazish va ◀ oldingi
r = await cmd('skip');
ok(r.ok && r.st.idx === 1, '⏭ o‘tkazildi → 2-savol', r.st);
r = await cmd('prev');
ok(r.ok && r.st.idx === 0, '◀ oldingi savol', r.st);
P = await A({ a: 'ses.pult', room: ROOM });
await api({ a: 'ans', room: ROOM, sid: sid(3), q: P.q.id, v: P.q.c });
r = await cmd('next');
V = await A({ a: 'dk.view', room: ROOM });
ok(
  V.x?.fast?.length === 1 && V.x.fast[0].n === 'Pult Talaba3' && V.x.avg > 0,
  'doska: javob ochilgach eng tez to‘g‘ri javob',
  V.x?.fast,
);
r = await cmd('next');
ok(r.ok && r.st.idx === 1, 'javob ochildi → keyingi', r.st);
// ⚠ xato/bahsli: seminardan chiqadi, keyingi seminarda tushmaydi
P = await A({ a: 'ses.pult', room: ROOM });
const badId = P.q.id;
r = await cmd('bad');
ok(r.ok && r.st.idx === 2, '⚠ belgilandi → keyingi savol', r.st);
// bosqichlarni tugatish → ovozsiz yakun
for (let i = 0; i < 60 && !(r.end || r.st?.ended); i++) r = await cmd('next');
ok(r.end || r.st?.ended, 'oxirgi bosqichdan keyin — yakun («SOYA kim?» ovozi yo‘q)', r);
r = await A({ a: 'ses.open', gr: '104', mid: 'm05', plan: [{ k: 'Q', n: 60 }] });
ok(r.ok && badId && !r.stages.a.includes(badId), '⚠ belgilangan savol keyingi seminarga tushmaydi', {
  badId,
  n: r.stages?.a?.length,
});
await A({ a: 'ses.cmd', room: r.room, c: 'end' });

console.log(`pult33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
