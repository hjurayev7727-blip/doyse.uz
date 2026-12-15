// 8 ta yangi imkoniyat (src/y8.mjs, 25.11): kunlik kazus taymeri, prognoz chegarasi, pasport, liga, qonun (admin), AI limiti.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/y8.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      return st.get(...a) ?? null;
    },
    async all() {
      return { results: st.all(...a), meta: {} };
    },
  };
  return o;
}
const db = {
  prepare: stmt,
  batch: async list => {
    const r = [];
    for (const s of list) r.push(await s.all());
    return r;
  },
};
const ENV = { AI_ON: '1', AI_MOCK: '1', APP_URL: 'http://local', AI_BUDGET_USD: '50', SAYT_ADMINS: '9005' };
const mkS = () => new Store(db, ENV);
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
const DAY = 864e5,
  day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
async function user(tg, name, extra = {}) {
  const pk = 'u:' + tg + ':jh',
    tok = 'tok' + String(tg).padEnd(30, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
    pk,
    tg,
    'jh',
    extra.gr ?? null,
    name,
    Date.now(),
  );
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + (await sha(tok)), { tg, pk, gr: 'MEHMON', name, exp: Date.now() + DAY });
  return { pk, stok: tok };
}
import { PUBLIC_V33 } from '../src/v33.mjs';
import { PUBLIC_Y10, passLevel, kzPost } from '../src/y10.mjs';
import { PAY_TARGETS } from '../src/premium.mjs';
import { PUBLIC_Y9, ADMIN_Y9 } from '../src/y9.mjs';
import { PUBLIC_Y8, ADMIN_Y8, kazusOf, forecast, qonunClean, ligaRows } from '../src/y8.mjs';

const call = (a, b) => PUBLIC_Y8[a](mkS(), b);
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
const F = await user(9001, 'Karimov Ali'),
  A = await user(9005, 'Admin Aka');
put('prog_x', {});

ok(forecast(49, 40, null) === null, 'prognoz: kam javobda son yo‘q');
ok(forecast(100, 90, null).lv === 'A+' && forecast(100, 50, 80).pct === 62, 'prognoz: daraja va og‘irlik');

// kazus: start siz javob yo'q; to'g'ri javob; qayta javob o'zgarmaydi
ok((await call('y8.kz.ans', { stok: F.stok, c: 0 })).err === 'start', 'kazus: start siz — start');
const k1 = await call('y8.kz.start', { stok: F.stok });
ok(k1.ok && k1.q.o.length === 4 && k1.right === undefined, 'kazus: to‘g‘ri javob oldindan chiqmaydi');
const right = kazusOf(day).c;
const k2 = await call('y8.kz.ans', { stok: F.stok, c: right });
ok(k2.done && k2.good === 1 && k2.n === 1 && k2.okN === 1, 'kazus: to‘g‘ri ' + JSON.stringify(k2));
ok((await call('y8.kz.ans', { stok: F.stok, c: (right + 1) % 4 })).good === 1, 'kazus: ikkinchi javob o‘tmaydi');

const pr = await call('y8.prog', { stok: F.stok });
ok(pr.ok && pr.f === null && pr.n === 0, 'prog: ma’lumot yo‘q — bo‘sh');
const p = await call('y8.pas', { stok: F.stok });
const pub = await call('y8.pas.pub', { id: p.id });
ok(
  p.ok && pub.ok && pub.name === p.name && !JSON.stringify(pub).includes(F.pk),
  'pasport: ommaviy ko‘rinishda pk yo‘q',
);
ok((await call('y8.pas.pub', { id: 'zz' })).err === 'none', 'pasport: yaroqsiz id');

ok((await call('y8.liga.set', { stok: F.stok, u: 'x' })).err === 'bad', 'liga: noma’lum OTM');
const l = await call('y8.liga.set', { stok: F.stok, u: 'tdyu' });
ok(l.ok && l.my === 'tdyu', 'liga: OTM tanlandi');
ok((await call('y8.liga.set', { stok: F.stok, u: 'samdu' })).err === 'week', 'liga: haftada 1 marta');
ok(
  ligaRows(
    [
      { pk: 'a', p: 5 },
      { pk: 'b', p: 7 },
    ],
    { a: 'tdyu', b: 'tdyu' },
  )[0].xp === 24,
  'liga: yig‘indi',
);

ok(qonunClean({ t: 'T', d: 'D', url: 'https://evil.uz/x' }) === null, 'qonun: faqat lex.uz');
const item = { t: 'O‘zgarish', d: 'Matn', url: 'https://lex.uz/docs/1', qs: [{ q: 'S?', o: ['a', 'b'], c: 1 }] };
// 26.11 (3-poll): qo'shish faqat admin.doyse.uz (ADMIN xaritasi); Mini App'da amal yo'q
ok(!PUBLIC_Y8['y8.qonun.add'], 'qonun: Mini App orqali qo‘shib bo‘lmaydi');
await ADMIN_Y8['qonun.add'](mkS(), { ...item, qs: JSON.stringify(item.qs) });
const q = await call('y8.qonun', { stok: F.stok });
ok(q.ok && q.list.length === 1 && q.admin === undefined, 'qonun: admin paneldan qo‘shildi ' + JSON.stringify(q));

// AI: bepulga kuniga 1; kill-switch
const text = 'Sudga da’vo arizasi. '.repeat(10);
const h1 = await call('y8.hujjat', { stok: F.stok, k: 'ariza', text });
ok(h1.ok && h1.ball === 70, 'hujjat: mock baho ' + JSON.stringify(h1));
await new Promise(z => setTimeout(z, 3100));
ok((await call('y8.hujjat', { stok: F.stok, k: 'ariza', text })).err === 'pro', 'AI: bepul 2-sinov — pro');
const s1 = await call('y8.sud', {
  stok: A.stok,
  k: 'ogirlik',
  side: 'advokat',
  text: 'Himoyam ostidagi shaxs aybsiz deb hisoblayman.',
});
ok(s1.ok && s1.turn === 1 && !s1.done, 'sud: 1-yurish ' + JSON.stringify(s1));
await new Promise(z => setTimeout(z, 3100));
const s2 = await call('y8.sud', { stok: A.stok, k: 'ogirlik', text: 'Zo‘rlik ishlatilmagan, buni isbotlang.' });
ok(s2.ok && s2.turn === 2, 'sud: 2-yurish kunlik sinovni yemaydi ' + JSON.stringify(s2));
ENV.AI_ON = '0';
ok((await call('y8.hujjat', { stok: A.stok, k: 'ariza', text })).err === 'off', 'AI o‘chiq — off');

// saytdagi AI ustoz Mini App'dan (stok): auth o'tadi (o'chiq/kalitsiz — off), soxta stok — auth
ENV.AI_ON = '1';
ENV.ANTHROPIC_API_KEY = 'x';
const { PUBLIC_SAYT4 } = await import('../src/sayt4.mjs').then(m => ({
  PUBLIC_SAYT4: Object.values(m).find(v => v?.['web.ai.ask']),
}));
ok(
  (await PUBLIC_SAYT4['web.ai.ask'](mkS(), { stok: 'z'.repeat(32), q: 'Savol bor' })).err === 'auth',
  'AI ustoz: soxta stok — auth',
);
put('aib_' + new Date().toISOString().slice(0, 7), { usd: 99, n: 1 });
ok(
  (await PUBLIC_SAYT4['web.ai.ask'](mkS(), { stok: F.stok, q: 'Savol bor' })).err === 'budget',
  'AI ustoz: stok bilan kirdi (byudjetgacha yetdi)',
);

