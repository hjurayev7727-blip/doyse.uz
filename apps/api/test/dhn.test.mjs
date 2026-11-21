// DHN Arena testlari: node test/dhn.test.mjs   (oldindan: wrangler dev --local --test-scheduled --port 8787)
// Tekshiriladi: dhn.home, Blits (10 × 60 s, server baholaydi, bepul kuniga 1, TOP-10), mavzu mashqi, diagnostika (birinchisi bepul), xatolar jildi, kartochkalar.
import { createHmac } from 'node:crypto';
import { DQ, DK, DHN_T } from '../src/dhn_data.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
function initData(user, extra = {}) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
    ...extra,
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(dcs).digest('hex'),
  );
  return p.toString();
}
const BY = new Map(DQ.map(q => [q.id, q]));
async function student(name, extra, gr = '105') {
  const id = 880000000 + Math.floor(Math.random() * 9e6);
  const r = await api({ a: 'tg.reg', init: initData({ id, first_name: 'T' }, extra), gr, name });
  return r.stok ? { stok: r.stok, gr: r.gr, tg: id } : null;
}
// to'g'ri javob indeksi: mijozga kelgan c
const right = qs => qs.map(q => q.c),
  wrongAt = (qs, k) => qs.map((q, i) => (i < k ? (q.c + 1) % q.o.length : q.c));

const S1 = await student('Dhnov Alisher'),
  S2 = await student('Dhnova Malika');
const TOK0 = (await api({ a: 'login', pw: 'testparol1' })).tok; // v31: seminar guruhi — admin qo'shadi (hisobot 105 bo'yicha)
for (const s of [S1, S2]) if (s) await api({ a: 'mem.add', tok: TOK0, tg: s.tg, gr: '105' });
ok(S1 && S2, 'talabalar ro‘yxatdan o‘tdi');
let r = await api({ a: 'dhn.home', ...S1 });
ok(r.ok && r.topics.length === 15 && r.mist === 0 && !r.diag && r.used.b === 0, 'dhn.home boshlang‘ich', r);
ok(
  r.topics.every(t => DHN_T[t.t] === t.n),
  'mavzu nomlari',
);

r = await api({ a: 'dhn.start', m: 'b', ...S1 });
ok(r.ok && r.qsec === 20 && r.qs.length === Math.min(10, DQ.length), 'blits: 10 savol · har biriga 20 s', {
  qsec: r.qsec,
  n: r.qs?.length,
});
ok(
  r.qs.filter(q => q.k === 'tn').length === 4,
  'blitsda 4 ta To‘g‘ri/Noto‘g‘ri',
  r.qs.map(q => q.k),
);
ok(
  r.qs.every(q => ['d01', 'd02', 'd03'].includes(q.t)),
  'standart: Blits faqat 1–3-mavzulardan',
  r.qs.map(q => q.t),
);
ok(
  r.qs.every(q => {
    const s = BY.get(q.id);
    return s && (q.k === 'tn' ? q.c === s.c && q.o.length === 2 : q.o[q.c] === s.o[0]);
  }),
  'aralashtirilgan variantlarda to‘g‘ri javob saqlangan',
);
ok(
  r.qs.every(q => q.e && q.s),
  'izoh va manba bor',
);
const b1 = r.qs;
r = await api({ a: 'dhn.finish', ans: wrongAt(b1, 2), ...S1 });
ok(
  r.ok && r.right === 8 && r.n === 10 && r.best && r.place === 1 && r.mist === 2,
  'blits yakuni: server baholadi 8/10, TOP-1, 2 xato',
  r,
);
r = await api({ a: 'dhn.finish', ans: right(b1), ...S1 });
ok(r.err === 'nosess', 'sessiyani qayta yakunlab bo‘lmaydi (natijani soxtalashtirishga qarshi)', r);
r = await api({ a: 'dhn.start', m: 'b', ...S1 });
ok(r.err === 'limit', 'bepul: blits kuniga 1', r.err);

// 2-talaba: 10/10 → 1-o'rin
r = await api({ a: 'dhn.start', m: 'b', ...S2 });
r = await api({ a: 'dhn.finish', ans: right(r.qs), ...S2 });
ok(r.right === 10 && r.place === 1 && r.week >= 2, '10/10 — TOP-1 ga chiqdi', r);
r = await api({ a: 'dhn.home', ...S1 });
ok(
  r.top.length >= 2 && r.top[0].s === 10 && r.me && r.me.place >= 2 && r.me.s === 8 && r.used.b === 1,
  'haftalik TOP-10 va mening o‘rnim',
  { top: r.top, me: r.me },
);
ok(r.mist === 2 && Object.values(r.prog).reduce((s, x) => s + x[0], 0) === 10, 'mavzu statistikasi va xatolar', {
  mist: r.mist,
  prog: r.prog,
});

