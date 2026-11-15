// A+ → DOYSE hamyon ko'prigi (src/apbridge.mjs): sir, profilsiz akkaunt, bir martalik berish, atomar yechish, do'kon.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/apbridge.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { PUBLIC_AP, AP } from '../src/apbridge.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql']) try { D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8')); } catch {}
function stmt(q) {
  const st = D.prepare(q); let a = [];
  const o = {
    bind(...x) { a = x; return o; },
    async run() { return { meta: { changes: Number(st.run(...a).changes) } }; },
    async first() { return st.get(...a) ?? null; },
    async all() { return { results: st.all(...a), meta: {} }; }
  };
  return o;
}
const db = { prepare: stmt, batch: async list => { const r = []; for (const s of list) r.push(await s.all()); return r; } };
const SEC = 'lokal-sinov-kaliti-0123456789abcdef0123';
const S = () => new Store(db, { APLUS_SSO_SECRET: SEC });
const call = (a, b) => PUBLIC_AP[a](S(), { sec: SEC, ...b });
D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run('u:777:jh', 777, 'jh', null, 'Sulton J.', Date.now());

let pass = 0; const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

ok((await PUBLIC_AP['ap.w'](S(), { sec: 'x'.repeat(SEC.length), tg: 777 })).err === 'auth', 'noto‘g‘ri sir — auth');
ok((await PUBLIC_AP['ap.w'](S(), { tg: 777 })).err === 'auth', 'sirsiz — auth');
ok((await call('ap.w', { tg: 999 })).err === 'nopk', 'DOYSE profili yo‘q — nopk');
const w0 = await call('ap.w', { tg: 777 });
ok(w0.ok === 1 && typeof w0.coin === 'number' && Array.isArray(w0.shop) && w0.shop.some(x => x.id === 'fz'), 'balans va do‘kon');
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
for (let i = 0; i < 20; i++) await call('ap.give', { tg: 777, n: 40, key: 'tld_' + i });
const fz = await call('ap.buy', { tg: 777, id: 'fz' });
ok(fz.ok === 1 && fz.fz === 1, 'muzlatgich sotib olindi');
const hat = await call('ap.buy', { tg: 777, id: 'hat' });
ok(hat.ok === 1 && hat.own.includes('hat'), 'qalpoq — egalikda');
ok((await call('ap.buy', { tg: 777, id: 'hat' })).err === 'owned', 'kosmetika ikki marta sotilmaydi');
ok((await call('ap.buy', { tg: 777, id: 'h5' })).err === 'item', 'A+ do‘konida yo‘q narsa — item');
const f1 = await call('ap.fz', { tg: 777, key: 'fz_777_2026-11-15' });
ok(f1.ok === 1 && f1.fz === 0, 'muzlatgich ishlatildi');
ok((await call('ap.fz', { tg: 777, key: 'fz_777_2026-11-16' })).err === 'max', 'muzlatgich qolmagan');

if (bad.length) { console.error('XATO:', bad); process.exit(1); }
console.log(`apbridge.unit: ${pass} ✓`);