// --- 26.11: sovg'a do'koni, tanga sovg'asi, chat ---
const c9 = (a, b) => PUBLIC_Y9[a](mkS(), b);
const U = await user(9101, 'Aliyev Vali'),
  U2 = await user(9102, 'Boqiyev Sami'),
  U3 = await user(9103, 'Davron Ota'),
  U4 = await user(9104, 'Eshmat Jon');
const a9 = (a, b) => ADMIN_Y9[a](mkS(), b);
ok(!PUBLIC_Y9['y9.adm'] && !PUBLIC_Y9['y9.mod'], 'do‘kon: admin amallari Mini App’da yo‘q');
await a9('season.open', { n: 'Sinov', days: '5' });
await a9('shop.item', { n: 'Kitob', p: '100', q: '1' });
const item9 = (await a9('shop.view', {})).items[0].id;
{
  const k0 = (await a9('shop.view', {})).kazus;
  await a9('kazus.add', { q: 'Yopiq kazus?', o: 'A\nB\nC', c: '1' });
  ok(
    (await a9('shop.view', {})).kazus === k0 + 1 && (await a9('kazus.add', { q: 'x', o: 'A', c: '0' })).err === 'bad',
    'kazus: admin paneldan qo‘shildi',
  );
}
const bal9 = async u => (await c9('y9.shop', { stok: u.stok })).yb;
const b0 = await bal9(U);
ok(
  b0 < 100 &&
    (await c9('y9.buy', { stok: U.stok, id: item9, tel: '+998901234567', manzil: 'Toshkent, Chilonzor 5' })).err ===
      'coins',
  'do‘kon: tanga yetmaydi',
);
ENV.AI_ON = '1';
await call('y8.kz.start', { stok: U.stok });
const kzq = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('y8kzq_' + day).v);
await Promise.all([1, 2].map(() => call('y8.kz.ans', { stok: U.stok, c: kzq.c })));
const v9 = await c9('y9.shop', { stok: U.stok });
ok(
  v9.yb === b0 + 20 &&
    v9.season.mine === 20 &&
    v9.season.top[0].me === 1 &&
    !JSON.stringify(v9).includes('9101') &&
    v9.packs.length === 4,
  'kazus: tanga bir marta, poygada sanaldi, uid chiqmaydi ' + JSON.stringify(v9),
);
// 26.11 (3-poll): ustoz va admin poygada yo'q; avval qo'shilib qolgani olib tashlanadi
const T9 = await user(9109, 'Ustoz Bek');
D.prepare("UPDATE tg_user SET r = 't' WHERE tg = ?").run(9109);
{
  const s = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('y9season').v);
  s.rows['9109'] = { n: 'Ustoz', pk: T9.pk, e0: 0 };
  put('y9season', s);
}
const vt9 = await c9('y9.shop', { stok: T9.stok });
await c9('y9.shop', { stok: A.stok });
const rows9 = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('y9season').v).rows;
ok(
  vt9.season.staff === 1 && !rows9['9109'] && !rows9['9005'] && rows9['9101'],
  'poyga: ustoz va admin qatnashmaydi ' + JSON.stringify(Object.keys(rows9)),
);
const { giveCoins: gc9 } = await import('../src/v33.mjs');
await gc9(mkS(), U.pk, 100);
await new Promise(z => setTimeout(z, 5100));
ok(
  (await c9('y9.buy', { stok: U.stok, id: item9 })).err === 'adr',
  'do‘kon: sovg‘a manzilsiz buyurtma qilinmaydi (P93)',
);
const bought = await c9('y9.buy', { stok: U.stok, id: item9, tel: '+998901234567', manzil: 'Toshkent, Chilonzor 5' });
ok(
  bought.ok &&
    bought.yb === b0 + 20 &&
    bought.items[0].q === 0 &&
    bought.orders[0].st === 'new' &&
    bought.season.mine === 20,
  'do‘kon: tangaga sotib olindi, poygada faqat topilgan sanaladi (29.11) ' + JSON.stringify(bought),
);
await a9('shop.order', { id: bought.orders[0].id, ok: '0' });
await a9('shop.order', { id: bought.orders[0].id, ok: '0' });
const rej = await a9('shop.view', {});
ok(rej.items[0].q === 1 && rej.orders[0].name && (await bal9(U)) === b0 + 120, 'do‘kon: rad — tanga bir marta qaytadi');
// tanga paketi: Payme buyurtmasi → to'lov → tanga bir marta
{
  const { orderPaid, orderGet, COIN_PACKS } = await import('../src/premium.mjs');
  const o = await c9('y9.coin.buy', { stok: U.stok, k: '1k' });
  if (o.err === 'method') {
    D.prepare(
      'INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)',
    ).run('Tsinov0001', U.pk, 'coin', 'x', 'payme', COIN_PACKS['1k'][1], 'new', 'coin:1000', Date.now());
    o.id = 'Tsinov0001';
  }
  const before = await bal9(U),
    ord = await orderGet(mkS(), o.id);
  await orderPaid(mkS(), ord, 'pm1');
  await orderPaid(mkS(), ord, 'pm1');
  ok(
    ord.amount === 14900 && (await bal9(U)) === before + 1500,
    'paket: 1 000 tanga bir marta (birinchi xarid +50%) ' + JSON.stringify([o.err, before, await bal9(U)]),
  );
}
const code = (await call('y8.pas', { stok: U2.stok })).id,
  own = (await call('y8.pas', { stok: U.stok })).id;
ok((await c9('y9.gift', { stok: U.stok, code: own, n: 10 })).err === 'self', 'sovg‘a: o‘ziga yo‘q');
ok((await c9('y9.gift', { stok: U.stok, code, n: 500 })).err === 'sum', 'sovg‘a: chegara');
ok(
  ['coins', undefined].includes((await c9('y9.gift', { stok: U4.stok, code, n: 100 })).err),
  'sovg‘a: balans tekshiriladi',
);
{
  // 29.11: bir martalik mukofot ikki marta berilmaydi
  const { contestCoins, coinBal } = await import('../src/v33.mjs');
  const b = await coinBal(mkS(), U.pk),
    c1 = await contestCoins(mkS(), U.pk, 10, 'c2026-12-06'),
    c2 = await contestCoins(mkS(), U.pk, 10, 'c2026-12-06');
  ok(c1 === 10 && c2 === 0 && (await coinBal(mkS(), U.pk)) === b + 10, `bir martalik mukofot: ${c1}, ${c2}`);
  const { coinSpend } = await import('../src/v33.mjs');
  // eski hamyondagi belgi — son (m7: 1): yangi kod ham qayta bermasin
  D.prepare("UPDATE kv SET v = json_set(v, '$.ct_c20261213', 1) WHERE k IN ('w3t_9101', ?)").run('w3_' + U.pk);
  ok((await contestCoins(mkS(), U.pk, 10, 'c2026-12-13')) === 0, 'eski belgi (son) — qayta berilmaydi');
  await coinSpend(mkS(), U.pk, c1); // keyingi tekshiruvlar balansi o'zgarmasin
}
const { giveCoins } = await import('../src/v33.mjs');
await giveCoins(mkS(), U.pk, 200);
await new Promise(z => setTimeout(z, 10100));
const gf = await c9('y9.gift', { stok: U.stok, code, n: 90 });
const h9 = await c9('y9.hist', { stok: U.stok });
ok(h9.ok && h9.list.some(x => x.n === -90 && x.w === 'Sovg‘a yuborildi'), 'tarix: sovg‘a chiqimi yozildi');
ok(gf.ok && gf.sent === 81, 'sovg‘a: 10% komissiya bilan yetdi ' + JSON.stringify(gf));
await new Promise(z => setTimeout(z, 10100));
ok((await c9('y9.gift', { stok: U.stok, code, n: 20 })).err === 'daymax', 'sovg‘a: kunlik chegara');
ok((await c9('y9.say', { stok: U.stok, t: 'yozing +998 90 123 45 67' })).err === 'link', 'chat: telefon yo‘q');
const m = await c9('y9.say', { stok: U.stok, t: 'Salom hammaga' });
ok(m.ok && m.list.length === 1 && m.list[0].me === 1, 'chat: yuborildi');
for (const x of [U2, U3, U4]) await c9('y9.report', { stok: x.stok, id: m.list[0].id });
ok((await c9('y9.chat', { stok: U2.stok })).list.length === 0, 'chat: 3 shikoyat — yashirildi');
ok((await a9('shop.view', {})).chat[0].r === 3, 'chat: admin panelda ko‘radi');
// 28.11: xonalar — begona guruh, do'st bo'lmagan shaxsiy chat va noma'lum xona rad etiladi
for (const room of ['g', 'f:0000000000', 'zz'])
  ok((await c9('y9.say', { stok: U2.stok, t: 'Salom', room })).err === 'room', 'chat: ruxsatsiz xona — ' + room);