// Xatolar jildi: to'g'ri javob — jilddan chiqadi
r = await api({ a: 'dhn.start', m: 'x', ...S1 });
ok(r.ok && r.qs.length === 2, 'xatolar: 2 savol', r.qs?.length);
r = await api({ a: 'dhn.finish', ans: right(r.qs), ...S1 });
ok(r.ok && r.mist === 0, 'xatolar tuzatildi → jild bo‘sh', r);
r = await api({ a: 'dhn.start', m: 'x', ...S2 });
ok(r.err === 'empty', 'bo‘sh jild', r);

// Mavzu mashqi
const T = DQ[0].t;
r = await api({ a: 'dhn.start', m: 't', t: T, ...S1 });
ok(
  r.ok && r.qs.length === 10 && r.qs.every(q => q.t === T) && r.qsec === 0,
  'mavzu mashqi: 10 savol, bitta mavzu',
  r.qs?.length,
);
r = await api({ a: 'dhn.start', m: 't', t: 'd99', ...S1 });
ok(r.err === 'topic', 'noma’lum mavzu', r);

// Diagnostika: birinchisi bepul (bugungi limitdan qat'i nazar), ikkinchisi — limit
r = await api({ a: 'dhn.start', m: 'd', ...S1 });
const topicsWithQ = 3; // standart o'tilgan mavzular: 1–3
ok(r.ok && r.qs.length === topicsWithQ * 2, 'diagnostika: har mavzudan 2', { n: r.qs?.length, topicsWithQ });
r = await api({ a: 'dhn.finish', ans: wrongAt(r.qs, 4), ...S1 });
ok(r.ok && r.level && r.per && r.weak.length >= 1, 'diagnostika natijasi: daraja, zaif mavzular', r);
r = await api({ a: 'dhn.start', m: 'd', ...S1 });
r = await api({ a: 'dhn.start', m: 'd', ...S1 });
ok(r.err === 'limit', 'diagnostika 3-marta — limit', r.err);

// Imtihon varianti (13.10): 30 savol — har mavzudan 2 ta, 40 daqiqa; ikkinchi marta shu kuni — limit (bepul kuniga 1)
await new Promise(res => setTimeout(res, 10500)); // rateOk oynasi
r = await api({ a: 'dhn.start', m: 'v', v: 3, ...S1 });
ok(
  r.ok && r.qs.length === 30 && r.tmin === 40 && new Set(r.qs.map(q => q.t)).size === 15,
  'imtihon V3: 30 savol, 15 mavzu, 40 daqiqa',
  { n: r.qs?.length, tmin: r.tmin },
);
r = await api({ a: 'dhn.finish', ans: wrongAt(r.qs, 5), ...S1 });
ok(r.ok && r.n === 30 && r.right >= 0, 'imtihon natijasi', r);
r = await api({ a: 'dhn.start', m: 'v', v: 4, ...S1 });
ok(r.err === 'limit', 'imtihon: shu kuni 2-marta — limit', r.err);
// Aqlli mashq: 10 savol (zaif mavzular + xatolar)
await new Promise(res => setTimeout(res, 10500)); // rateOk: 8 ta start / 10 s — oyna yangilansin
r = await api({ a: 'dhn.start', m: 's', ...S1 });
ok(
  r.ok && r.qs.length === 10 && new Set(r.qs.map(q => q.id)).size === 10,
  'aqlli mashq: 10 ta takrorsiz savol',
  r.qs?.length,
);
r = await api({ a: 'dhn.finish', ans: wrongAt(r.qs, 2), ...S1 });
ok(r.ok && r.n === 10, 'aqlli mashq natijasi', r);

// Kartochkalar
r = await api({ a: 'dhn.cards', t: DK[0].t, ...S1 });
ok(
  r.ok && r.cards.length === DK.filter(k => k.t === DK[0].t).length && r.cards[0].f && r.cards[0].b,
  'kartochkalar',
  r.cards?.length,
);

