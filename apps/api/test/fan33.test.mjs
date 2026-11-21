// 11.10: fanlar aralashmasin — DHN talabasiga faqat DHN, JH talabasiga faqat JH kontenti va reytingi.
// node test/fan33.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
import { createHmac } from 'node:crypto';
import { QZ, CARDS } from '../src/quiz_data.mjs';
import { DQ as DQJ, DK as DKJ } from '../src/darslik_data.mjs'; // 13.10: JH kunlik ish va kartochkalarda darslik banki ham
import { ARENA } from '../src/arena.mjs';
import { ZANJIR } from '../src/zanjir_data.mjs';
import { ZANJIR_DHN } from '../src/zanjir_dhn_data.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const ini = id => {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify({ id, first_name: 'F' }),
  });
  const d = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex'),
  );
  return p.toString();
};
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
await A({ a: 'dhn.setup' });
await A({ a: 'plan.free', gr: 'MEHMON', free: 1 });
await A({ a: 'plan.free', gr: 'DHN', free: 1 }); // Premium o'yinlar, kartochka, imtihon uchun

// Banklar
const D = ARENA.dhn,
  JQ = new Set(QZ.map(q => q.id).concat(DQJ.map(q => q.id))),
  DQ = new Set(D.Q.map(q => q.id)),
  JC = new Set(CARDS.map(c => c.id).concat(DKJ.map(c => c.id)));
const isDK = id => {
  const m = /^dh_y\.(\d+)$/.exec(id);
  return !!m && +m[1] < D.K.length;
};
const bank = {
  dhn: { q: id => DQ.has(id), card: isDK, z: new Set(ZANJIR_DHN.map(z => z.id)), ser: /^sd\d\d_/ },
  jh: { q: id => JQ.has(id), card: id => JC.has(id), z: new Set(ZANJIR.map(z => z.id)), ser: /^sj\d\d_/ },
};
const all = (L, f) => Array.isArray(L) && L.length > 0 && L.every(f);

const base = 874000000 + Math.floor(Math.random() * 1e5);
let r = await api({ a: 'tg.reg', init: ini(base + 1), fan: 'dhn', name: 'Davlat Nazariy' });
ok(r.ok && r.fan === 'dhn' && r.stok, 'DHN talaba', r);
const S = { dhn: r.stok };
r = await api({ a: 'tg.reg', init: ini(base + 2), name: 'Jinoyat Huquqiy' });
ok(r.ok && r.fan === 'jh' && r.stok, 'JH talaba', r);
S.jh = r.stok;
r = await api({ a: 'tg.reg', init: ini(base + 3), fan: 'dhn', name: 'Ikkinchi Nazariy' });
const DH2 = r.stok;