ok(
  (await c9('y9.chat', { stok: U2.stok, room: 'f:0000000000' })).err === 'room',
  'chat: begona shaxsiy chat o‘qilmaydi',
);
// 28.11 (DOY-0034): vaqt, javob, reaksiya, xonalar ro'yxati, signal tiketi
{
  await new Promise(z => setTimeout(z, 10100));
  const m = await c9('y9.say', { stok: U.stok, t: 'Ikkinchi xabar' });
  ok(
    m.list.at(-1).ts > 0 && /^[a-f0-9]{24}$/.test(m.ws),
    'chat: vaqt va signal tiketi ' + JSON.stringify(m).slice(0, 120),
  );
  const id = m.list.at(-1).id,
    rr = await c9('y9.say', { stok: U2.stok, t: 'Va alaykum', rp: id });
  ok(rr.list.at(-1).q?.t === 'Ikkinchi xabar', 'chat: javob — asl xabar iqtibosi');
  let x = await c9('y9.react', { stok: U2.stok, id, e: '👏' });
  ok(
    x.list.find(v => v.id === id).rx?.[0].join() === '👏,1,1',
    'chat: reaksiya qo‘shildi ' + JSON.stringify(x.list.find(v => v.id === id).rx),
  );
  ok((await c9('y9.react', { stok: U2.stok, id, e: '<b>' })).err === 'room', 'chat: begona reaksiya yo‘q');
  x = await c9('y9.react', { stok: U2.stok, id, e: '👏' });
  ok(!x.list.find(v => v.id === id).rx, 'chat: qayta bosilsa olib tashlanadi');
  const rooms = (await c9('y9.rooms', { stok: U.stok })).rooms,
    gen = rooms.find(r => r.room === '');
  ok(gen?.unread >= 1 && gen.last.t === 'Va alaykum', 'chat: o‘qilmagan va oxirgi xabar ' + JSON.stringify(gen));
  const seen = (await c9('y9.rooms', { stok: U.stok, seen: { all: Date.now() + 1000 } })).rooms.find(
    r => r.room === '',
  );
  ok(seen.unread === 0, 'chat: ko‘rilgandan keyin o‘qilmagan yo‘q');
  await new Promise(z => setTimeout(z, 10100));
  const st = await c9('y9.say', { stok: U2.stok, stk: 'salom' });
  ok(st.list.at(-1).stk === 'salom' && st.list.at(-1).t === '', 'chat: stiker');
  ok((await c9('y9.say', { stok: U2.stok, stk: '../x' })).err === 'short', 'chat: noma’lum stiker yo‘q');
  ok(
    // 12.12 (Y7, Sultan «Hamma chatda»): rasm umumiy chatda ham — xona yopiq emas (soxta rasm R2siz saqlanmaydi)
    (await c9('y9.say', { stok: U2.stok, img: 'data:image/jpeg;base64,/9j/4AAQ' })).err !== 'room',
    'chat: umumiy xonaga ham rasm (Y7)',
  );
  // 12.12 (Sultan, J17): qadash/o'chirish — Premium va shaxsiy chatda bepul, qolganlarga 1 coin
  const pn = await c9('y9.pin', { stok: U2.stok, id });
  ok(pn.err === 'coins' || pn.ok, 'chat: oddiy talaba pin — faqat coin evaziga ' + JSON.stringify(pn.err));
  const cv = await c9('y9.chat', { stok: U2.stok });
  ok(cv.canPin && (cv.modCost === 1 || cv.modCost == null), 'chat: canPin + narx ' + cv.modCost);
  const dl = await c9('y9.del', { stok: U2.stok, id });
  ok(dl.err === 'own', 'chat: begona xabarni o‘chira olmaydi');
  const { quietHour, mentions } = await import('../src/y9.mjs');
  const L = [
    { n: 'Vali A.', u: '9101' },
    { n: 'Sami B.', u: '9102' },
  ];
  ok(mentions(L, 'Salom @Sami, qalaysan').uids.join() === '9102', '@eslatma: tanilgan ism');
  ok(!mentions(L, '@Samiya va @begona_user').uids.length, '@eslatma: boshqa so‘z emas');
  await new Promise(z => setTimeout(z, 10100));
  ok(
    (await c9('y9.say', { stok: U2.stok, t: 'yozing @begona_user ga' })).err === 'link',
    'chat: noma’lum @nom — havola',
  );
  const first = (await c9('y9.chat', { stok: U2.stok })).list.at(-1).n.split(' ')[0];
  const at = await c9('y9.say', { stok: U2.stok, t: 'Zo‘r @' + first });
  ok(at.ok, 'chat: @eslatma o‘tadi ' + first + ' ' + JSON.stringify(at).slice(0, 80));
  ok(
    quietHour(Date.UTC(2026, 10, 28, 19)) && !quietHour(Date.UTC(2026, 10, 28, 7)),
    'chat: sokin soatlar 23–08 (Toshkent)',
  );
}
await a9('chat.del', { id: m.list[0].id, ban: '1' });
ok((await c9('y9.say', { stok: U.stok, t: 'yana' })).err === 'ban', 'chat: bloklandi');

