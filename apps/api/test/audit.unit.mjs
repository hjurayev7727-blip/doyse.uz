// 16.11 audit (server-A) yordamchilari: safeEq, kvUpdate poygasi, xatolar guruhi, kv muddatlari, sayt sessiyasi xeshi, D1 hisoblagich (first).
// node --import ./test/_cfstub.mjs test/audit.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { safeEq, kvUpdate, sha } from '../src/util.mjs';
import { errTop, kvTtl, meterDb, takeSnapshot, pubStats, ADMIN_OPS } from '../src/ops.mjs';
import { Store } from '../src/store.mjs';
import { session, who } from '../src/sayt.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const tick = () => new Promise(r => setTimeout(r, 0)); // D1 kabi: har so'rov orasida boshqasi kirib keladi
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      await tick();
      return { meta: { changes: Number(st.run(...a).changes), rows_read: 1 } };
    },
    async first() {
      await tick();
      return st.get(...a) ?? null;
    },
    async all() {
      await tick();
      return { results: st.all(...a), meta: { rows_read: 7 } };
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
const S = () => new Store(db, {});
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x) : '')));

ok(
  safeEq('abc', 'abc') && !safeEq('abc', 'abd') && !safeEq('abc', 'ab') && !safeEq('', '') && !safeEq(null, null),
  'safeEq',
);

// kvUpdate: 10 ta parallel qo'shish — hammasi saqlanadi (oddiy get/set bilan ko'pi yo'qolardi)
await Promise.all(
  Array.from({ length: 10 }, (_, i) =>
    kvUpdate(S(), 'lg_T', { cum: {} }, L => {
      L.cum.A = (L.cum.A || 0) + 1;
      L['x' + i] = 1;
      return L;
    }),
  ),
);
const L = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'lg_T'").get().v);
ok(
  L.cum.A === 10 && Object.keys(L).length === 11,
  'kvUpdate: parallel 10 ta o‘zgarish — hech biri yo‘qolmadi (' + L.cum.A + ')',
);
ok((await kvUpdate(S(), 'lg_T', {}, () => undefined)).cum.A === 10, 'kvUpdate: undefined — yozilmaydi');

// xatolar guruhi
const top = errTop([
  { t: 3, w: 'pay', m: 'x 12' },
  { t: 2, w: 'pay', m: 'x 13' },
  { t: 1, w: 'tg', m: 'y' },
]);
ok(
  top[0].w === 'pay' && top[0].n === 2 && top[0].last === 3 && top[1].n === 1,
  'errTop: raqamsiz turi bo‘yicha, ko‘pi birinchi',
);

// kv muddatlari: eskisi o'chadi, yangisi va en_<tg> ro'yxati qoladi
const T = Date.now(),
  DAY = 864e5;
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, v);
put('en_am_2026-10-01', String(T - 40 * DAY));
put('en_am_2026-11-16', String(T));
put('en_123456', '[{"pk":"x"}]');
put('wb3_100_a', String(T - 40 * DAY));
put('rg_r1_5', String(T - 100 * DAY));
put('sk_aa', JSON.stringify({ exp: T - 1 }));
put('sk_bb', JSON.stringify({ exp: T + DAY }));
put('apk_old', '1');
put('apk_s_new', JSON.stringify({ t: T, x: 'q' }));
put('pg_D1', String(T - 40 * DAY));
put('aj_' + (T - 400 * DAY).toString(36).padStart(9, '0') + '_ab', '{}');
put('aj_' + T.toString(36).padStart(9, '0') + '_cd', '{}');
for (const [a, b, cond, x] of kvTtl(T)) D.prepare(`DELETE FROM kv WHERE k >= ? AND k < ? AND ${cond}`).run(a, b, x);
const left = D.prepare("SELECT k FROM kv WHERE k NOT LIKE 'lg_%' ORDER BY k")
  .all()
  .map(r => r.k);
ok(
  left.join() ===
    ['aj_' + T.toString(36).padStart(9, '0') + '_cd', 'apk_s_new', 'en_123456', 'en_am_2026-11-16', 'sk_bb'].join(),
  'kvTtl: ' + left.join(),
);

