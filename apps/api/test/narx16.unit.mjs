// 16.11 «Bugungi narx»: st10.js dagi taymer hisobi (Toshkent UTC+5, 23:59:59 gacha) va narx kartalari. Ishga tushirish: node test/narx16.unit.mjs
import { readFileSync } from 'node:fs';
const H = new URL('../../web/dizayn/platforma-v6/', import.meta.url);
const src = f => readFileSync(new URL(f, H), 'utf8');
let pass = 0,
  fail = 0;
const ok = (c, name) => {
  if (c) pass++;
  else {
    fail++;
    console.log('✗', name);
  }
};

const s = src('st10.js'),
  fn = n => new RegExp(`function ${n}\\(\\w+\\) \\{[\\s\\S]*?\\n\\}`).exec(s)?.[0];
ok(fn('vaqt16') && fn('hms16') && fn('lbl16'), 'st10.js: vaqt16, hms16, lbl16 topildi');
const { vaqt16, hms16, lbl16 } = new Function(
  `${fn('vaqt16')};${fn('hms16')};${fn('lbl16')}; return {vaqt16,hms16,lbl16};`,
)();
const T = (h, m = 0, sec = 0, ms = 0) => Date.UTC(2026, 10, 16, h - 5, m, sec, ms); // Toshkent vaqti → UTC ms

ok(vaqt16(T(0)) === 86399 && hms16(vaqt16(T(0))) === '23:59:59', 'Toshkent 00:00:00 → 23:59:59');
ok(hms16(vaqt16(T(23, 59, 59))) === '00:00:00', '23:59:59 → 00:00:00');
ok(hms16(vaqt16(T(23, 59, 59, 999))) === '00:00:00', '23:59:59.999 → 00:00:00');
ok(hms16(vaqt16(T(24))) === '23:59:59', 'yarim tunda qayta boshlanadi (keyingi kun 00:00 → 23:59:59)');
ok(hms16(vaqt16(T(12, 0, 0, 500))) === '11:59:59', '12:00:00.500 → 11:59:59');
ok(hms16(vaqt16(T(5))) === '18:59:59', 'UTC yarim tuni (Toshkent 05:00) — qayta boshlanmaydi');
ok(hms16(vaqt16(Date.UTC(2026, 10, 15, 19, 0, 0))) === '23:59:59', 'UTC 19:00 = Toshkent 00:00');
ok(hms16(vaqt16(T(18, 47, 3))) === '05:12:56', '18:47:03 → 05:12:56');
let mono = true;
for (let t = T(0); t < T(24); t += 997) {
  const a = vaqt16(t),
    b = vaqt16(t + 1000);
  if (!(b === a - 1 || (a === 0 && b === 86399) || b === a - 2)) {
    mono = false;
    break;
  }
}
ok(mono, 'har soniyada 1 ga kamayadi, 0 dan keyin 86399');
ok(lbl16(vaqt16(T(18, 47, 3))) === 'Bugungi narx tugashiga 5 soat 12 daqiqa qoldi', 'aria-label daqiqa aniqligida');
ok(lbl16(30) === 'Bugungi narx tugashiga 0 daqiqa qoldi', 'oxirgi daqiqa');

// kartalar va taymer — shartnoma
ok(/role="timer"/.test(s) && !/aria-live/.test(s), 'taymer: role="timer", aria-live yo‘q');
ok(
  /const _rt16 = route;\s*route = /.test(s) && /clearInterval\(tm16\)/.test(s),
  'route ilgagi: sahifadan chiqilganda interval to‘xtaydi',
);
ok(
  /data-login/.test(s) && /data-pmpr/.test(s) && /data-v7buy/.test(s),
  'tugmalar: Bepul data-login, Premium data-pmpr, VIP data-v7buy',
);
ok(/r: 'vip'[^}]*hot: 1/.test(s) && !/r: '(bepul|premium)'[^}]*hot: 1/.test(s), '«Tavsiya etamiz» faqat VIP da');
ok(
  /Odatiy narx — kurs va material qiymati asosida belgilangan\. Bugungi narx Toshkent vaqti bilan 23:59 gacha amal qiladi\./.test(
    s,
  ),
  'huquqiy izoh satri',
);
const s3 = src('st3.js'),
  off = /const OFF3 = (.*);/.exec(s3)?.[1],
  OFF3 = off && new Function(`return ${off}`)();
ok(OFF3 && OFF3(19990, 100000) === 80 && OFF3(49990, 300000) === 83, 'chegirma foizi: Premium 80%, VIP 83%');
ok(
  OFF3 && OFF3(19990, 0) === 0 && OFF3(19990, undefined) === 0 && OFF3(0, 100000) === 0,
  'odatiy narx yo‘q/0 — foiz va muhr yo‘q',
);
ok(/STATS\.p\?\.mw/.test(s3) && /STATS\.p\?\.vw/.test(s3), 'odatiy narx serverdan (p.mw, p.vw)');
ok(/H \/ 'narx16\.css'/.test(src('build_site.py')), 'build_site.py: narx16.css yig‘ilmada');

console.log(`${fail ? '❌' : '✅'} narx16: ${pass} o‘tdi, ${fail} yiqildi`);
process.exit(fail ? 1 : 0);