// Sinf Blitsi v3 — KAHOOT: kutish zali → savol hammaga bir vaqtda → natija → keyingi; pauza/keyingi; yana o'yin; yakunlash
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok;
const sleep = ms => new Promise(z => setTimeout(z, ms));
const corr = q => {
  const src = DQ.find(x => x.q === q.q);
  return q.k === 'tn' ? src.c : q.o.indexOf(src.o[0]);
}; // telefonda to'g'ri javob yashirin — bankdan topamiz
r = await api({ a: 'dhn.cls.new' });
ok(r.err === 'auth', 'sinf blitsi — faqat ustoz', r);
r = await api({ a: 'dhn.cls.new', tok: TOK });
ok(r.ok && /^[A-Z2-9]{5}$/.test(r.code) && r.n === 10 && r.qsec === 20, 'sessiya ochildi', r);
const CODE = r.code,
  G = o => api({ a: 'dhn.cls.go', tok: TOK, code: CODE, ...o }),
  RES = () => api({ a: 'dhn.cls.res', tok: TOK, code: CODE }),
  ST = s => api({ a: 'dhn.cls.st', code: CODE, ...s });
const S3 = await student('Sinfov Bobur');
r = await ST(S1);
ok(r.ok && r.ph === 'lobby' && r.nm === 'Dhnov Alisher', 'telefon: kutish zali (to‘liq ism)', r);
await ST(S3);
r = await RES();
ok(r.ph === 'lobby' && r.joined === 2 && r.lobby.includes('Sinfov Bobur'), 'proyektor: kirganlar ismlari', r.lobby);
r = await api({ a: 'dhn.cls.ans', code: CODE, qi: 0, j: 0, ...S1 });
ok(r.err === 'late', 'zalda javob qabul qilinmaydi', r);
r = await G({ act: 'start' });
ok(r.ok && r.ph === 'pre', 'Boshlash → 3-2-1', r);
await sleep(4300);
r = await ST(S1);
ok(
  r.ph === 'q' && r.qi === 0 && r.q && r.q.c === undefined && r.q.o.length >= 2,
  'savol telefonda, to‘g‘ri javob yashirin',
  r,
);
const q0 = r.q,
  p3 = await ST(S3);
