// 11.12.2026 (X3/X4, Sultan qarorlari): eski sayt va eski mini app ekranlari yangi buildga KO'CHIRILMAYDI.
// Faqat quyidagilar qoladi:
//  1) Xodimlar uchun SOYA seminar asboblari (qaror 11.12 20:36: «Telefon yangi, doska+shtab adminga»): /doska, /shtab, /panel —
//     saytdan va mini appdan havola yo'q, admin.doyse.uz dan ochiladi. Ularning JS/CSS bog'liqliklari ham.
//  2) Ochiq dars (/od/) — kontent sahifasi, yangi dizaynga keyingi bosqichda o'tadi (hisobotda ko'rsatilgan).
//  3) Ma'lumot fayllari (ekran emas): /slides (ma'ruza slaydlari, Notes ko'rsatadi), /akademiya (kurs rasmlari), /lib, /fonts.
//  4) /fan/<fan>/<t>.json — mavzu matnlari (yangi mavzu sahifasi o'qiydi).
//  5) _headers (xavfsizlik sarlavhalari) va _redirects (eski manzillar → yangi sahifalar, 301).
// node scripts/eski.mjs [chiqish=dist]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SAYT = resolve(import.meta.dirname, '..');
const WEB = resolve(SAYT, '../web');
const ESKI = join(WEB, 'site');
const OUT = resolve(SAYT, process.argv[2] || 'dist');
mkdirSync(OUT, { recursive: true });

const XODIM = [
  'doska.html', 'doska.css', 'doska.js', 'doska.webmanifest', 'doysecha.js', 'glass.css', 'glass.js',
  'shtab.html', 'arena-shtab.css', 'x.css', 'x.js', 'activity.js', 'doyse.js', 'leads.js', 'learn_teacher.js', 'score.js',
  'shtab-app.js', 'shtab-gate.js', 'shtab-yol.js', 'shtab21.js', 'shtab_dhn.js', 'shtab_dk.js', 'teacher.js',
  'panel.html', 'panel33.css', 'panel33.js',
  'act.js', 'data.js', 'i18n-load.js', 'i18n.js', 'lang.js',
];
const PAPKA = ['od', 'slides', 'akademiya', 'lib', 'fonts'];
const MAXFIY = /\.(md|sql|map|pem|key|env)$|^\.|\.dev\.vars$/;
let n = 0;
for (const f of [...XODIM, ...PAPKA]) {
  const src = join(ESKI, f);
  if (!existsSync(src)) {
    console.warn('eski: topilmadi —', f);
    continue;
  }
  cpSync(src, join(OUT, f), { recursive: true, filter: s => !MAXFIY.test(s.split('/').pop()) });
  n++;
}
// xodim sahifalari qidiruvga tushmasin
for (const f of ['doska.html', 'shtab.html', 'panel.html']) {
  const p = join(OUT, f);
  if (existsSync(p)) writeFileSync(p, readFileSync(p, 'utf8').replace(/<head>/i, '<head>\n<meta name="robots" content="noindex">'));
}

