// ulush(), pulPay(), vipOch() — node:sqlite bilan haqiqiy SQL: node test/ustpul.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { ulush, pulOf, pulList, pulPay, vipOch } from '../src/ulush.mjs';
const D = new DatabaseSync(':memory:'),
  M = new Map();
const tick = () => new Promise(r => setTimeout(r, 0)); // D1/kv kabi: har chaqiruv orasida boshqa so'rov kirib kela oladi
function prepare(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      await tick();
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      await tick();
      return st.get(...a) ?? null;
    },
    async all() {
      await tick();
      return { results: st.all(...a) };
    },
  };
  return o;
}
const S = {
  db: { prepare },
  async get(k) {
    await tick();
    return structuredClone(M.get(k) ?? null);
  },
  async set(k, v) {
    await tick();
    M.set(k, structuredClone(v));
  },
};
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
M.set('ref_9106', 9101);
M.set('ref_9108', 9101);
await ulush(S, { id: 'D1', amount: 19000, method: 'manual' }, 9106);
ok((await pulOf(S, 9101)).bal === 3800, '19 000 dan 20% = 3 800');
await ulush(S, { id: 'D1', amount: 19000, method: 'manual' }, 9106);
ok((await pulOf(S, 9101)).bal === 3800, 'bitta buyurtma — bir marta');
await ulush(S, { id: 'D2', amount: 19000, method: 'admin' }, 9106);
await ulush(S, { id: 'D3', amount: 100, method: 'stars' }, 9106);
ok((await pulOf(S, 9101)).bal === 3800, "admin sovg'asi va Stars — ulushsiz");
await ulush(S, { id: 'D4', amount: 19000, method: 'payme' }, 9107);
ok((await pulOf(S, 9101)).bal === 3800, "ref yo'q talaba — ulushsiz");
// poyga: ikki talaba to'lovi bir vaqtda — ikkalasi ham yoziladi
await Promise.all([
  ulush(S, { id: 'D5', amount: 19000, method: 'payme' }, 9106),
  ulush(S, { id: 'D6', amount: 99000, method: 'click' }, 9108),
]);
let p = await pulOf(S, 9101);
ok(
  p.bal === 3800 + 19800 && p.n === 2,
  "faqat birinchi to'lovdan: 9106 ning ikkinchi to'lovi yozilmadi, 9108 ning birinchisi yozildi: " + JSON.stringify(p),
);
// poyga: to'lab berish bilan bir vaqtda yangi ulush — yo'qolmaydi, ikki marta ham to'lanmaydi
const [sum] = await Promise.all([pulPay(S, 9101), ulush(S, { id: 'D7', amount: 19000, method: 'payme' }, 9106)]);
p = await pulOf(S, 9101);
ok(
  sum + p.bal === 23600,
  "to'lash paytidagi takroriy to'lov ulush qo'shmaydi, jami saqlandi (" + sum + ' + ' + p.bal + ')',
);
const [s1, s2] = await Promise.all([pulPay(S, 9101), pulPay(S, 9101)]);
ok(s1 + s2 === p.bal && (await pulOf(S, 9101)).bal === 0, "ikki «to'landi» bir vaqtda — bir marta to'lanadi");
ok((await pulList(S)).length === 0 && (await pulPay(S, 9101)) === 0, "balanssiz to'lash — 0");
// VIP: ikki tasdiq bir vaqtda va ketma-ket takror — 30 kun bir marta
M.set('ust_9101', { ism: 'Ustoz', vip_until: 0 });
const t0 = Date.now();
await Promise.all([vipOch(S, 9101, 'V1', 30), vipOch(S, 9101, 'V1', 30)]);
await vipOch(S, 9101, 'V1', 30);
let v = M.get('ust_9101').vip_until - t0;
ok(v > 29.9 * 864e5 && v < 30.1 * 864e5, 'bitta VIP buyurtma — 30 kun (kun: ' + (v / 864e5).toFixed(2) + ')');
await vipOch(S, 9101, 'V2', 30);
v = M.get('ust_9101').vip_until - t0;
ok(v > 59.9 * 864e5 && v < 60.1 * 864e5, 'ikkinchi buyurtma — yana 30 kun');
{
  const t0 = Date.now(),
    v1 = await vipOch(S, 9999, 'V3', 30),
    v2 = await vipOch(S, 9999, 'V3', 30);
  ok(
    v1.vip_until >= t0 + 30 * 864e5 && v2.vip_until === v1.vip_until && M.get('vip_9999').until === v1.vip_until,
    "ustoz bo'lmagan akkaunt: VIP vip_<tg> ga, bitta buyurtma — bir marta",
  );
  ok(
    (await vipOch(S, 9999, 'V4', 30)).vip_until === v1.vip_until + 30 * 864e5,
    'ikkinchi buyurtma muddatni uzaytiradi',
  );
}
M.set('ust_9100', { holat: 'blok' });
M.set('ref_9110', 9100);
await ulush(S, { id: 'D9', amount: 19000, method: 'payme' }, 9110);
ok((await pulOf(S, 9100)).bal === 0, 'bloklangan ustozga ulush yozilmaydi');
console.log(`ustpul: ${pass} o'tdi, ${bad.length} yiqildi`);
for (const b of bad) console.log('  ✗', b);
process.exit(bad.length ? 1 : 0);