ok(p3.q.o.join() === q0.o.join(), 'hammada variantlar tartibi bir xil', p3.q.o);
r = await api({ a: 'dhn.cls.ans', code: CODE, qi: 0, j: corr(q0), ...S1 });
ok(r.ok, 'javob qabul qilindi');
r = await api({ a: 'dhn.cls.ans', code: CODE, qi: 0, j: (corr(q0) + 1) % q0.o.length, ...S1 });
ok(r.dup, 'ikkinchi javob — e’tiborsiz', r);
r = await RES();
ok(r.ph === 'q' && r.answered === 1 && r.active === 2 && r.q.c === undefined, 'proyektor: 1/2 javob berdi', r);
await api({ a: 'dhn.cls.ans', code: CODE, qi: 0, j: (corr(q0) + 1) % q0.o.length, ...S3 });
await sleep(1600);
r = await RES();
ok(
  r.ph === 'r' &&
    r.q.c === corr(q0) &&
    r.dist.reduce((a, x) => a + x, 0) === 2 &&
    r.top[0].nm === 'Dhnov Alisher' &&
    r.miss.length === 0,
  'hamma javob berdi → natija darhol: to‘g‘ri javob, diagramma, TOP',
  r,
);
r = await ST(S1);
ok(r.ph === 'r' && r.q.c === corr(q0) && r.a === corr(q0) && r.pl === 1, 'telefon: to‘g‘ri + o‘rni', r);
r = await ST(S3);
ok(r.ph === 'r' && r.pl === 2 && r.q.e, 'telefon: noto‘g‘ri + izoh + o‘rni', r);
await sleep(8300);
r = await RES();
ok(r.ph === 'q' && r.qi === 1, '09.10 xato: hamma javob bergandan keyin KEYINGI savol ochiladi (darhol natija emas)', {
  ph: r.ph,
  qi: r.qi,
});
r = await RES();
ok(r.ph === 'q' && r.qi === 1, 'keyingi savol ochiq turibdi', r.ph);
r = await ST(S3);
ok(r.ph === 'q' && r.qi === 1 && r.a === null, 'telefonda yangi savol ko‘rinadi', r.ph);
r = await G({ act: 'skip' });
r = await G({ act: 'skip' });
r = await RES();
ok(r.ph === 'q' && r.qi === 2, '⏭ keyingi savol', r);
r = await G({ act: 'pause' });
r = await RES();
ok(r.ph === 'pause', '⏸ pauza', r.ph);
r = await api({ a: 'dhn.cls.ans', code: CODE, qi: 2, j: 0, ...S1 });
ok(r.err === 'late', 'pauzada javob yo‘q', r);
r = await G({ act: 'resume' });
r = await RES();
ok(r.ph === 'q' && r.qi === 2, '▶ davom', r.ph);
const L4 = await student('Kechov Doston');
r = await ST(L4);
ok(r.ok && r.ph === 'q' && r.qi === 2, 'kech qolgan — joriy savoldan', r.ph);
for (let qi = 2; qi < 10; qi++) {
  // qolgan savollar: S1 hammasini to'g'ri, S3 javobsiz, L4 yarmini
  let x = await ST(S1);
  if (x.ph !== 'q' || x.qi !== qi) {
    fails.push('kutilgan savol ' + qi + ' :: ' + x.ph + x.qi);
    break;
  }
  await api({ a: 'dhn.cls.ans', code: CODE, qi, j: corr(x.q), ...S1 });
  if (qi % 2) await api({ a: 'dhn.cls.ans', code: CODE, qi, j: corr(x.q), ...L4 });
  await G({ act: 'skip' });
  x = await RES();
  if (x.ph !== 'r' && !(qi === 9 && x.ph === 'end')) fails.push('natija kutilgan ' + qi + ' ' + x.ph);
  if (qi === 4) ok(x.miss.includes('Sinfov Bobur'), 'javob bermaganlar ro‘yxati', x.miss);
  await G({ act: 'skip' });
}
r = await RES();
ok(
  r.ph === 'end' && r.top.map(x => x.nm + ':' + x.s).join() === 'Dhnov Alisher:9,Kechov Doston:4,Sinfov Bobur:0',
  'yakun: podium (to‘g‘ri soni bo‘yicha)',
  r.top,
);
const h0 = Object.values((await api({ a: 'dhn.home', ...S1 })).prog).reduce((a, x) => a + x[0], 0);
r = await ST(S1);
ok(r.ph === 'end' && r.s === 9 && r.pl === 1 && r.rev.length === 10, 'telefon: shaxsiy natija + xatolar ro‘yxati', {
  s: r.s,
  pl: r.pl,
});
await ST(S1);
const h1 = Object.values((await api({ a: 'dhn.home', ...S1 })).prog).reduce((a, x) => a + x[0], 0);
ok(h1 === h0 + 10, 'mavzu statistikasi bir marta yozildi', { h0, h1 });
r = await G({ act: 'newgame' });
ok(r.ok && r.g === 2 && r.ph === 'lobby', '▶ Yana o‘yin — shu QR, kutish zali', r);
r = await ST(S3);
ok(r.ph === 'lobby' && r.g === 2, 'talaba yangi o‘yinda (qayta skanerlamasdan)', r);
r = await G({ act: 'start' });
await sleep(4300);
r = await ST(S3);
const g2q = r.q;
ok(r.ph === 'q' && g2q && g2q.q !== q0.q, '2-o‘yin: yangi savollar', r.ph);
r = await api({ a: 'dhn.cls.res', tok: TOK, code: CODE, all: 1 });
ok(r.all.length === 2 && r.all[0].st[0].s === 9, 'Excel: barcha o‘yinlar', r.all?.length);
r = await G({ act: 'end' });
ok(r.ok, 'yakunlash');
const N9 = await student('Yopiqov Anvar');
r = await ST(N9);
ok(r.err === 'cls', 'yakunlangach yangi talaba kira olmaydi', r);
r = await ST(S3);
ok(r.ph === 'closed', 'o‘yindagi telefon: yopildi', r.ph);
r = await ST(S1);
ok(r.err === 'cls', '2-o‘yinga kirmagan — yakunlangan', r);
r = await api({ a: 'dhn.topics.set', tok: TOK, ts: ['d01', 'd02', 'd03', 'd04', 'xx'] });
ok(r.ok && r.open.join() === 'd01,d02,d03,d04', 'o‘tilgan mavzular: 1–4', r);
r = await api({ a: 'dhn.topics.set', tok: TOK, ts: [] });
ok(r.err === 'ts', 'bo‘sh ro‘yxat — rad', r);
r = await api({ a: 'dhn.home', ...S2 });
ok(r.open.join() === 'd01,d02,d03,d04', 'talaba: o‘tilgan mavzular', r.open);
r = await api({ a: 'dhn.cls.new', tok: TOK, ts: ['d05'] });
const C5 = r.code;
ok(r.tp.join() === 'd05', 'faqat 5-mavzu bilan o‘yin', r.tp);
await api({ a: 'dhn.cls.st', code: C5, ...S2 });
await api({ a: 'dhn.cls.go', tok: TOK, code: C5, act: 'start' });
await sleep(4300);
r = await api({ a: 'dhn.cls.st', code: C5, ...S2 });
ok(r.ph === 'q' && DQ.find(x => x.q === r.q.q).t === 'd05', 'savol 5-mavzudan', r.q?.t);
r = await api({ a: 'dhn.cls.st', code: 'ZZZZZ', ...S1 });
ok(r.err === 'cls', 'noto‘g‘ri kod', r);

