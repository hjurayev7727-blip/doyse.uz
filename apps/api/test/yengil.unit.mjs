// Yengilliklar va video savollari — sof mantiq (serversiz): node --import ./test/_cfstub.mjs test/yengil.unit.mjs
import fs from 'node:fs';
import { cleanOpt, ttsText, ttsHash, vidMerge, K_EXTRA } from '../src/yengil.mjs';
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(`${m} :: ${JSON.stringify(x)?.slice(0, 200)}`));

ok(
  JSON.stringify(cleanOpt({ tts: 'x', kir: 0, big: 1, xss: '<b>' })) === '{"tts":1,"kir":0,"big":1}',
  'sozlama: faqat 3 kalit, 0|1',
  cleanOpt({ tts: 'x' }),
);
ok(JSON.stringify(cleanOpt(null)) === '{"tts":0,"kir":0,"big":0}', "bo'sh sozlama");
ok(ttsText(' Savol \n matni ') === 'Savol matni' && ttsText(null) === '', "ovoz matni: bo'shliq tozalanadi");
const h1 = await ttsHash('Savol'),
  h2 = await ttsHash(' Savol ');
ok(
  /^[0-9a-f]{16}$/.test(h1) && h1 === h2 && h1 !== (await ttsHash('Savol?')),
  "ovoz kaliti: 16 hex, chetdagi bo'shliqqa sezgir emas",
  [h1, h2],
);
ok(K_EXTRA === 1.5, "qo'shimcha vaqt 1,5×");

let r = vidMerge(null, null, 0, 12.4, 'Ali');
ok(r.t === 12 && Object.keys(r.a).length === 0 && r.n === 'Ali', "ko'rish holati: javobsiz", r);
r = vidMerge(r, 0, 1, 8, 'Ali');
ok(r.t === 12 && r.a[0] === 1, 't kamaymaydi, javob yoziladi', r);
r = vidMerge(r, 0, 0, 40);
ok(r.a[0] === 1 && r.t === 40 && r.n === 'Ali', 'javob birinchi bosishda qotadi', r);
r = vidMerge(r, 99, 1, -5);
ok(r.a[99] === undefined && r.t === 40, 'chegaradan tashqari savol va manfiy vaqt', r);

// mijozdagi lotin → kirill bloki (yengil.js /*tr{*/ … /*}tr*/)
const src = fs.readFileSync(new URL('../../web/dizayn/platforma-v6/yengil.js', import.meta.url), 'utf8'),
  blk = src.slice(src.indexOf('/*tr{*/'), src.indexOf('/*}tr*/'));
const tr = new Function(`${blk}; return toCyrSafe;`)();
const T = [
  ['O‘zbekiston Konstitutsiyasi', 'Ўзбекистон Конституцияси'],
  ['G‘alaba shaharda', 'Ғалаба шаҳарда'],
  ['Ma’no va san’at', 'Маъно ва санъат'],
  ['Yer, ekin va poyezd', 'Ер, экин ва поезд'],
  ['Choy yoki yulduz', 'Чой ёки юлдуз'],
  ['Sayt: https://doyse.uz va @huquq_jurayev', 'Сайт: https://doyse.uz ва @huquq_jurayev'],
  ['JK 17-modda', 'ЖК 17-модда'],
  ['Google va Telegram orqali kirish', 'Google ва Telegram орқали кириш'],
  ['Premium tarif', 'Premium тариф'],
];
for (const [a, b] of T) ok(tr(a) === b, `kirill: ${a}`, tr(a));

console.log(
  fails.length ? `❌ ${fails.length} ta yiqildi\n` + fails.join('\n') : `✅ yengil.unit: ${pass} ta tekshiruv o'tdi`,
);
if (fails.length) process.exit(1);
