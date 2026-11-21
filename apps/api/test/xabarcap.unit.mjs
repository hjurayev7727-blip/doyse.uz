// Bot xabarlari me'yori (src/xabarcap.mjs): kuniga jami 3, istisnolar, tungi jimlik. node test/xabarcap.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { capTakeTg, silentAt } from '../src/xabarcap.mjs';

const D = new DatabaseSync(':memory:');
D.exec(
  'CREATE TABLE cap (tg INTEGER NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (tg, day))',
);
const st = q => {
  const s = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async first() {
      return s.get(...a) ?? null;
    },
  };
  return o;
};
const S = { db: { prepare: st } };
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

const day = Date.parse('2026-11-16T05:00:00Z'),
  night = Date.parse('2026-11-16T18:30:00Z'),
  early = Date.parse('2026-11-17T02:59:00Z'),
  next = Date.parse('2026-11-17T03:00:00Z'); // 10:00, 23:30, 07:59, 08:00 (Toshkent)
const r = [];
for (let i = 0; i < 4; i++) r.push(await capTakeTg(S, 777, 'norm', day));
ok(r.join() === 'true,true,true,false', "3 ta o'tadi, 4-chisi yo'q: " + r);
ok(
  (await capTakeTg(S, 777, 'seminar', day)) &&
    (await capTakeTg(S, 777, 'pay', day)) &&
    (await capTakeTg(S, 777, 'group', day)),
  "istisnolar chegaradan keyin ham o'tadi",
);
ok(!(await capTakeTg(S, 778, 'norm', night)) && !(await capTakeTg(S, 778, 'core', early)), "22:00–08:00 — yo'q");
ok((await capTakeTg(S, 778, 'seminar', night)) && (await capTakeTg(S, 778, 'pay', night)), "tunda istisno o'tadi");
ok(await capTakeTg(S, 777, 'norm', next), 'ertasi kun 08:00 — yangi hisob');
ok(
  (await capTakeTg(S, 779, 'promo', day)) && !(await capTakeTg(S, 779, 'promo', day)),
  'promo — faqat kunning birinchi xabari',
);
ok(
  (await capTakeTg(S, 780, 'norm', day)) &&
    !(await capTakeTg(S, 780, 'promo', day)) &&
    (await capTakeTg(S, 780, 'imp', day)),
  "xabar olganga promo yo'q, oddiy xabar o'tadi",
);
ok(
  (await capTakeTg(S, '781', 'norm', day)) &&
    !(await capTakeTg(S, 0, 'norm', day)) &&
    !(await capTakeTg(S, 'x', 'norm', day)),
  "tg satr — son; noto'g'ri tg — yo'q",
);
ok(
  silentAt(night).disable_notification === true && !('disable_notification' in silentAt(day)),
  'silentAt: tunda ovozsiz',
);

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `xabarcap.unit: ${pass} o'tdi, 0 yiqildi`);
process.exit(bad.length ? 1 : 0);