// sayt sessiyasi: bazada token emas, xeshi; eski ochiq kalit ham o'qiladi
const s = await session(S(), 77, 'Ali');
ok(
  !D.prepare('SELECT 1 FROM kv WHERE k = ?').get('ws_' + s.token) &&
    D.prepare('SELECT 1 FROM kv WHERE k = ?').get('ws_' + (await sha('ws:' + s.token))),
  'ws_: faqat xesh',
);
ok((await who(S(), s.token))?.tg === 77 && !(await who(S(), 'a'.repeat(32))), 'who: yangi sessiya');
put('ws_' + 'b'.repeat(32), JSON.stringify({ tg: 78, name: 'Eski', exp: T + DAY }));
ok((await who(S(), 'b'.repeat(32)))?.tg === 78, 'who: eski ochiq sessiya hamon ishlaydi');
// 28.11 (egasi, DOY-0030): muddati yaqinlashgan sessiya uzayadi; 09.12 (DOY-0043): 1 yilga; 17.12 (Sultan): «Chiqish»gacha — 10 yilga
const tmp = await session(S(), 79, 'Vali'),
  hk = 'ws_' + (await sha('ws:' + tmp.token));
D.prepare('UPDATE kv SET v = ? WHERE k = ?').run(
  JSON.stringify({ tg: 79, name: 'Vali', exp: Date.now() + 2 * DAY }),
  hk,
);
const ss = S();
await who(ss, tmp.token);
await new Promise(r => setTimeout(r, 50));
ok(
  JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get(hk).v).exp > Date.now() + 3649 * DAY &&
    JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get(hk).v).exp <= Date.now() + 3650 * DAY,
  'who: faol sessiya 10 yilga uzayadi',
);

// D1 hisoblagich: first() ham sanaladi
const cnt = 0;
const m = meterDb({
  prepare: q => ({
    bind() {
      return this;
    },
    async all() {
      return { results: [{ n: 5 }], meta: { rows_read: 1000 } };
    },
    async first() {
      return { n: 5 };
    },
  }),
});
const { countRows } = await import('../src/ops.mjs');
void countRows;
void cnt;
ok(
  (await m.prepare('SELECT COUNT(*) n FROM x').bind().first())?.n === 5 &&
    (await m.prepare('SELECT COUNT(*) n FROM x').first('n')) === 5,
  'meterDb.first: qator va ustun qiymati',
);

// snapshot: sub/pay/tg_user ham
D.exec(
  "INSERT INTO sub (pk, until, trial, src, ts) VALUES ('p1', 5, 0, 'payme', 1); INSERT INTO pay (id, pk, method, amount, days, status, ts) VALUES ('D1', 'p1', 'payme', 1, 30, 'paid', 1); INSERT INTO tg_user (tg, pk) VALUES (9, 'p1')",
);
await takeSnapshot(S(), '2026-11-16');
ok(
  ['snap_sub', 'snap_pay', 'snap_tgu'].every(
    t => D.prepare(`SELECT COUNT(*) n FROM ${t} WHERE day = '2026-11-16'`).get().n === 1,
  ),
  'snapshot: sub, pay, tg_user',
);

// sayt statistikasi: VIP narxi (reja jadvalidan) va imtihon sanasi (kv exam_date, admin exam.set)
const ps = await pubStats(S());
ok(
  ps.p.v === 49990 && ps.p.vw === 300000 && ps.p.m === 19990 && ps.p.mw === 100000 && ps.exam === '',
  'pubStats: Premium 19 990 / odatiy 100 000, VIP 49 990 / odatiy 300 000, sana yo‘q — bo‘sh',
  ps.p,
);
ok((await ADMIN_OPS['exam.set'](S(), { date: '2027-02-30x' })).err === 'date', 'exam.set: noto‘g‘ri sana rad');
ok(
  (await ADMIN_OPS['exam.set'](S(), { date: '2027-03-15' })).ok === 1 && (await pubStats(S())).exam === '2027-03-15',
  'exam.set → pubStats.exam',
);
ok(
  (await ADMIN_OPS['exam.set'](S(), { date: '' })).ok === 1 && (await pubStats(S())).exam === '',
  'exam.set bo‘sh — o‘chiriladi',
);
if (bad.length) {
  console.error('XATO:\n ✗ ' + bad.join('\n ✗ '));
  process.exit(1);
}
console.log(`audit.unit: ${pass} o'tdi, 0 yiqildi`);