// Xavfsizlik sarlavhalari — eski saytdagi siyosat o'zgarmaydi
if (existsSync(join(ESKI, '_headers'))) {
  // Yangi sayt (/ va /index.html ham) Telegram ichida telegram-web-app.js ni yuklaydi (core/tg.js) — CSP da telegram.org bo'lmasa mini appda Telegram kirishi ishlamaydi.
  let hd = readFileSync(join(ESKI, '_headers'), 'utf8').replace(/script-src 'self'(?! https:\/\/telegram\.org)/g, "script-src 'self' https://telegram.org");
  // 21.12 (Sultan: «nega oddiy» — deploydan keyin ham eski o'yin): eski saytning «/oyin/* — 30 kun kesh» qoidasi
  // yangi saytning o'yin sahifalariga (/oyin/maze?...) ham tushib, brauzer eski HTML va eski JS'ni 30 kun ushlab turardi.
  // Endi 30 kunlik kesh faqat eski /oyin/ rasmlariga — har fayl alohida qoida, sahifalar har safar yangilanadi.
  const oyinFayllar = existsSync(join(ESKI, 'oyin')) ? readdirSync(join(ESKI, 'oyin'), { withFileTypes: true }) : [];
  const oyinQoida = oyinFayllar.map(f => (f.isDirectory() ? `/oyin/${f.name}/*` : `/oyin/${f.name}`) + '\n  Cache-Control: public, max-age=2592000').join('\n');
  const eskiQoida = '/oyin/*\n  Cache-Control: public, max-age=2592000';
  if (!hd.includes(eskiQoida)) throw new Error("_headers: /oyin/* qoidasi topilmadi — eski.mjs ni yangilang");
  hd = hd.replace(eskiQoida, oyinQoida);
  // 18.12 (bot sekin ochilishi): Vite /assets/ fayllari nomida hash bor — 1 yil immutable (ikkinchi ochilishdan kod tarmoqdan olinmaydi)
  const assets = '\n/assets/*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n';
  writeFileSync(join(OUT, '_headers'), hd + assets);
}

// Eski manzillar → yangi sahifalar (K11: 301). So'rov qatori (?room=, ?d=) Cloudflare tomonidan saqlanadi; SPA uni o'qiydi.
const R = [
  '/admin https://admin.doyse.uz/ 302',
  '/blits /panel 302',
  '/400 /api/pay/400 302', // 16.12: 400 000 so'mlik Payme havolasi va QR (apps/api/src/tolov400.mjs)
  '/ilova.html / 301',
  '/talaba.html /talaba 301',
  '/r.html /kod 301',
  '/maxfiylik.html /maxfiylik 301',
  '/shartlar.html /shartlar 301',
  '/diploma.html /diplom 301',
  '/ustozlar /ustoz 301',
  '/ustozlar.html /ustoz 301',
  '/talabalar /fanlar 301',
  '/talabalar.html /fanlar 301',
  '/fanlar.html /fanlar 301',
  '/savollar /yordam 301',
  '/savollar.html /yordam 301',
  '/sayt.html / 301',
];

// Mavzu matnlari: /fan/<fan>/<t>.json; eski SEO sahifalari /fan/<fan>.html va /fan/<fan>/<t>.html → yangi fan sahifasi
try {
  const { FAN_DEF } = await import(join(WEB, '../api/src/fan.mjs'));
  const { topics } = await import(join(WEB, '../api/src/sayt.mjs'));
  let m = 0;
  for (const fan of Object.keys(FAN_DEF)) {
    const T = topics(fan);
    const bor = new Set(T.map(t => t.t));
    R.push(`/fan/${fan}.html /fanlar/${fan} 301`, `/fan/${fan} /fanlar/${fan} 301`);
    const d = join(ESKI, 'fan', fan);
    if (existsSync(d))
      for (const f of readdirSync(d).filter(x => x.endsWith('.html'))) {
        const t = f.slice(0, -5);
        R.push(`/fan/${fan}/${f} /fanlar/${fan}${bor.has(t) ? '/mavzu/' + t : ''} 301`, `/fan/${fan}/${t} /fanlar/${fan}${bor.has(t) ? '/mavzu/' + t : ''} 301`);
      }
    if (!T.length) continue;
    mkdirSync(join(OUT, 'fan', fan), { recursive: true });
    for (const t of T) {
      const k = (t.k || []).filter(x => x.f && x.b).map(x => ({ f: String(x.f), b: String(x.b) }));
      writeFileSync(join(OUT, 'fan', fan, t.t + '.json'), JSON.stringify({ nom: t.name, tushunchalar: k, savollar: (t.mc || []).length + (t.tn || []).length }));
      m++;
    }
  }
  console.log(`eski: ${n} ta xodim/ma'lumot elementi, ${m} ta mavzu matni`);
} catch (e) {
  console.warn('eski: mavzu matnlari yozilmadi —', e.message);
}
writeFileSync(join(OUT, '_redirects'), '# yig\'ish: scripts/eski.mjs\n' + R.join('\n') + '\n');
