// Talaba dosye stoli — sof mantiq (serversiz): node --import ./test/_cfstub.mjs test/dosye.unit.mjs
import { myRow, stageView } from '../src/dosye.mjs';
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(`${m} :: ${JSON.stringify(x)?.slice(0, 200)}`));

const run = {
  acc: 64,
  rows: [
    { tg: 9, n: 'Zarina Aliyeva', b: 100 },
    { tg: 7, n: 'Ali Valiyev', b: 60 },
    { tg: 0, n: 'Mehmon', b: 40 },
    { tg: 5, n: 'Bek', b: 20 },
  ],
};
let r = myRow(run, 7);
ok(r.b === 60 && r.place === 2 && r.n === 4 && r.acc === 64, "o'z bali, o'rni, sinf aniqligi", r);
ok(
  r.top.length === 3 && r.top[0].n === 'Zarina' && r.top[0].b === 100 && !('tg' in r.top[0]),
  'shohsupa: faqat ism va ball, akkaunt raqamisiz',
  r.top,
);
r = myRow(run, 42);
ok(r.b === null && r.place === null && r.n === 4, "qatnashmagan talaba: o'rni yo'q", r);
ok(myRow(null, 1).n === 0 && myRow({}, 1).top.length === 0, "bo'sh natija yiqilmaydi");

const les = {
  sg: [
    { t: 'zanjir', k: 'bal', name: 'Sharlar', n: 8 },
    { t: 'kazus', name: 'Tungi hujum', n: 12, txt: 'Matn' },
    { t: 'metod', name: 'Debat', n: 15, ref: 'debat' },
  ],
};
const z = stageView(les, 0),
  k = stageView(les, 1),
  m = stageView(les, 2);
ok(z.t === 'zanjir' && z.k === 'bal' && z.n === 8 && !('txt' in z), "o'yin bosqichi", z);
ok(k.txt === 'Matn' && k.t === 'kazus', "kazus matni talabaga ko'rinadi", k);
ok(m.ref === 'debat', 'metodika havolasi', m);
ok(stageView(les, 9) === null && stageView(null, 0) === null, "yo'q bosqich");

console.log(`dosye.unit: ${pass} ✓, ${fails.length} ✗`);
for (const f of fails) console.log('  ✗', f);
if (fails.length) process.exit(1);
