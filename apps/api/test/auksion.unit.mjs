// 29.11 (DOY-0035): coin auksioni (src/auksion.mjs) — qo'yish, stavka, qaytarish, anti-snipe, yakun, poyga.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/auksion.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';
import { giveCoins, ownGive, coinBal, coinHist } from '../src/v33.mjs';
import { wkOf } from '../src/hamyon.mjs';
import { PUBLIC_AUK, ADMIN_AUK, aukSettle, minBid } from '../src/auksion.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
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
const db = { prepare: stmt, batch: async list => Promise.all(list.map(s => s.all())) };
const mkS = () => new Store(db, {});
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
const kv = k => JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get(k)?.v ?? 'null');
const DAY = 864e5;
async function user(tg, name, coins = 0) {
  const pk = 'u:' + tg + ':jh',
    tok = 'tok' + String(tg).padEnd(30, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
    pk,
    tg,
    'jh',
    null,
    name,
    Date.now(),
  );
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + (await sha(tok)), { tg, pk, gr: 'MEHMON', name, exp: Date.now() + DAY });
  await giveCoins(mkS(), pk, coins, 'Sinov');
  return { pk, stok: tok };
}
const call = (a, b) => PUBLIC_AUK[a](mkS(), b);
const bal = u => coinBal(mkS(), u.pk);
const owns = async (u, id) => !!kv(await wkOf(mkS(), u.pk))?.own?.[id];
const lotOf = l => kv('auk').find(x => x.l === l);
const setLot = (l, f) =>
  put(
    'auk',
    kv('auk').map(x => (x.l === l ? { ...x, ...f(x) } : x)),
  );
const hist = async u => (await coinHist(mkS(), u.pk)).list.map(x => x.w);
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

const A = await user(9201, 'Aliyev Vali', 0),
  B = await user(9202, 'Boqiyev Sami', 500),
  C = await user(9203, 'Davron Ota', 500),
  E = await user(9204, 'Eshmat Jon', 500),
  F = await user(9205, 'Fozil Bek', 500),
  P = await user(9206, 'Pulsiz Nodir', 0);
await ownGive(mkS(), A.pk, 'fr_oltin');

// qo'yish
ok((await call('au.put', { stok: A.stok, id: 'fr_oltin', start: 5 })).err === 'bad', 'put: 10 dan kam — bad');
ok((await call('au.put', { stok: A.stok, id: 'fr_bronza', start: 50 })).err === 'item', 'put: bezak yo‘q — item');
const p1 = await call('au.put', { stok: A.stok, id: 'fr_oltin', start: 50 });
ok(
  p1.ok && p1.lot.st === 'on' && p1.lot.my_status === 'seller' && p1.lot.min === 50,
  'put: lot ochildi ' + JSON.stringify(p1),
);
ok(!(await owns(A, 'fr_oltin')), 'put: bezak qulflandi (hamyonda yo‘q)');
ok(Math.abs(lotOf(p1.l).end - Date.now() - DAY) < 5000, 'put: muddat 24 soat');
const L1 = p1.l;

// stavka qoidalari
ok((await call('au.bid', { stok: A.stok, l: L1, amount: 60 })).err === 'own', 'bid: sotuvchi o‘ziga — own');
const lo = await call('au.bid', { stok: B.stok, l: L1, amount: 40 });
ok(lo.err === 'low' && lo.min === 50, 'bid: past — low');
const b0 = await bal(B),
  r1 = await call('au.bid', { stok: B.stok, l: L1, amount: 50 });
ok(r1.ok && r1.lot.p === 50 && r1.lot.c === 1 && r1.lot.my_status === 'leading', 'bid: birinchi stavka');
ok((await bal(B)) === b0 - 50, 'bid: coin darhol yechildi');
ok(
  minBid(lotOf(L1)) === 55 && (await call('au.bid', { stok: B.stok, l: L1, amount: 60 })).err === 'lead',
  'bid: yetakchi qayta — lead',
);
ok((await call('au.bid', { stok: C.stok, l: L1, amount: 54 })).err === 'low', 'bid: qadam 5 — 54 o‘tmaydi');

// ustiga chiqish — oldingi yetakchiga to'liq qaytadi
const c0 = await bal(C);
ok((await call('au.bid', { stok: C.stok, l: L1, amount: 55 })).ok, 'bid: ustiga chiqildi');
ok((await bal(B)) === b0 && (await bal(C)) === c0 - 55, 'outbid: B ga 50 qaytdi, C dan 55');
const hb = await hist(B);
ok(hb[0] === 'Stavka qaytarildi' && hb[1] === 'Auksion stavkasi', 'tarix: kirim/chiqim yozildi ' + hb);
ok((await call('au.list', { stok: B.stok })).mine[0].my_status === 'outbid', 'list: B — outbid');
ok(
  (await call('au.bid', { stok: P.stok, l: L1, amount: (await bal(P)) + 60 })).err === 'coins',
  'bid: coin yetmaydi — coins',
);
ok((await call('au.off', { stok: A.stok, l: L1 })).err === 'bids', 'off: stavka bor — bids');

// 5% qadam katta narxda
setLot(L1, () => ({ p: 400 }));
ok(minBid(lotOf(L1)) === 420, 'qadam: 400 da 5% = 20');
setLot(L1, () => ({ p: 55 }));