for (const f of ['dhn', 'jh']) {
  const st = S[f],
    B = bank[f],
    other = f === 'dhn' ? bank.jh : bank.dhn;
  // o'yinlar
  r = await api({ a: 'g31.list', stok: st });
  const z = (r.games || []).find(g => g.id === 'zanjir');
  ok(
    r.ok &&
      r.fan === f &&
      z &&
      (f === 'dhn'
        ? z.n === 'Tushuncha zanjiri' && !r.games.some(g => g.id === 'modda')
        : z.n === 'Malakalash zanjiri'),
    f + ': g31.list o‘z fani',
    r.games?.map(g => g.n),
  );
  r = await api({ a: 'g31.start', stok: st, id: 'yomgir' });
  ok(
    r.ok &&
      r.cards.length === 40 &&
      all(r.cards, c => B.card(c.id) && c.o.length === 4 && new Set(c.o).size === 4 && c.o[c.c]),
    f + ': yomg‘ir — faqat o‘z kartochkalari',
    r.cards?.slice(0, 2),
  );
  if (f === 'dhn')
    ok(
      all(r.cards, c => D.K[+c.id.split('.')[1]].f === c.o[c.c] && D.K[+c.id.split('.')[1]].b === c.d),
      'dhn: yomg‘ir — atama/ta’rif DK bilan mos',
    );
  r = await api({ a: 'g31.start', stok: st, id: 'zanjir' });
  ok(
    r.ok &&
      r.cases.length === 5 &&
      all(r.cases, c => B.z.has(c.id) && c.steps.length === 3 && c.steps.every(s => s.o.length === 4 && s.s)) &&
      r.lb?.length === 3,
    f + ': zanjir — o‘z banki',
    r.cases?.map(c => c.id),
  );
  // Bugungi vazifa
  r = await api({ a: 'dt.get', stok: st });
  ok(
    r.ok && all(r.qs, q => B.q(q.id)),
    f + ': dt.get — faqat o‘z banki',
    r.qs?.map(q => q.id),
  );
  // Xato kitobi: o'z va boshqa fan savollari yuborilsa — faqat o'zi yoziladi
  const mine = r.qs.slice(0, 3).map(q => q.id),
    alien = [...(f === 'dhn' ? JQ : DQ)].slice(0, 3);
  r = await api({ a: 'xk.ans', stok: st, res: [...mine, ...alien].map(id => ({ id, ok: 0 })) });
  ok(r.ok && r.total === 3, f + ': xk.ans — boshqa fan savoli yozilmadi', r);
  r = await api({ a: 'xk.due', stok: st, tt: Date.now() + 2 * 864e5 });
  ok(
    r.ok && r.qs.length === 3 && all(r.qs, q => B.q(q.id)),
    f + ': xk.due — faqat o‘z banki',
    r.qs?.map(q => q.id),
  );
  // simulyator, serial
  r = await api({ a: 'sim.start', stok: st });
  ok(r.ok && r.qs.length === 50 && all(r.qs, q => B.q(q.id)), f + ': sim.start — o‘z banki', r.err || r.qs?.length);
  r = await api({ a: 'ser.get', stok: st });
  ok(
    r.ok && all(r.qs, q => B.ser.test(q.id)) && r.info.fan === f,
    f + ': ser.get — o‘z seriali',
    r.qs?.map(q => q.id),
  );
  // kartochka, kunlik test, imtihon, variant
  r = await api({ a: 'cards', stok: st });
  ok(r.ok && r.fan === f && all(r.cards, c => B.card(c.id)), f + ': cards — o‘z kartochkalari', r.cards?.slice(0, 1));
  r = await api({ a: 'kun.get', stok: st });
  ok(
    r.ok && all(r.qs, q => B.q(q.id)),
    f + ': kun.get',
    r.qs?.map(q => q.id),
  );
  r = await api({ a: 'exam.start', stok: st });
  ok(r.ok && all(r.qs, q => B.q(q.id)), f + ': exam.start', r.err || r.qs?.map(q => q.id));
  r = await api({ a: 'var.start', stok: st, n: 1 });
  ok(r.ok && all(r.qs, q => B.q(q.id)), f + ': var.start', r.err || r.qs?.map(q => q.id));
  // Blits: JH — blitz.start, DHN — dhn.start; teskarisi berilmaydi
  if (f === 'dhn') {
    r = await api({ a: 'dhn.start', stok: st, m: 'b' });
    ok(r.ok && all(r.qs, q => B.q(q.id)), 'dhn: dhn.start blits', r.err || r.qs?.map(q => q.id));
    r = await api({ a: 'blitz.start', stok: st });
    ok(r.err === 'fan', 'dhn: JH blitsi berilmaydi', r);
    r = await api({ a: 'smart.start', stok: st });
    ok(r.err === 'fan', 'dhn: JH aqlli mashqi berilmaydi', r);
    r = await api({ a: 'mock.start', stok: st });
    ok(r.err === 'fan', 'dhn: JH nazorat mashqi berilmaydi', r);
    r = await api({ a: 'dhn.cards', stok: st, t: 'd01' });
    ok(r.ok && r.cards.length > 0, 'dhn: dhn.cards', r);
  } else {
    r = await api({ a: 'blitz.start', stok: st });
    ok(r.ok && all(r.qs, q => B.q(q.id)), 'jh: blitz.start', r.err || r.qs?.map(q => q.id));
  }
  r = await api({ a: 'contest.get', stok: st, tt: Date.now() });
  ok(r.ok && (f === 'dhn' ? /_dhn$/.test(r.cid) : !/_/.test(r.cid)), f + ': musobaqa — o‘z fani', r.cid);
  await api({ a: 'act.add', stok: st, n: 10, ok: f === 'dhn' ? 9 : 7 });
}

// Reyting: fan bo'yicha; mijoz fan bermasa — tokendan
for (const f of ['dhn', 'jh']) {
  r = await api({ a: 'top', fan: f });
  ok(
    r.ok && all(r.list, x => x.fan === f),
    f + ': top (fan) — faqat shu fan',
    r.list?.map(x => x.fan),
  );
  r = await api({ a: 'top', stok: S[f] });
  ok(
    r.ok && all(r.list, x => !x.fan),
    f + ': top (filtrsiz) — bir odam bir qator, fan yo‘q (12.11 28-poll)',
    r.list?.map(x => x.fan),
  );
}

// Duel: DHN dueli — DHN savollari; JH talaba DHN dueliga qo'shila olmaydi
r = await api({ a: 'duel.new', stok: S.dhn });
const did = r.id;
ok(r.ok, 'dhn: duel.new', r);
r = await api({ a: 'duel.new', stok: S.dhn, fan: 'jh' });
ok(r.ok, 'dhn: yozilmagan fan (jh) so‘ralsa ham — joriy fan', r);
const did2 = r.id;
r = await api({ a: 'duel.join', stok: S.jh, id: did });
ok(r.err === 'fan' && r.fan === 'dhn', 'jh: DHN dueliga qo‘shilmaydi', r);
r = await api({ a: 'duel.join', stok: DH2, id: did });
ok(r.ok && r.me === 'b', 'dhn2: qo‘shildi', r);
await api({ a: 'duel.join', stok: DH2, id: did2 });
await new Promise(res => setTimeout(res, 5600));
for (const id of [did, did2]) {
  r = await api({ a: 'duel.state', stok: S.dhn, id });
  ok(
    r.ok && all(r.qs, q => DQ.has(q.id)),
    'dhn: duel savollari — DHN',
    r.qs?.map(q => q.id),
  );
}

// Yangilik: JH o'yini e'loni — faqat JH talabalariga
r = await A({ a: 'g31.set', id: 'zanjir', st: 'soon' });
r = await A({ a: 'g31.set', id: 'zanjir', st: 'open' });
r = await A({ a: 'news.drafts' });
const dr = (r.list || []).find(x => x.kind === 'game' && /zanjir/i.test(x.t));
ok(dr && dr.fan === 'jh', 'zanjir e’loni qoralamasi — fan: jh', dr);

await A({ a: 'plan.free', gr: 'MEHMON', free: 0 });
await A({ a: 'plan.free', gr: 'DHN', free: 0 });
console.log(`fan33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
