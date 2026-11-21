// 14.11 kirish qoidasi (docs/KIRISH-QOIDASI.md): qoida.js dagi sof qaror + manbada to'siq yozuvlari qaytmasin. Ishga tushirish: node test/qoida.unit.mjs
import { readFileSync, readdirSync } from 'node:fs';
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

const q = src('qoida.js'),
  m = /function qoida\(u, t\) \{[\s\S]*?\n\}/.exec(q);
ok(m, 'qoida.js: function qoida topildi');
const qoida = new Function(`${m?.[0]}; return qoida;`)();
const G = { guest: 1 },
  B = {},
  P = { premium: 1 },
  V = { premium: 1, vip: 1 },
  Vo = { vip: 1 };
for (const t of ['', 'premium', 'vip']) ok(qoida(G, t) === 'kirish', `mehmon + «${t}» → kirish oynasi`);
ok(qoida(B, '') === 'ok', 'bepul + oddiy harakat → bajariladi');
ok(qoida(B, 'premium') === 'tarif', 'bepul + Premium → tarif oynasi');
ok(qoida(B, 'vip') === 'tarif', 'bepul + VIP → tarif oynasi');
ok(qoida(P, 'premium') === 'ok', 'Premium + Premium → bajariladi');
ok(qoida(P, 'vip') === 'tarif', 'Premium + VIP → tarif oynasi');
ok(qoida(V, 'premium') === 'ok' && qoida(V, 'vip') === 'ok', 'VIP → hammasi bajariladi');
ok(qoida(Vo, 'premium') === 'ok', 'VIP (prem bayrog‘isiz) ham Premiumni ochadi');

// yordamchi bitta: harakat → login / tarifM; tarif oynasi mavjud to'lov tugmalariga ulanadi
ok(
  /function harakat\(t, fn\)/.test(q) && /login\(true\)/.test(q) && /tarifM\(t\)/.test(q),
  'harakat(): mehmon → login(true), tarif → tarifM',
);
ok(
  /data-v7buy/.test(q) && /data-pmpr/.test(q) && /Sotib olish/.test(q),
  'tarifM: bitta «Sotib olish» — mavjud Premium/VIP to‘lov oqimi',
);
ok(/H \/ 'qoida\.js'/.test(src('build_site.py')), 'build_site.py: qoida.js yig‘ilmada');

// mehmonga to'siq yozuvlari va bo'sh sahifalar qaytmasin
const JS = readdirSync(H).filter(f => f.endsWith('.js'));
for (const [re, name] of [
  [/kirgandan keyin ishlaydi/, '«Bu bo‘lim kirgandan keyin ishlaydi»'],
  [/Kurslar tayyorlanmoqda\./, '«Kurslar tayyorlanmoqda.» bo‘sh sahifa'],
  [/<p>Avval kiring\.<\/p>/, '«Avval kiring.» bo‘sh sahifa'],
]) {
  const bad = JS.filter(f => re.test(src(f)));
  ok(!bad.length, `${name} yo‘q (${bad.join(', ')})`);
}
ok(
  /guest\s*\?\s*mn3NoCert\(\)\s*:\s*mn3W/.test(src('mn3.js')),
  'Sertifikat: mehmon — «Hali sertifikat yo‘q» holati, qulf emas',
);
ok(/data-bell12=/.test(src('v19.js')), 'Daraja testi: tayyor bo‘lmagan fan — «Tez kunda» + xabar');

console.log(`${fail ? '❌' : '✅'} qoida: ${pass} o‘tdi, ${fail} yiqildi`);
process.exit(fail ? 1 : 0);
