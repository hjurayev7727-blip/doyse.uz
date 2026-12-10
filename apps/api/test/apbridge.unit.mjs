// A+ → Doyse hamyon ko'prigi (src/apbridge.mjs): sir, profilsiz akkaunt, bir martalik berish, atomar yechish, do'kon.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/apbridge.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { PUBLIC_AP, AP } from '../src/apbridge.mjs';
import { hmacHex } from '../src/util.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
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
const SEC = 'lokal-sinov-kaliti-0123456789abcdef0123';
const S = () => new Store(db, { APLUS_SSO_SECRET: SEC });
const call = (a, b) => PUBLIC_AP[a](S(), { sec: SEC, ...b });
D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
  'u:777:jh',
  777,
  'jh',
  null,
  'Sulton J.',
  Date.now(),
);

let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

ok((await PUBLIC_AP['ap.w'](S(), { sec: 'x'.repeat(SEC.length), tg: 777 })).err === 'auth', 'noto‘g‘ri sir — auth');
ok((await PUBLIC_AP['ap.w'](S(), { tg: 777 })).err === 'auth', 'sirsiz — auth');
{
  // 26.11: Doyse profili yo'q — hamyon Telegram akkauntga (w3t_999) ochiladi; keyin Doyse profili shu hamyonga qo'shiladi
  const w0 = await call('ap.w', { tg: 999 });
  ok(w0.ok === 1 && typeof w0.coin === 'number', 'Doyse profili yo‘q — hamyon baribir ochiladi');
  const g = await call('ap.give', { tg: 999, n: 5, key: 'att_nopk1' });
  ok(g.ok === 1 && g.coin === w0.coin + 5, 'profilsiz talabaga tanga yoziladi');
  ok((await call('ap.w', { tg: 0 })).err === 'nopk', 'noto‘g‘ri tg — nopk');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
    'u:999:jh',
    999,
    'jh',
    null,
    'Yangi',
    Date.now(),
  );
  const w1 = await call('ap.w', { tg: 999 });
  ok(w1.ok === 1 && w1.coin === g.coin, 'keyin Doyse profili ochilsa — tangalar o‘sha hamyonda qoladi');
}
const w0 = await call('ap.w', { tg: 777 });
ok(
  w0.ok === 1 && typeof w0.coin === 'number' && Array.isArray(w0.shop) && w0.shop.some(x => x.id === 'fz'),
  'balans va do‘kon',
);
const c0 = w0.coin;
const g1 = await call('ap.give', { tg: 777, n: 20, key: 'mashq_a1' });
ok(g1.ok === 1 && g1.coin === c0 + 20, 'berish +20');
ok((await call('ap.give', { tg: 777, n: 20, key: 'mashq_a1' })).err === 'dup', 'bir kalit — bir marta');
ok((await call('ap.give', { tg: 777, n: AP.giveMax + 1, key: 'katta_1' })).err === 'arg', 'chegaradan ko‘p berilmaydi');
ok((await call('ap.give', { tg: 777, n: 5, key: 'x' })).err === 'arg', 'yaroqsiz kalit');
const sp = await call('ap.spend', { tg: 777, n: 10, key: 'jk_a1_50_2' });
ok(sp.ok === 1 && sp.coin === c0 + 10, 'yechish −10');
const sp2 = await call('ap.spend', { tg: 777, n: 10, key: 'jk_a1_50_2' });
ok(sp2.ok === 1 && sp2.dup === 1 && sp2.coin === c0 + 10, 'qayta urinish — ikkinchi marta yechilmaydi');
ok((await call('ap.spend', { tg: 777, n: 10 })).err === 'arg', 'kalitsiz yechish — arg');
ok((await call('ap.spend', { tg: 777, n: 1999, key: 'katta_s1' })).err === 'coins', 'yetmasa — coins');
// 29.11: bonus kuniga ko'pi bilan EARN.day — keyingi xaridlar uchun hamyon topilmagan kirim bilan to'ldiriladi
for (let i = 0; i < 3; i++) await call('ap.give', { tg: 777, n: 40, key: 'tld_' + i });
ok((await call('ap.w', { tg: 777 })).coin === c0 + 70 - 10, 'A+ coini ham kunlik tavanga kiradi');
const fill = () =>
  D.prepare(
    "UPDATE kv SET v = json_set(v, '$.lb', COALESCE(json_extract(v, '$.lb'), json_extract(v, '$.b')), '$.b', json_extract(v, '$.b') + 800) WHERE k = 'w3t_777'",
  ).run();