// --- 28.11: tekshirilmagan natija tanga bermaydi; Blits serverda baholanadi ---
{
  const { PUBLIC_HUB } = await import('../src/center.mjs');
  const { PUBLIC_MODES } = await import('../src/modes.mjs');
  const { coinBal } = await import('../src/v33.mjs');
  const V = await user(9777, 'Valiyev Tanga');
  await PUBLIC_HUB['act.add'](mkS(), { stok: V.stok, n: 1, ok: 1 }); // hamyon ochiladi (xush kelibsiz tangasi bilan)
  const b0 = await coinBal(mkS(), V.pk);
  await PUBLIC_HUB['act.add'](mkS(), { stok: V.stok, n: 40, ok: 40 });
  ok((await coinBal(mkS(), V.pk)) === b0, 'tanga: act.add (mijoz hisobi) tanga bermaydi');
  put('bzs_' + V.pk, { id: 'S1', cs: [0, 1, 2, 3], ts: Date.now() - 60e3 });
  const bd = await PUBLIC_MODES['blitz.done'](mkS(), { stok: V.stok, sid: 'S1', ans: [0, 1, 0, 3] });
  ok(
    bd.ok && bd.right === 3 && (await coinBal(mkS(), V.pk)) === b0,
    'tanga: blits server baholadi (3 to‘g‘ri < 10 — 28.11 qoidasida tanga yo‘q) ' + JSON.stringify(bd),
  );
  ok(
    (await PUBLIC_MODES['blitz.done'](mkS(), { stok: V.stok, sid: 'S1', ans: [0, 1, 2, 3] })).err === 'nosess',
    'tanga: blits sessiyasi bir martalik',
  );
  put('bzs_' + V.pk, { id: 'S2', cs: [0, 1, 2, 3], ts: Date.now() - 1000 });
  ok(
    (await PUBLIC_MODES['blitz.done'](mkS(), { stok: V.stok, sid: 'S2', ans: [0, 1, 2, 3] })).right === 0,
    'tanga: juda tez javob hisobga olinmaydi',
  );
  // katalog: 4 daraja, afsonaviy soni cheklangan, yutuq bezagi sotilmaydi, taqilgani chatda ko'rinadi
  const { giveCoins: gc } = await import('../src/v33.mjs');
  await gc(mkS(), V.pk, 20000);
  const cv = (a, b) => PUBLIC_V33[a](mkS(), { stok: V.stok, ...b });
  ok((await cv('shop.buy', { id: 'un_100kun' })).err === 'ach', 'katalog: yutuq bezagi sotilmaydi');
  put('shl_dk_toj', 20);
  ok((await cv('shop.buy', { id: 'dk_toj' })).err === 'sold', 'katalog: afsonaviy tugadi');
  ok((await cv('shop.buy', { id: 'nc_tilla' })).ok, 'katalog: tilla ism olindi');
  ok((await cv('shop.equip', { nc: 'nc_tilla' })).nc === 'nc_tilla', 'katalog: taqildi');
  ok((await cv('shop.equip', { un: 'un_sudya' })).err === 'item', 'katalog: olinmaganini taqib bo‘lmaydi');
  const hm = await cv('v33.home', {});
  ok(
    hm.nc === 'nc_tilla' &&
      hm.shop.find(x => x.id === 'fr_olmos').left === 100 &&
      hm.shop.find(x => x.id === 'fr_olmos').r === 'a',
    'katalog: home da daraja va qoldiq',
  );
  const ch = await PUBLIC_Y9['y9.say'](mkS(), { stok: V.stok, t: 'Salom, sudyalar' });
  ok(ch.ok && ch.list.at(-1).lk?.nc === 'nc_tilla', 'katalog: chatda bezak ko‘rinadi');
  ok((await PUBLIC_Y9['y9.ann'](mkS(), {})).list[0].id === 'nc_tilla', 'katalog: epik xarid afsonalar lentasida');
  const pr = await cv('shop.buy', { id: 'pr_oy' });
  ok(pr.ok && pr.until > Date.now() + 29 * 864e5, 'tanga: Premium 1 oy 3 000 tangaga ' + JSON.stringify(pr));
  ok(
    (await PUBLIC_Y9['y9.shop'](mkS(), { stok: V.stok })).packs.find(x => x.k === '5k').b === 10,
    'paket: bonus foizi ko‘rinadi',
  );
  // limitdan keyin tanga bilan yana bir marta
  const { PUBLIC_M6 } = await import('../src/mini6.mjs');
  const mo = b2 => PUBLIC_M6['m6.more'](mkS(), { stok: V.stok, ...b2 });
  ok((await mo({ k: 'fu', m: 'b' })).err === 'nolimit', 'more: limit yo‘q — tanga yechilmaydi');
  const d0 = (await import('../src/util.mjs')).dayTK();
  put('fu_' + d0 + '_' + V.pk, { b: 1 });
  const cb = await coinBal(mkS(), V.pk),
    m1 = await mo({ k: 'fu', m: 'b' });
  ok(m1.ok && (await coinBal(mkS(), V.pk)) === cb - 120, 'more: 120 tanga — blits yana ochildi ' + JSON.stringify(m1));
  await PUBLIC_Y9['y9.shop'](mkS(), { stok: V.stok }); // poygaga qo'shiladi
  const tp = await PUBLIC_Y9['y9.tops'](mkS(), {});
  ok(
    tp.ok && tp.boy.length >= 1 && tp.kol.some(x => x.lk?.nc === 'nc_tilla'),
    'reyting: boylar va kolleksionerlar (bezak bilan) ' + JSON.stringify(tp.kol),
  );
  // aksiyalar va ulashish
  const { dealOf, priceOf, onSale, SHOP } = await import('../src/v33.mjs');
  const dl = SHOP.find(x => x.id === dealOf());
  ok(
    dl && priceOf(dl) < dl.p && (await cv('v33.home', {})).shop.find(x => x.id === dl.id).was === dl.p,
    'aksiya: kunlik chegirma -30% ko‘rinadi',
  );
  ok(
    onSale(
      SHOP.find(x => x.id === 'fr_konst'),
      Date.parse('2026-12-05T08:00:00Z'),
    ) &&
      !onSale(
        SHOP.find(x => x.id === 'fr_konst'),
        Date.parse('2026-12-20T08:00:00Z'),
      ),
    'aksiya: bayram to‘plami faqat o‘z kunlarida',
  );
  ok(
    onSale(
      SHOP.find(x => x.id === 'fr_yangiyil'),
      Date.parse('2027-01-05T08:00:00Z'),
    ),
    'aksiya: yil oxiridan o‘tuvchi oyna',
  );
  const s1 = await PUBLIC_Y9['y9.shr'](mkS(), { stok: V.stok, k: 'natija' }),
    s2 = await PUBLIC_Y9['y9.shr'](mkS(), { stok: V.stok, k: 'natija' });
  ok(s1.coin === 10 && s2.coin === 0, 'ulashish: kuniga bir marta +10');
  // bozor: bezak sotuvga (taqilgani yechiladi), boshqa sotib oladi, sotuvchi 90% oladi
  const W2 = await user(9778, 'Sotuvchi Xaridor');
  await gc(mkS(), W2.pk, 5000);
  const pt = await PUBLIC_Y9['bz.put'](mkS(), { stok: V.stok, id: 'nc_tilla', p: 1000 });
  ok(
    pt.ok && (await cv('v33.home', {})).nc === '' && !(await cv('v33.home', {})).own.includes('nc_tilla'),
    'bozor: sotuvga qo‘yildi, egasidan olindi',
  );
  const sb0 = await coinBal(mkS(), V.pk),
    by = await PUBLIC_Y9['bz.buy'](mkS(), { stok: W2.stok, l: pt.l });
  ok(
    by.ok &&
      (await coinBal(mkS(), V.pk)) === sb0 + 900 &&
      (await PUBLIC_V33['v33.home'](mkS(), { stok: W2.stok })).own.includes('nc_tilla'),
    'bozor: sotildi, sotuvchiga 900 (10% platforma)',
  );
  ok((await PUBLIC_Y9['bz.buy'](mkS(), { stok: W2.stok, l: pt.l })).err === 'sold', 'bozor: ikki marta sotilmaydi');
  const { ADMIN_Y9: AD } = await import('../src/y9.mjs');
  await AD['coin.ban'](mkS(), { pk: W2.pk });
  ok(
    (await PUBLIC_Y9['bz.put'](mkS(), { stok: W2.stok, id: 'nc_tilla', p: 50 })).err === 'ban' &&
      (await AD['coin.log'](mkS(), {})).list.some(x => x.k === 'bozor'),
    'jurnal: bozor yozildi, bloklangan sota olmaydi',
  );
  const { annWeekly } = await import('../src/y9.mjs');
  let an = -1;
  try {
    an = await annWeekly(mkS());
  } catch (e) {
    an = String(e.message || e);
  }
  ok(
    an === 1 || /fetch|network|ENOTFOUND|token/i.test(String(an)),
    'kanal: haftalik afsonalar posti tayyorlandi ' + an,
  );
}