// «DHN» guruhi: sozlash + bugun QR orqali JH guruhiga yozilganlarni ko'chirish; yangi QR ro'yxati — faqat DHN
r = await api({ a: 'dhn.setup', tok: TOK, dry: 1 });
ok(
  r.ok && !r.groups.includes('DHN') && r.moved.length === 2 && r.moved.every(x => x.gr === 'MEHMON'),
  'sozlash: DHN guruhi, ko‘chiriladiganlar (sinov; v31: guruhsiz JH)',
  r,
);
r = await api({ a: 'dhn.home', ...S3 });
const s3prog = Object.values(r.prog).reduce((a, x) => a + x[0], 0);
r = await api({ a: 'dhn.setup', tok: TOK });
ok(r.ok && r.moved.length === 2 && !r.skip.length, 'ko‘chirildi: 2 talaba', r);
r = await api({ a: 'tg.auth', init: initData({ id: S3.tg, first_name: 'T' }) });
ok(r.ok && r.gr === 'DHN' && r.stok, 'ko‘chirilgan talaba — DHN guruhida', { gr: r.gr });
const S3n = { stok: r.stok };
r = await api({ a: 'dhn.home', ...S3n });
ok(
  r.ok && Object.values(r.prog).reduce((a, x) => a + x[0], 0) === s3prog,
  'DHN natijalari yangi profilga ko‘chdi',
  r.prog,
);
r = await api({ a: 'dhn.cls.res', tok: TOK, code: CODE, all: 1 });
ok(r.all[0].st.find(x => x.nm === 'Sinfov Bobur')?.gr === 'DHN', 'Blits natijasi saqlandi (guruh DHN)', r.all?.[0]);
r = await api({ a: 'stud.list', tok: TOK, gr: 'DHN' });
ok(r.ok, 'DHN guruhi shtabda', r.err);
const N5 = await student('Yangiyev Sardor', { start_param: 'hub_dhnc_' + CODE }, '105');
const N6 = await (async () => {
  const id = 880000000 + Math.floor(Math.random() * 9e6);
  const x = await api({
    a: 'tg.reg',
    init: initData({ id, first_name: 'T' }),
    gr: '104',
    name: 'Tugmaov Kamol',
    cls: CODE,
  });
  return x;
})();
ok(N6 && N6.gr === 'DHN', 'bot tugmasi orqali (start_param yo‘q, cls kodi) — DHN', N6?.gr);
ok(N5 && N5.gr === 'DHN', 'QR orqali yangi talaba — avtomatik DHN guruhiga (105 tanlasa ham)', N5);
const J6 = await student('Oddiyev Jasur', {}, '105');
ok(J6 && J6.gr === 'MEHMON', 'oddiy ro‘yxat — JH, guruhsiz (v31)', J6);
r = await api({ a: 'dhn.setup', tok: TOK });
ok(r.ok && r.moved.length === 0, 'qayta sozlash — takror ko‘chirish yo‘q', r.moved);

// Shtab «🏛 DHN»: o'tgan Sinf Blitslari va guruh hisoboti
r = await api({ a: 'dhn.cls.list', tok: TOK });
const lc = r.list?.find(x => x.code === CODE);
ok(r.ok && r.list[0].code === C5 && lc && lc.j === 3 && lc.rounds === 2, 'o‘tgan Sinf Blitslari ro‘yxati', lc);
r = await api({ a: 'dhn.report', tok: TOK, gr: '105' });
const al =
  r.rows?.find(x => x.name === 'Dhnov Alisher') ||
  (await api({ a: 'dhn.report', tok: TOK, gr: 'DHN' })).rows?.find(x => x.name === 'Dhnov Alisher');
ok(
  r.ok &&
    r.topics.length === 15 &&
    al &&
    al.n > 0 &&
    al.acc != null &&
    al.level &&
    al.bs >= 8 &&
    al.mist >= 0 &&
    Object.keys(al.tp).length > 0,
  'guruh hisoboti: talaba natijalari',
  al,
);
ok(r.topics.some(t => t.q > 0 && t.acc != null) && r.active >= 2, 'guruh mavzular kesimi', { active: r.active });
r = await api({ a: 'dhn.report', gr: '105' });
ok(r.err === 'auth', 'hisobot — faqat ustoz', r);
r = await api({ a: 'dhn.home' });
ok(r.err === 'auth', 'ruxsatsiz — auth', r);

console.log(`DHN: ${pass} o‘tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
