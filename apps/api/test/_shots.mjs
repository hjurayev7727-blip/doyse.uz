// Yakuniy namuna (14.10, QARORLAR-QUIZ-NURPAY 111–117): lokal ilova (8791) ekranlarini Chrome headless bilan suratga olib, bitta HTML galereya.
//   node test/_demo.mjs && node test/_shots.mjs → dizayn/yakuniy/index.html
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
const D = JSON.parse(fs.readFileSync(new URL('./_demo.json', import.meta.url), 'utf8')),
  SITE = 'http://localhost:8791';
const OUT = decodeURIComponent(new URL('../../web/dizayn/yakuniy/', import.meta.url).pathname);
fs.mkdirSync(OUT, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const T = (s, x = '') => D.prem.replace('%S%', s + x),
  F = (s, x = '') => D.free.replace('%S%', s + x);
const api = async o =>
  (
    await fetch('http://127.0.0.1:8790/api', {
      method: 'POST',
      body: JSON.stringify(o),
      headers: { 'Content-Type': 'text/plain' },
    })
  ).json();
// jonli savol (Quiz 35 s) — pult/doska surati shu savol ochiq turganda olinadi
async function live() {
  const A = o => api({ tok: D.tok, ...o }),
    r = await A({
      a: 'ses.open',
      gr: '103',
      mid: 'm05',
      drv: 1,
      plan: [
        { k: 'Q', n: 10, ts: ['m05', 'm06'] },
        { k: 'B', n: 8, sec: 6 },
        { k: 'T', n: 6 },
        { k: 'J', n: 2 },
      ],
    });
  const NM = [
    'Saidova Gulnoza',
    'Mirzayev Otabek',
    'Islomov Shahzod',
    'Hamidova Zarina',
    'Karimova Dilnoza',
    'Toshpulatov Jasur',
    'Rahimova Sevara',
    'Ergashev Bekzod',
    'Qodirova Malika',
    'Usmonov Sardor',
  ];
  for (const [i, n] of NM.entries())
    await api({
      a: 'join',
      room: r.room,
      sid: ('dl' + i).padEnd(14, 'x'),
      team: ['BAYT', 'LOGOS', 'SIGMA'][i % 3],
      name: n,
    });
  await A({ a: 'ses.cmd', room: r.room, c: 'next' });
  const P = await A({ a: 'ses.pult', room: r.room });
  for (let i = 0; i < 8; i++) {
    await new Promise(z => setTimeout(z, 250 + i * 120));
    await api({
      a: 'ans',
      room: r.room,
      sid: ('dl' + i).padEnd(14, 'x'),
      q: P.oid || P.q.id,
      v: i % 4 === 3 ? (P.q.c + 1) % (P.q.o?.length || 2) : P.q.c,
    });
  }
  return r.room;
}
// admin «Talaba» — demo talaba (ko.start); dyKo sessionStorage ga _shot.js (early) yozadi
async function demo(tier) {
  const r = await api({ tok: D.tok, a: 'ko.start', gr: '103', tier });
  return (
    `${SITE}/talaba.html?ko=1&shot=home&tok=${D.tok}&kost=` +
    encodeURIComponent(
      JSON.stringify({ stok: r.stok, gr: r.gr, tier: r.tier, exp: r.exp, name: '', full: 0, back: 'panel' }),
    )
  );
}
const PN = (s, v = 't', x = '') => `${SITE}/panel.html?shot=${s}&tok=${D.tok}&v=${v}${x}`;
// [guruh, nom, url, w, h]
const SH = [
  ['Talaba · Premium', 'Bosh: Premium, Bugungi vazifa (+ Ustoz vazifasi), Kunlik serial', T('home'), 390, 844],
  ['Talaba · Premium', 'Bosh — qorong‘i', T('home', '&dark=1'), 390, 844],
  ['Talaba · Premium', 'Bosh — 360×800', T('home'), 360, 800],
  ['Talaba · Premium', 'Tayyorlov: o‘yinlar va mashqlar', T('mashq'), 390, 844],
  ['Talaba · Premium', 'Tayyorlov — to‘liq sahifa', T('mashq'), 390, 1900],
  ['Talaba · Premium', 'Bosh — to‘liq sahifa', T('home'), 390, 1500],
  ['Talaba · Premium', 'Tayyorlov — qorong‘i', T('mashq', '&dark=1'), 390, 844],
  ['Talaba · Premium', 'Mavzu ichi (5-mavzu)', T('topic'), 390, 844],
  ['Talaba · Premium', '📺 Serial: qism hikoyasi', T('serial'), 390, 844],
  ['Talaba · Premium', '📺 Serial: savol, izoh, manba', T('serq'), 390, 844],
  ['Talaba · Premium', '⚡ Bo‘ron', T('boron'), 390, 844],
  ['Talaba · Premium', '🔗 Juftlash (3 juft)', T('juft'), 390, 844],
  ['Talaba · Premium', '🗂 Tasnif', T('tasnif'), 390, 844],
  ['Talaba · Premium', '🗂 Tasnif — 360×800', T('tasnif'), 360, 800],
  ['Talaba · Premium', '📘 Darslik testi (to‘liq ekran, manba)', T('dtest'), 390, 844],
  ['Talaba · Premium', '📝 Kun testi (to‘liq ekran)', T('kun'), 390, 844],
  ['Talaba · Premium', 'Doyse tabi', T('doy'), 390, 844],
  ['Talaba · Premium', 'Dars tabi', T('cls'), 390, 844],
  ['Talaba · Premium', 'Profil: liga, XP · bilim, Doyse Shop', T('stat'), 390, 1700],
  ['Talaba · Premium', 'Profil — qorong‘i', T('stat', '&dark=1'), 390, 844],
  ['Talaba · bepul', 'Bosh', F('home'), 390, 844],
  ['Talaba · bepul', 'Tayyorlov: Premium qulflari', F('mashq'), 390, 844],
  ['Talaba · bepul', 'Tayyorlov — to‘liq sahifa (limit chiziqlari)', F('mashq'), 390, 1900],
  ['Talaba · bepul', 'Doyse: kanal banneri', F('doy', '&nochn=1'), 390, 844],
  ['Talaba · bepul', 'Test o‘rtasida kanal a’zoligi', F('gate'), 390, 844],
  ['Talaba · bepul', 'Premium o‘yin → Premium oynasi', F('prem'), 390, 844],
  ['Ustoz', 'Bugun', PN('pbugun'), 390, 844],
  ['Ustoz', 'Seminar: ✨ Avto', PN('pavto'), 390, 844],
  ['Ustoz', 'Seminar: 🧩 Konstruktor (barcha bandlar)', PN('pkons'), 390, 1500],
  ['Ustoz', 'Pult: savol, A/B/C/D, javob vaqtlari', async () => PN('ppult', 't', '&room=' + (await live())), 390, 1500],
  ['Ustoz', 'Pult — qorong‘i', async () => PN('ppult', 't', '&room=' + (await live()) + '&dark=1'), 390, 844],
  ['Ustoz', 'Vazifa: Quiz vazifasi', PN('pvaz'), 390, 844],
  ['Ustoz', 'Guruhim', PN('pgr'), 390, 844],
  ['Ustoz', 'Talaba kartasi: 👁 Uning ko‘zi bilan', PN('pmenu', 't', '&gr=103'), 390, 844],
  ['Admin', 'Talaba menyusi: 👁 ko‘zi bilan · 🕶 nomidan kirish', PN('pmenu', 'a', '&gr=103'), 390, 844],
  ['Admin', '«Talaba» — demo talaba · Bepul', () => demo('f'), 390, 844],
  ['Admin', '«Talaba» — demo talaba · Premium', () => demo('p'), 390, 844],
  [
    'Doska',
    'Jonli seminar doskasi',
    async () => `${SITE}/doska.html?shot=doska&tok=${D.tok}&room=${await live()}`,
    1280,
    720,
  ],
];
const res = [];
for (let [i, [grp, nm, url, w, h]] of SH.entries()) {
  if (typeof url === 'function') url = await url();
  const f = OUT + `s${String(i).padStart(2, '0')}.png`,
    ud = fs.mkdtempSync(os.tmpdir() + '/dyshot');
  try {
    execFileSync(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=2',
        '--high-dpi-support=1',
        `--user-data-dir=${ud}`,
        `--window-size=${w},${h}`,
        '--virtual-time-budget=16000',
        '--run-all-compositor-stages-before-draw',
        `--screenshot=${f}`,
        `${SITE}/_frame.html?w=${w}&h=${h}&u=${encodeURIComponent(url)}`,
      ],
      { stdio: 'pipe', timeout: 90000 },
    );
    res.push({ grp, nm, f: 's' + String(i).padStart(2, '0') + '.png', w, h });
    console.log('✓', nm);
  } catch (e) {
    console.log('✗', nm, String(e.message).slice(0, 120));
  }
  fs.rmSync(ud, { recursive: true, force: true });
}
// galereya yengil bo'lsin: PNG → JPEG (sips, macOS)
const img = f => {
  const j = OUT + f.replace('.png', '.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', OUT + f, '--out', j], { stdio: 'pipe' });
  return 'data:image/jpeg;base64,' + fs.readFileSync(j).toString('base64');
};
const groups = [...new Set(res.map(r => r.grp))];
fs.writeFileSync(
  OUT + 'index.html',
  `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Doyse — yakuniy namuna</title>
<style>body{margin:0;background:#dfe7e4;font:600 14px system-ui;color:#13261f}h1{font-size:22px;margin:20px 20px 4px}h2{font-size:17px;margin:26px 20px 10px}p{margin:0 20px 10px;color:#4a5f58;font-weight:500;max-width:900px}
.g{display:flex;flex-wrap:wrap;gap:20px;padding:0 20px}.c{display:flex;flex-direction:column;gap:8px}.c b{font-size:12.5px;max-width:280px}
.c img{width:280px;height:auto;border-radius:30px;box-shadow:0 0 0 7px #10201c,0 20px 44px -22px rgba(0,0,0,.5);background:#fff}.c img.wide{width:640px;border-radius:12px}</style></head><body>
<h1>Doyse · yakuniy namuna — saytga chiqadigan ko‘rinish</h1><p>Toza nusxadagi haqiqiy kod (branch darslik-quiz-nurpay), lokal server, demo 103-guruh. Har rasm — ilovaning o‘zidan avtomatik olingan surat.</p>
${groups
  .map(
    g =>
      `<h2>${g}</h2><div class="g">${res
        .filter(r => r.grp === g)
        .map(
          r =>
            `<div class="c"><b>${r.nm}${r.w !== 390 && r.w < 1000 ? ' · ' + r.w + '×' + r.h : ''}</b><img class="${r.w > 1000 ? 'wide' : ''}" src="${img(r.f)}" loading="lazy"></div>`,
        )
        .join('')}</div>`,
  )
  .join('')}
<p style="margin-top:30px">Holat: hech narsa deploy qilinmagan. Deploy — faqat «deploy qil» buyrug‘i bilan.</p></body></html>`,
);
console.log('galereya', res.length, '/', SH.length);