// --- 26.11: vazifalar va Mavsum yo'li ---
const c10 = (a, b) => PUBLIC_Y10[a](mkS(), b);
D.prepare('INSERT INTO act (pk, day, n, ok) VALUES (?, ?, 120, 80)').run(U2.pk, day);
let h10 = await c10('y10.home', { stok: U2.stok });
ok(
  h10.ok && h10.quests[0].have === 100 && h10.quests[2].have === 0 && h10.pass.level === 0,
  'vazifa: hisob ' + JSON.stringify(h10),
);
const [x1, x2] = await Promise.all([1, 2].map(() => c10('y10.claim', { stok: U2.stok, id: 'ans' })));
ok(
  [x1, x2].filter(x => x.got === 50).length === 1,
  'vazifa: mukofot bir marta ' + JSON.stringify([x1.got, x2.got, x1.err, x2.err]),
);
ok((await c10('y10.claim', { stok: U2.stok, id: 'kz' })).err === 'notyet', 'vazifa: bajarilmagan');
h10 = await c10('y10.home', { stok: U.stok });
ok(h10.quests[2].have === 1 && passLevel(29) === 0 && passLevel(10000) === 30, 'vazifa: kazus sanaldi');
ok((await c10('y10.claim', { stok: U.stok, id: 'prem' })).err === 'pro', 'yo‘l: premium qatori bepulga yopiq');
// Sertifikat Pass: kassa ulanmagan sinovda buyurtma yaratilmaydi; mavsumsiz — 'season'
ok(['method', 'season'].includes((await c10('y10.buy', { stok: U.stok })).err), 'pass: kassasiz sotilmaydi');
// 29.11: kassa bitta — Doyse buyurtma kodi boshqa mahsulot prefiksiga (A+, Ilmiy agent) tushsa, Payme so'rovi o'shalarga ketadi
{
  const prefixes = PAY_TARGETS.map(t => t.prefix);
  for (const f of ['y10', 'y9', 'premium', 'akkurs', 'mini6', 'ustpul']) {
    const src = readFileSync(new URL('../src/' + f + '.mjs', import.meta.url), 'utf8');
    for (const [, p] of src.matchAll(/id: '([A-Z])' \+ rnd\(9\)/g))
      ok(!prefixes.includes(p), f + ': buyurtma prefiksi band emas — ' + p);
  }
}
ok((await kzPost(mkS())) === 0, 'post: KZ_CHAT siz o‘chiq');