fill();
const fz = await call('ap.buy', { tg: 777, id: 'fz' });
ok(fz.ok === 1 && fz.fz === 1, 'muzlatgich sotib olindi');
const hat = await call('ap.buy', { tg: 777, id: 'hat' });
ok(hat.ok === 1 && hat.own.includes('hat'), 'qalpoq — egalikda');
ok((await call('ap.buy', { tg: 777, id: 'hat' })).err === 'owned', 'kosmetika ikki marta sotilmaydi');
ok((await call('ap.buy', { tg: 777, id: 'h5' })).err === 'item', 'A+ do‘konida yo‘q narsa — item');
const f1 = await call('ap.fz', { tg: 777, key: 'fz_777_2026-11-15' });
ok(f1.ok === 1 && f1.fz === 0, 'muzlatgich ishlatildi');
ok((await call('ap.fz', { tg: 777, key: 'fz_777_2026-11-16' })).err === 'max', 'muzlatgich qolmagan');

// 16.11 audit: har yechish kaliti alohida eslab qolinadi (oxirgisi emas)
const w1 = await call('ap.w', { tg: 777 });
await call('ap.spend', { tg: 777, n: 3, key: 'sp_aa_1' });
await call('ap.spend', { tg: 777, n: 3, key: 'sp_bb_1' });
const sp3 = await call('ap.spend', { tg: 777, n: 3, key: 'sp_aa_1' });
ok(sp3.dup === 1 && sp3.coin === w1.coin - 6, 'eski kalit (oxirgisi bo‘lmasa ham) — qayta yechilmaydi');
const [pa, pb] = await Promise.all([
  call('ap.spend', { tg: 777, n: 4, key: 'sp_par_1' }),
  call('ap.spend', { tg: 777, n: 4, key: 'sp_par_1' }),
]);
ok(
  [pa, pb].filter(x => x.dup).length === 1 && (await call('ap.w', { tg: 777 })).coin === w1.coin - 10,
  'parallel bir kalit — bir marta yechildi',
);
fill();
const b1 = await call('ap.buy', { tg: 777, id: 'fz', key: 'buy_k_1' }),
  b2 = await call('ap.buy', { tg: 777, id: 'fz', key: 'buy_k_1' });
ok(
  b1.ok === 1 && b2.dup === 1 && b2.fz === b1.fz,
  'xarid kaliti — qayta urinishda ikki marta sotilmaydi: ' + JSON.stringify([b1, b2]),
);
ok(D.prepare("SELECT v FROM kv WHERE k = 'apk_s_sp_aa_1'").get()?.v.includes('"t"'), 'kalit belgisi muddatli ({t, x})');
// HMAC sarlavha (yangi format) va eski `sec` — ikkalasi ham
const raw = JSON.stringify({ a: 'ap.w', tg: 777 }),
  ts = String(Date.now());
const sig = await hmacHex(SEC, ts + '.' + raw);
ok((await PUBLIC_AP['ap.w'](S(), { tg: 777, _apsig: { ts, sig, raw } })).ok === 1, 'HMAC imzo — ok');
ok(
  (await PUBLIC_AP['ap.w'](S(), { tg: 777, _apsig: { ts, sig, raw: raw + ' ' } })).err === 'auth',
  'tana o‘zgarsa — auth',
);
ok(
  (
    await PUBLIC_AP['ap.w'](S(), {
      tg: 777,
      _apsig: { ts: String(Date.now() - 10 * 60e3), sig: await hmacHex(SEC, Date.now() - 10 * 60e3 + '.' + raw), raw },
    })
  ).err === 'auth',
  'eskirgan imzo (10 daqiqa) — auth',
);
// ap.cap (xabarcap.mjs capTakeTg): istisno turlari doim true; oddiy — kuniga 3 (tunda false)
ok((await call('ap.cap', { tg: 777, kind: 'pay' })).allow === true, 'ap.cap: to‘lov xabari — istisno');
ok((await PUBLIC_AP['ap.cap'](S(), { tg: 777, kind: 'norm' })).err === 'auth', 'ap.cap: sirsiz — auth');
const caps = [];
for (let i = 0; i < 4; i++) caps.push((await call('ap.cap', { tg: 778, kind: 'norm' })).allow);
const h = new Date(Date.now() + 5 * 3600e3).getUTCHours(),
  quiet = h < 8 || h >= 22;