// anti-snipe: oxirgi 2 daqiqada stavka — +2 daqiqa
const end0 = Date.now() + 60000;
setLot(L1, () => ({ end: end0 }));
ok((await call('au.bid', { stok: E.stok, l: L1, amount: 60 })).ok, 'snipe: stavka qabul qilindi');
ok(lotOf(L1).end === end0 + 120000, 'snipe: muddat 2 daqiqaga uzaydi');
setLot(L1, () => ({ end: Date.now() + 3600e3 }));
const e0 = await bal(E);
ok((await call('au.bid', { stok: F.stok, l: L1, amount: 65 })).ok, 'bid: F yetakchi');
ok(lotOf(L1).end > Date.now() + 3000e3, 'snipe: oxirgi 2 daqiqa emas — uzaymaydi');
ok((await bal(E)) === e0 + 60, 'outbid: E ga qaytdi');

// yakun: g'olib bezakni, sotuvchi 90% ni oladi
const a0 = await bal(A),
  f0 = await bal(F);
setLot(L1, () => ({ end: Date.now() - 1000 }));
const ls = await call('au.list', { stok: F.stok });
const won = ls.ended.find(x => x.l === L1);
ok(won?.st === 'sold' && won.my_status === 'won' && !ls.on.some(x => x.l === L1), 'settle: lot sotildi, F — won');
ok(await owns(F, 'fr_oltin'), 'settle: g‘olibda bezak');
ok((await bal(A)) === a0 + 58 && (await bal(F)) === f0, 'settle: sotuvchiga 65 − 10% = 58');
ok((await hist(A))[0] === 'Auksion savdosi', 'settle: sotuvchi tarixida «Auksion savdosi»');
await aukSettle(mkS());
ok((await bal(A)) === a0 + 58, 'settle: qayta yopish to‘lamaydi');
ok((await call('au.bid', { stok: B.stok, l: L1, amount: 100 })).err === 'ended', 'bid: tugagan — ended');

// stavkasiz — bezak egasiga qaytadi
await ownGive(mkS(), A.pk, 'fr_bronza');
const p2 = await call('au.put', { stok: A.stok, id: 'fr_bronza', start: 10 });
setLot(p2.l, () => ({ end: Date.now() - 1 }));
const m2 = await call('au.mine', { stok: A.stok });
ok(m2.mine.find(x => x.l === p2.l)?.st === 'none' && (await owns(A, 'fr_bronza')), 'settle: stavkasiz — qaytdi');
ok(
  m2.can.some(x => x.id === 'fr_bronza'),
  'mine: qo‘yish mumkin bezaklar ro‘yxati',
);

// off — stavkasiz bo'lsa
await ownGive(mkS(), A.pk, 'fr_kumush');
const p3 = await call('au.put', { stok: A.stok, id: 'fr_kumush', start: 20 });
ok((await call('au.off', { stok: B.stok, l: p3.l })).err === 'gone', 'off: begona lot — gone');
ok(
  (await call('au.off', { stok: A.stok, l: p3.l })).ok && (await owns(A, 'fr_kumush')),
  'off: olib qo‘yildi, bezak qaytdi',
);

// poyga: bir vaqtda ikki stavka — faqat bittasi o'tadi, yutqazganga qaytadi
await ownGive(mkS(), A.pk, 'fr_olmos');
const p4 = await call('au.put', { stok: A.stok, id: 'fr_olmos', start: 30 });
const [be, bf] = [await bal(E), await bal(F)];
const rr = await Promise.all([E, F].map(u => call('au.bid', { stok: u.stok, l: p4.l, amount: 30 })));
ok(
  rr.filter(x => x.ok).length === 1 && rr.find(x => !x.ok)?.err === 'low',
  'poyga: bittasi g‘olib ' + JSON.stringify(rr),
);
ok((await bal(E)) + (await bal(F)) === be + bf - 30 && lotOf(p4.l).c === 1, 'poyga: yutqazganga coin qaytdi');
// ustiga bir vaqtda ikki stavka — oldingi yetakchiga bir marta qaytadi
const lead = rr[0].ok ? E : F,
  l0 = await bal(lead),
  [bb, bc] = [await bal(B), await bal(C)];
const r2 = await Promise.all([B, C].map(u => call('au.bid', { stok: u.stok, l: p4.l, amount: 40 })));
ok(r2.filter(x => x.ok).length === 1, 'poyga 2: bittasi o‘tdi');
ok((await bal(lead)) === l0 + 30, 'poyga 2: yetakchiga bir marta qaytdi');
ok((await bal(B)) + (await bal(C)) === bb + bc - 40, 'poyga 2: ortiqcha yechilmadi');

// haftalik «Doyse auksioni»
ok((await ADMIN_AUK['au.new'](mkS(), { id: 'fr_jonli', start: 5 })).err === 'bad', 'doyse: past narx — bad');
const d1 = await ADMIN_AUK['au.new'](mkS(), { id: 'fr_jonli', start: 100, h: 168 });
const dl = (await call('au.list', { stok: B.stok })).on[0];
ok(d1.ok && dl.l === d1.l && dl.doyse === 1 && dl.who === 'Doyse', 'doyse: ro‘yxat boshida');
ok(Math.abs(lotOf(d1.l).end - Date.now() - 168 * 3600e3) < 5000, 'doyse: muddat sozlanadi');
await call('au.bid', { stok: B.stok, l: d1.l, amount: 100 });
setLot(d1.l, () => ({ end: Date.now() - 1 }));
await aukSettle(mkS());
ok(await owns(B, 'fr_jonli'), 'doyse: g‘olibga bezak');
ok(!JSON.stringify(await call('au.list', { stok: B.stok })).includes('9202'), 'list: uid/pk chiqmaydi');

if (bad.length) {
  console.error('auksion: YIQILDI\n - ' + bad.join('\n - '));
  process.exit(1);
}
console.log('auksion: ' + pass + ' ta tekshiruv o‘tdi');