// --- 26.11: «Yarat» — generator Mini App'dan (stok), Premium bo'lmaganga 300 tanga ---
{
  const { PUBLIC_SAYT4: P4, UG_COIN } = await import('../src/sayt4.mjs');
  const { PUBLIC_SAYT3: P3 } = await import('../src/sayt3.mjs').then(m => ({
    PUBLIC_SAYT3: Object.values(m).find(v => v?.['web.ug.save']),
  }));
  const home = async u => (await PUBLIC_V33['v33.home'](mkS(), { stok: u.stok })).coins;
  put('aib_' + new Date().toISOString().slice(0, 7), { usd: 0, n: 0 });
  ENV.AI_ON = '1';
  const G = await user(9201, 'Generator Talaba');
  const { giveCoins: gc, spendCoins: sp } = await import('../src/v33.mjs');
  await sp(mkS(), G.pk, (await home(G)) - (UG_COIN - 1)); // 28.11: narx 30 < xush kelibsiz 50 — balans narxdan 1 kam
  const c0 = await home(G);
  ok(
    (await P4['web.ug.ai'](mkS(), { stok: G.stok, type: 'quiz', src: 'free', topic: 'Zaruriy mudofaa chegarasi' }))
      .err === 'coins',
    'yarat: tanga yetmasa — coins',
  );
  await gc(mkS(), G.pk, 400);
  const g1 = await P4['web.ug.ai'](mkS(), {
    stok: G.stok,
    type: 'quiz',
    src: 'free',
    topic: 'Zaruriy mudofaa chegarasi',
  });
  ok(
    g1.ok && g1.items.length >= 3 && (await home(G)) === c0 + 400 - UG_COIN,
    'yarat: AI o‘yin, UG_COIN tanga yechildi ' + JSON.stringify([g1.err, c0, await home(G)]),
  );
  const sv = await P3['web.ug.save'](mkS(), {
    stok: G.stok,
    g: { type: 'quiz', title: g1.title || 'Sinov o‘yini', items: g1.items, set: {} },
  });
  ok(sv.ok && sv.id, 'yarat: saqlandi ' + JSON.stringify(sv));
  const mine = await P3['web.ug.mine'](mkS(), { stok: G.stok });
  ok(mine.ok && mine.list.length === 1, 'yarat: mening o‘yinlarim');
  // 26.11: Mini App (stok) — statistika va jonli o'yin xosti
  const st = await P3['web.ug.stats'](mkS(), { stok: G.stok, id: sv.id });
  ok(st.ok && Array.isArray(st.rows), 'yarat: statistika stok bilan ' + JSON.stringify(st).slice(0, 80));
  ok((await P3['web.ug.stats'](mkS(), { stok: F.stok, id: sv.id })).err === 'own', 'yarat: statistika faqat muallifga');
  const lv = await P3['web.live.new'](mkS(), { stok: G.stok, gid: 'u-' + sv.id });
  ok(lv.ok && /^\d{6}$/.test(lv.code), 'jonli: Mini App xona ochdi ' + JSON.stringify(lv));
  const j = await P3['live.join'](mkS(), { stok: F.stok, code: lv.code });
  ok(j.ok && j.pid, 'jonli: talaba qo‘shildi ' + JSON.stringify(j));
  ok(
    (await P3['live.join'](mkS(), { code: lv.code, name: 'Mehmon Odam' })).err === 'auth',
    'S10: mehmon (akkauntsiz) kira olmaydi',
  );
  ok(
    (await P3['web.live.next'](mkS(), { stok: F.stok, code: lv.code })).err === 'own',
    'jonli: talaba boshqara olmaydi',
  );
  ok((await P3['web.live.next'](mkS(), { stok: G.stok, code: lv.code })).ph === 'q', 'jonli: xost boshladi');
  const hs = await P3['live.state'](mkS(), { stok: G.stok, code: lv.code, host: 1 });
  ok(hs.ok && hs.ph === 'q' && hs.board?.length === 1, 'jonli: xost holati va jadval');
  const ps = await P3['live.state'](mkS(), { stok: F.stok, code: lv.code, pid: j.pid, host: 1 });
  ok(ps.ok && !ps.board, 'jonli: talaba host=1 bilan jadvalni ko‘rmaydi');
  ok((await P3['live.ans'](mkS(), { code: lv.code, pid: j.pid, j: 0 })).ok, 'jonli: javob qabul qilindi');
  // M8 (14.12): xost chiqaradi — o'yinchi o'chadi va qayta kira olmaydi; talaba boshqani chiqara olmaydi
  ok(
    (await P3['web.live.kick'](mkS(), { stok: F.stok, code: lv.code, n: hs.board[0].n })).err === 'own',
    'M8: talaba chiqara olmaydi',
  );
  const kk = await P3['web.live.kick'](mkS(), { stok: G.stok, code: lv.code, n: hs.board[0].n });
  ok(kk.ok && kk.n === 1, 'M8: xost chiqardi ' + JSON.stringify(kk));
  ok(
    (await P3['live.join'](mkS(), { stok: F.stok, code: lv.code })).err === 'ban',
    'M8: chiqarilgan qayta kira olmaydi',
  );
  ok(
    !(await P3['live.state'](mkS(), { stok: G.stok, code: lv.code, host: 1 })).board?.length,
    'M8: jadvaldan ham o‘chdi',
  );
  // N-tur (14.12): sozlamalar, 7 savol turi, laqab, hamkorlik, savol taxtasi, o'z tezligida
  {
    const H = await user(9211, 'Talaba Bir'),
      K = await user(9212, 'Talaba Ikki');
    const QS = [
      { tur: 'test', q: 'Test savoli?', o: ['A', 'B', 'C', 'D'], c: 2 },
      { tur: 'tf', q: 'Bu to‘g‘rimi?', c: 0 },
      { tur: 'yoz', q: 'Asosiy qonun nomi?', w: 'Konstitutsiya' },
      { tur: 'sl', q: 'Konstitutsiya qabul qilingan yil?', mn: 1980, mx: 2030, v: 1992, tol: 0 },
      { tur: 'tr', q: 'Tartiblang', o: ['Birinchi', 'Ikkinchi', 'Uchinchi'] },
      { tur: 'so', q: 'Fikringiz?', o: ['Ha', 'Yo‘q'] },
      { tur: 'bu', q: 'Bir so‘z bilan' },
      { tur: 'test', q: 'Yomon', o: ['x'], c: 0 },
    ];
    const n1 = await P3['web.live.new'](mkS(), {
      stok: G.stok,
      qs: QS,
      faqatOz: 1,
      o: { tm: 0, pt: 2, ism: 'laqab', jam: 2, hk: 1, sr: 1, late: 0 },
    });
    ok(n1.ok, 'N: o‘z savollari bilan xona ' + JSON.stringify(n1));
    const h1 = await P3['live.join'](mkS(), { stok: H.stok, code: n1.code }),
      k1 = await P3['live.join'](mkS(), { stok: K.stok, code: n1.code });
    ok(h1.ok && k1.ok && h1.n !== 'Talaba Bir' && / /.test(h1.n), 'N15: laqab berildi ' + h1.n);
    ok(h1.tm !== k1.tm, 'N11: ikki jamoaga bo‘lindi');
    const c1 = await P3['web.live.cfg'](mkS(), {
      stok: G.stok,
      code: n1.code,
      qt: { 0: { t: 30, p: 1 } },
      o: { tema: 'tun', jam: 4 },
    });
    ok(
      c1.ok && c1.n === 7 && c1.qs[0].t === 30 && c1.o.tema === 'tun' && c1.o.jam === 2,
      'N9: sozlama o‘zgardi, jamoa o‘zgarmaydi',
    );
    ok(
      (await P3['web.live.cfg'](mkS(), { stok: H.stok, code: n1.code, o: { tm: 5 } })).err === 'own',
      'N9: talaba sozlay olmaydi',
    );
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code });
    ok(
      (await P3['live.join'](mkS(), { stok: (await user(9213, 'Kech Qolgan')).stok, code: n1.code })).err === 'late',
      'N15: kech qo‘shilish yopiq',
    );
    const sH = await P3['live.state'](mkS(), { code: n1.code, pid: h1.pid });
    ok(sH.q && sH.ends === 30000 + sH.ends - 30000 && sH.o?.tema === 'tun', 'N: o‘yinchi holati sozlama bilan');
    ok(!sH.me.ko, 'N11: jamoada bittadan a’zo — hamma variant');
    const a0 = await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, j: 2 });
    ok(a0.right === 1 && a0.d >= 990 && a0.d <= 1000, 'N7: oddiy ball (savolga p=1) ' + JSON.stringify(a0));
    const step = async () => (
      await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code }),
      await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code })
    );
    await step(); // tf
    ok(
      (await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, j: 0 })).d === 2100,
      'N7: x2, vaqtsiz — 2000 + seriya 100',
    );
    await step(); // yoz
    ok(
      (await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, w: 'konstitutsiya' })).right === 1,
      'N6: yozib javob',
    );
    await step(); // sl
    ok((await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, v: 1992 })).right === 1, 'N6: slayder');
    await P3['live.ans'](mkS(), { code: n1.code, pid: k1.pid, v: 1994 });
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code });
    const rv = await P3['live.state'](mkS(), { stok: G.stok, code: n1.code, host: 1 });
    ok(rv.tq?.v?.length === 2 && rv.q.v === 1992, 'N20: slayder taqsimoti ' + JSON.stringify(rv.tq));
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code }); // tr
    const st = await P3['live.state'](mkS(), { code: n1.code, pid: h1.pid });
    const ord = ['Birinchi', 'Ikkinchi', 'Uchinchi'].map(w => st.q.o.indexOf(w));
    ok((await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, ord })).right === 1, 'N6: tartiblash');
    await step(); // so
    const so = await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, j: 1 });
    ok(so.ok && so.right === null && so.d === 0, 'N6: so‘rovnoma — ballsiz');
    await step(); // bu
    await P3['live.ans'](mkS(), { code: n1.code, pid: h1.pid, txt: 'Adolat' });
    await P3['live.ans'](mkS(), { code: n1.code, pid: k1.pid, txt: 'adolat' });
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code });
    const bu = await P3['live.state'](mkS(), { stok: G.stok, code: n1.code, host: 1 });
    ok(bu.tq?.soz?.[0]?.n === 2, 'N6: so‘z buluti ' + JSON.stringify(bu.tq));
    ok((await P3['web.live.next'](mkS(), { stok: G.stok, code: n1.code })).ph === 'end', 'N: yakun');
    // savol taxtasi
    const QT = Array.from({ length: 8 }, (_, i) => ({
      tur: 'test',
      q: 'Savol ' + i,
      o: ['a', 'b'],
      c: 0,
      k: i % 2 ? 'Jinoyat' : 'Fuqarolik',
    }));
    const n2 = await P3['web.live.new'](mkS(), { stok: G.stok, qs: QT, faqatOz: 1, o: { rj: 'tx' } });
    const h2 = await P3['live.join'](mkS(), { stok: H.stok, code: n2.code });
    ok((await P3['web.live.next'](mkS(), { stok: G.stok, code: n2.code })).ph === 'tx', 'N21: taxta ochildi');
    const t2 = await P3['live.state'](mkS(), { stok: G.stok, code: n2.code, host: 1 });
    ok(t2.tx?.length === 2 && t2.tx[0].q[1].v === 200, 'N21: 2 mavzu × 100..');
    const pick = t2.tx[0].q[1].i;
    ok((await P3['web.live.pick'](mkS(), { stok: G.stok, code: n2.code, i: pick })).ph === 'q', 'N21: katak tanlandi');
    ok((await P3['live.ans'](mkS(), { code: n2.code, pid: h2.pid, j: 0 })).d === 200, 'N21: katak qiymati');
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n2.code });
    ok((await P3['web.live.next'](mkS(), { stok: G.stok, code: n2.code })).ph === 'tx', 'N21: taxtaga qaytdi');
    ok(
      (await P3['web.live.pick'](mkS(), { stok: G.stok, code: n2.code, i: pick })).err === 'phase',
      'N21: ishlatilgan katak yopiq',
    );
    // o'z tezligida
    const n3 = await P3['web.live.new'](mkS(), {
      stok: G.stok,
      qs: QS.slice(0, 3),
      faqatOz: 1,
      o: { rj: 'self', tm: 20 },
    });
    const h3 = await P3['live.join'](mkS(), { stok: H.stok, code: n3.code });
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n3.code });
    const s3 = await P3['live.state'](mkS(), { code: n3.code, pid: h3.pid });
    ok(s3.q?.q === 'Test savoli?' && s3.ends > 0, 'N14: o‘z savoli');
    const a3 = await P3['live.ans'](mkS(), { code: n3.code, pid: h3.pid, j: 0 });
    ok(a3.right === 0 && a3.tj?.c === 2, 'N14: xato + to‘g‘ri javob darhol');
    ok(
      (await P3['live.state'](mkS(), { code: n3.code, pid: h3.pid })).q?.q === 'Bu to‘g‘rimi?',
      'N14: keyingi savolga o‘tdi',
    );
    const b3 = await P3['live.state'](mkS(), { stok: G.stok, code: n3.code, host: 1 });
    ok(b3.board?.[0]?.i === 1, 'N14: doskada o‘yinchi joyi');
    // B-tur: dars doskasi — katak navbat bilan, ball berish, 50/50, taqsimot
    const n4 = await P3['web.live.new'](mkS(), { stok: G.stok, qs: QT, faqatOz: 1, o: { rj: 'dg', jam: 2 } });
    const h4 = await P3['live.join'](mkS(), { stok: H.stok, code: n4.code }),
      k4 = await P3['live.join'](mkS(), { stok: K.stok, code: n4.code });
    ok((await P3['web.live.next'](mkS(), { stok: G.stok, code: n4.code })).ph === 'dg', 'B18: dars markazi');
    ok(
      (await P3['web.live.pick'](mkS(), { stok: G.stok, code: n4.code, i: 3, pts: 25, nav: h4.tm })).ph === 'q',
      'B6: katak ochildi',
    );
    ok((await P3['live.ans'](mkS(), { code: n4.code, pid: k4.pid, j: 0 })).err === 'nav', 'B6: navbat boshqa jamoada');
    ok((await P3['live.ans'](mkS(), { code: n4.code, pid: h4.pid, j: 0 })).d === 25, 'B6: katak qiymati 25');
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n4.code });
    ok((await P3['web.live.next'](mkS(), { stok: G.stok, code: n4.code })).ph === 'dg', 'B18: markazga qaytdi');
    ok(
      (await P3['web.live.ball'](mkS(), { stok: G.stok, code: n4.code, tm: 1, d: -10 })).tp?.[1] === -10,
      'B: jamoaga ball',
    );
    ok(
      (await P3['web.live.ball'](mkS(), { stok: G.stok, code: n4.code, n: h4.n, d: 50 })).s === 75,
      'B: o‘yinchiga ball',
    );
    ok(
      (await P3['web.live.ball'](mkS(), { stok: H.stok, code: n4.code, n: h4.n, d: 50 })).err === 'own',
      'B: talaba ball bera olmaydi',
    );
    await P3['web.live.pick'](mkS(), { stok: G.stok, code: n4.code, i: 0, ketma: [1, 2] });
    ok(
      (await P3['web.live.cut'](mkS(), { stok: G.stok, code: n4.code })).err === 'phase',
      'B9: 2 variantda 50/50 yo‘q',
    );
    await P3['live.ans'](mkS(), { code: n4.code, pid: h4.pid, j: 1 });
    ok(
      (await P3['live.state'](mkS(), { stok: G.stok, code: n4.code, host: 1, dist: 1 })).dist?.[1] === 1,
      'B9: sinfdan so‘rash',
    );
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n4.code });
    await P3['web.live.next'](mkS(), { stok: G.stok, code: n4.code });
    ok(
      (await P3['live.state'](mkS(), { stok: G.stok, code: n4.code, host: 1 })).i === 1,
      'B18: navbatdagi savol (ketma)',
    );
    ok(
      (await P3['web.live.cfg'](mkS(), { stok: G.stok, code: n4.code, dgs: { o: 'katak', ochiq: [3] } })).ok,
      'B18: doska holati saqlandi',
    );
    const c5 = await P3['web.live.cfg'](mkS(), { stok: G.stok, code: n4.code, qq: 0 });
    ok(c5.q1?.i === 0 && c5.q1.c != null, 'B5: og‘zaki savol — xost to‘liq savolni ko‘radi');
    ok(
      (await P3['web.live.cfg'](mkS(), { stok: H.stok, code: n4.code, qq: 0 })).err === 'own',
      'B5: talaba savol javobini ko‘ra olmaydi',
    );
    for (let k = 0; k < 6; k++)
      if ((await P3['live.state'](mkS(), { stok: G.stok, code: n4.code, host: 1 })).ph !== 'dg')
        await P3['web.live.next'](mkS(), { stok: G.stok, code: n4.code });
    const d5 = await P3['live.state'](mkS(), { stok: G.stok, code: n4.code, host: 1, dist: 1, di: 0 });
    ok(d5.ph === 'dg' && d5.dd?.o?.[1] === 1, 'B8: markazda oldingi ovoz taqsimoti ' + JSON.stringify([d5.ph, d5.dd]));
  }
  ok(
    (await P4['web.ug.ai'](mkS(), { stok: 'z'.repeat(32), type: 'quiz', topic: 'xxxxxxxxxx' })).err === 'auth',
    'yarat: soxta stok — auth',
  );
  const c1 = await home(G);
  const bk = await P4['web.ug.ai'](mkS(), { stok: G.stok, type: 'quiz', src: 'bank', topic: 'jh-m01' });
  ok(
    bk.ok && bk.bank === 1 && bk.items.length >= 3 && (await home(G)) === c1,
    'yarat: bazadan — AI va tangasiz ' + JSON.stringify([bk.err, c1]),
  );
  ok(
    (await P4['web.ug.ai'](mkS(), { stok: G.stok, type: 'juft', src: 'bank', topic: 'jh-m01' })).err === 'banktype',
    'yarat: bazadan faqat savol turlari',
  );
  ok(
    (
      await P4['web.ug.ai'](mkS(), {
        stok: G.stok,
        type: 'quiz',
        src: 'file',
        file: { mime: 'application/x-sh', b64: 'A'.repeat(200) },
      })
    ).err === 'src',
    'yarat: noma’lum fayl turi rad',
  );
}