ok(
  quiet ? caps.every(x => x === false) : caps.join() === 'true,true,true,false',
  'ap.cap: kuniga 3 ta (tunda — 0): ' + caps,
);

// 10.12 Femida: o'z kaliti, faqat sarlavha imzosi; A+ kaliti Femida amallarini ocholmaydi
const FSEC = 'femida-sinov-kaliti-0123456789abcdef01';
const SF = () => new Store(db, { APLUS_SSO_SECRET: SEC, FEMIDA_SSO_SECRET: FSEC });
const fcall = async (a, b, k = FSEC) => {
  const raw = JSON.stringify({ a, ...b }),
    ts = String(Date.now());
  return PUBLIC_AP[a](SF(), { ...b, _apsig: { ts, sig: await hmacHex(k, ts + '.' + raw), raw } });
};
ok((await fcall('ap.credit', { tg: 777, n: 5, key: 'fm-c1' }, SEC)).err === 'auth', 'ap.credit: A+ kaliti — auth');
ok(
  (await PUBLIC_AP['ap.credit'](SF(), { sec: FSEC, tg: 777, n: 5, key: 'fm-c1' })).err === 'auth',
  'ap.credit: tanadagi sec — auth',
);
const f0 = (await fcall('ap.w', { tg: 777 })).coin,
  c1 = await fcall('ap.credit', { tg: 777, n: 248, key: 'fm-c1' });
ok(c1.ok && c1.coin === f0 + 248, 'ap.credit: +248 (tavansiz) ' + f0 + '→' + c1.coin);
const c2 = await fcall('ap.credit', { tg: 777, n: 248, key: 'fm-c1' });
ok(c2.dup === 1 && c2.coin === c1.coin, 'ap.credit: takror kalit — ikki marta qo‘shilmaydi');
ok(
  (await fcall('ap.credit', { tg: 777, n: AP.creditMax + 1, key: 'fm-c2' })).err === 'arg',
  'ap.credit: chegaradan katta — arg',
);
const pk = await fcall('ap.packs', {});
ok(pk.ok && pk.packs.length >= 3 && pk.packs.every(x => x.p > 0 && x.p <= x.old), 'ap.packs: narxlar');
ok((await fcall('ap.order', { tg: 777, k: 'yoq' })).err === 'arg', 'ap.order: noma’lum paket — arg');
ok((await fcall('ap.w', { tg: 777 })).prem === 0, 'ap.w: Femida uchun prem 0');
D.prepare('INSERT INTO sub (pk, until, src) VALUES (?, ?, ?)').run('u:777:jh', Date.now() + 864e5, 'payme');
ok((await fcall('ap.w', { tg: 777 })).prem === 1, 'ap.w: obuna bor — prem 1');
ok(!('prem' in (await call('ap.w', { tg: 777 }))), 'ap.w: A+ javobida prem yo‘q');
ok(
  (await fcall('ap.spend', { tg: 777, n: 5000, key: 'fm-s1' })).err === 'coins',
  'ap.spend: Femida 5000 — chegaradan o‘tadi (balans yetmaydi)',
);
ok(
  (await call('ap.spend', { tg: 777, n: 5000, key: 'ap-s1' })).err === 'arg',
  'ap.spend: A+ uchun 2000 chegara qoladi',
);

if (bad.length) {
  console.error('XATO:', bad);
  process.exit(1);
}
console.log(`apbridge.unit: ${pass} ✓`);