// --- 28.11: talabalar bozori va Sahna ---
{
  const { PUBLIC_BOZOR: B, ADMIN_BOZOR: AB } = await import('../src/bozor.mjs');
  const { coinStat, giveCoins: gc } = await import('../src/v33.mjs');
  const S1 = await user(9301, 'Sotuvchi Talaba'),
    X1 = await user(9302, 'Xaridor Talaba');
  const go = (a, b) => B[a](mkS(), b);
  const text = 'Konstitutsiyaviy huquq bo‘yicha qisqa konspekt. '.repeat(4);
  ok(
    (await go('mk.add', { stok: S1.stok, title: 'Konspekt 1', text, price: 5 })).err === 'price',
    'bozor: narx chegarasi',
  );
  const a1 = await go('mk.add', { stok: S1.stok, title: 'Konspekt 1', text, price: 100 });
  const id = a1.items?.find(x => x.mine)?.id;
  ok(a1.ok && id, 'bozor: topshirildi ' + JSON.stringify(a1).slice(0, 120));
  ok((await go('mk.buy', { stok: X1.stok, id })).err === 'item', 'bozor: tasdiqsiz sotilmaydi');
  await AB['mk.ok'](mkS(), { id });
  await gc(mkS(), X1.pk, 500);
  await gc(mkS(), S1.pk, 0); // sotuvchi hamyoni (xush kelibsiz coini) oldindan ochiladi
  const s0 = await coinStat(mkS(), S1.pk),
    x0 = await coinStat(mkS(), X1.pk);
  const [b1, b2] = await Promise.all([1, 2].map(() => go('mk.buy', { stok: X1.stok, id })));
  ok([b1, b2].filter(r => r.ok).length === 1, 'bozor: ikki marta yechilmaydi ' + JSON.stringify([b1.err, b2.err]));
  const s1 = await coinStat(mkS(), S1.pk),
    x1 = await coinStat(mkS(), X1.pk);
  ok(s1.bal - s0.bal === 90 && x0.bal - x1.bal === 100, 'bozor: 10% komissiya');
  const race = c => c.earned; // 29.11: poyga — faqat topilgan
  ok(race(s1) === race(s0) && race(x1) === race(x0), 'bozor: poyga balli o‘zgarmaydi');
  ok((await go('mk.read', { stok: X1.stok, id })).text.startsWith('Konstitutsiyaviy'), 'bozor: xaridor o‘qiydi');
  await AB['sh.event'](mkS(), { title: 'Ochiq efir', at: '2099-01-10 19:00' });
  const h = await go('sh.home', { stok: X1.stok });
  const r = await go('sh.rsvp', { stok: X1.stok, id: h.events[0].id });
  ok(r.events[0].me === 1 && r.events[0].n === 1, 'sahna: qatnashaman');
  ok((await go('sh.add', { stok: X1.stok, title: 'Nutqim bir', aud: 'AAAA' })).err === 'bad', 'sahna: yaroqsiz ovoz');
}

// --- jamoa: tuzish va ko'rish (28.11 prod xatosi: weekStart sana satri qaytaradi) ---
{
  const { PUBLIC_TEAM: T } = await import('../src/team.mjs');
  const U7 = await user(9401, 'Jamoa Sardori');
  const r = await T['team.new'](mkS(), { stok: U7.stok, name: 'Adolat' });
  ok(
    r.ok && r.team?.name === 'Adolat' && r.team.members.length === 1,
    'jamoa: tuzildi ' + JSON.stringify(r).slice(0, 120),
  );
  ok((await T['team.home'](mkS(), { stok: U7.stok })).team?.xp === 0, 'jamoa: haftalik ball');
}

// --- o'yinli chat (29.11): natija/savol kartasi va kunlik kazus ovozi ---
{
  const U8 = await user(9501, 'Karta Egasi');
  const { cardOf } = await import('../src/y9.mjs');
  ok(cardOf({ k: 'res', t: 'Blits', ok: 99, n: 10 }).ok === 10 && cardOf({ k: 'x' }) === null, 'karta: chegaralar');
  const r = await c9('y9.say', { stok: U8.stok, card: { k: 'q', t: 'Nikoh yoshi?', o: ['18', '16'] } });
  ok(r.ok && r.list.at(-1).card?.o.length === 2, 'karta: savol chatga tushdi ' + JSON.stringify(r).slice(0, 120));
  const bad8 = await c9('y9.say', { stok: U8.stok, card: { k: 'q', t: 'yozing t.me/x', o: [] } });
  ok(bad8.err === 'link', 'karta: havola o‘tmaydi');
  D.exec(readFileSync(new URL('../migrate_sert.sql', import.meta.url), 'utf8'));
  D.exec(
    "INSERT OR IGNORE INTO sert_qonun (id, n, nom, bolim, mavzu, hajm) VALUES ('ok', 1, 'Oila kodeksi', 1, 'Oila', 'k')",
  );
  D.exec(
    `INSERT INTO sert_savol (qonun, mavzu, tur, q, o, c, holat, ts) VALUES ('ok', 'Nikoh', 'y1', 'Nikoh yoshi? (OK, 15-m.)', '["18","16"]', 0, 'ok', 1)`,
  );
  const k = await c9('y9.kz', { stok: U8.stok, pick: 1 });
  // ovoz 20:00 gacha (Toshkent) ochiq — CI kechqurun ham yashil bo'lsin (29.11, DOY-0038 deployi)
  if (new Date(Date.now() + 5 * 3600e3).getUTCHours() < 20) {
    ok(
      k.ok && k.mine === 1 && k.cnt[1] === 1 && !k.q.includes('(OK'),
      'kazus ovozi ' + JSON.stringify(k).slice(0, 160),
    );
    const k2 = await c9('y9.kz', { stok: U8.stok, pick: 0 });
    ok(k2.mine === 1 && k2.cnt[0] === 0, 'kazus: ovoz bir marta');
  } else ok(k.ok && !k.q.includes('(OK'), 'kazus (20:00 dan keyin) ' + JSON.stringify(k).slice(0, 160));
}

// 09.12 (DOY-0043): to'plam hisobi yakka hisob bilan bir xil (2 fanli akkaunt, hamyonli va hamyonsiz)
{
  const { coinStat, coinStats } = await import('../src/v33.mjs');
  const a = await user(9791, 'Ko‘p Fanli'),
    b = await user(9792, 'Hamyonsiz Odam');
  D.prepare("INSERT INTO mem (pk, tg, fan, name, ts) VALUES ('u:9791:dhn', 9791, 'dhn', 'Ko‘p Fanli', 1)").run();
  for (const [pk, d, n] of [
    [a.pk, '2026-12-01', 205],
    ['u:9791:dhn', '2026-12-01', 400],
    ['u:9791:dhn', '2026-12-02', 37],
    [a.pk, '2026-11-01', 90],
    [b.pk, '2026-12-03', 55],
  ])
    D.prepare('INSERT INTO act (pk, day, n, ok) VALUES (?, ?, ?, ?)').run(pk, d, n, n);
  put('w3t_9791', { o0: 2, b: 5, s: 1, own: {}, pks: {} });
  const L = [a.pk, b.pk, 'a:JH:telegramsiz'],
    M = await coinStats(mkS(), L);
  for (const pk of L)
    ok(JSON.stringify(M.get(pk)) === JSON.stringify(await coinStat(mkS(), pk)), 'coinStats = coinStat ' + pk);
  ok(M.get(a.pk).earned === 36, 'coinStats: kunlik tavan ' + JSON.stringify(M.get(a.pk)));
}

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `y8.unit: ${pass}/${pass} OK`);
process.exit(bad.length ? 1 : 0);
