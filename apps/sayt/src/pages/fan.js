// Fan sahifasi (S5, F8): katta rasmli hero, o'yin xaritasi (mavzular), «O'ynab o'rgan» qatori.
// K11 (12.12 13:05, Sultan): Mashq va O'yin bitta «Mashq» tabida (mavzu → test yoki o'yin turi); /oyinlar tab manzili shu yerga.
// Mavzular: ro'yxat va o'quv yo'li (M10); har mavzuda 3 amal (M11): O'qish, Mashq, O'yin — hammasi mavzu sahifasining o'sha qismiga.
import '../styles/bolimlar.css';
import { h, son } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { fanlar, songgiQosh } from '../core/malumot.js';
import { xato, bosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { bor } from '../core/router.js';
import { muqova } from './fanlar.js';
import './fan.css';
import { mavzuOyna, mavzuOyinlari } from './mavzu-tanlov.js';
import { ozlashFoiz, fanFoiz } from '../core/ozlash.js';

// P66–P70 (12.12, Sultan): Notes tabi va mavzudagi «O'qish» yo'q; Mashq/O'yin alohida tab emas —
// mavzu bosilganda o'yin tanlash oynasi (barcha o'yin turlari + mavzuning hamma savollari bilan cheksiz mashq).
// U8 (13.12): bitta qator tab — O'quv yo'li · Ro'yxat · Dosye (ichma-ich ikkinchi qator yo'q)

export default async function fanSahifa({ p, query }) {
  const [r, o] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  if (r.err) return xato(r.err, () => location.reload());
  const f = r.fans.find(x => x.id === p.id);
  if (!f) return (await import('./topilmadi.js')).default();
  songgiQosh({ nom: f.n, url: '/fanlar/' + f.id, ikonka: 'fanlar' });

  const mavzular = [];
  const by = new Map();
  for (const g of o.list || []) {
    if (g.fan !== f.id) continue;
    if (!by.has(g.t)) {
      by.set(g.t, { t: g.t, nom: g.title, oyinlar: [] });
      mavzular.push(by.get(g.t));
    }
    by.get(g.t).oyinlar.push(g);
    if (g.type === 'quiz') by.get(g.t).savol = g.n || 0;
    // 17.12 (Sultan karta 2/13): ko'rsatiladigan son — bazadagi haqiqiy savollar (jami), viktorinadagi 10 ta emas
    if (g.jami) by.get(g.t).jami = Math.max(by.get(g.t).jami || 0, g.jami);
  }
  const bolim = p.bolim || '';
  if (bolim === 'oyinlar' || bolim === 'mashq' || bolim === 'notes') {
    bor('/fanlar/' + f.id, { almashtir: true });
    return { title: 'Mashq', node: h('div') };
  }
  const url = b => '/fanlar/' + f.id + (b ? '/' + b : '');

  // 18.12 (Sultan: «fanni ochsa ham oddiy bo'lmasin») — katta rasmli hero, o'yin xaritasi, shu fan o'yinlari. Dosyelarim yo'q.
  const foizlar = mavzular.map(m => ozlashFoiz(f.id + '-' + m.t, m.savol) || 0);
  const keyingiI = Math.max(0, foizlar.findIndex(x => x < 80));
  const keyingi = mavzular[keyingiI];
  const umumiy = fanFoiz(f.id, f.q);
  const C = 2 * Math.PI * 34;
  const halqa = h('span.fh__halqa', { 'aria-hidden': 'true' });
  halqa.innerHTML = `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" class="fh__iz"/><circle cx="40" cy="40" r="34" class="fh__yoy" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C * (1 - umumiy / 100)).toFixed(1)}"/></svg>`;
  const bosh_ = h(
    'header.fh',
    h('img.fh__rasm', { src: muqova(f.id), alt: '', width: 1280, height: 716, decoding: 'async', loading: 'eager' }),
    h('div.sarlavha__qator.fh__ulash'),
    h(
      'div.fh__ich',
      h('div.fh__chip', h('span', f.kurs + '-kurs'), mavzular.length > 0 && h('span', son(mavzular.length) + ' mavzu'), f.q > 0 && h('span', son(f.q) + ' savol'), f.st !== 'open' && h('span.fh__tez', 'Tez kunda')),
      h('h1.fh__nom', f.n),
      h(
        'div.fh__past',
        keyingi && h('a.fh__tugma', { href: mUrl(f, keyingi), onclick: mOch(f, keyingi) }, umumiy > 0 ? 'Davom etish' : 'Boshlash', h('small', keyingiI + 1 + '-mavzu'), ikon('strelka', { o: 20 })),
        h('span.fh__foiz', halqa, h('b', umumiy + '%'), h('small', 'o‘zlashtirildi')),
      ),
    ),
  );

  const ichi = mavzular.length
    ? xarita(f, mavzular, foizlar, keyingiI)
    : bosh({ ikonka: 'fanlar', nom: 'Mavzular tayyorlanmoqda', matn: "Bu fan bo'yicha mavzular tez orada qo'shiladi." });
  // 18.12 (karta 4): shu fan o'yinlari — keyingi mavzu savollari bilan darhol boshlanadi; AI ustoz
  const oyinlar = keyingi ? mavzuOyinlari({ fan: f.id, tur: new Set(keyingi.oyinlar.map(g => g.type)) }) : [];
  const plitka =
    keyingi &&
    h(
      'section.fh-oyin',
      { 'aria-labelledby': 'fh-oy' },
      h('h2.fh-oyin__sar', { id: 'fh-oy' }, 'O‘ynab o‘rgan', h('small', keyingiI + 1 + '-mavzu savollari bilan')),
      h(
        'div.fh-oyin__qator',
        h('a.fh-oyin__k.fh-oyin__k--ai', { href: '/chat/ai' }, h('span.fh-oyin__ai', ikon('uchqun', { o: 34 })), h('strong', 'AI ustoz')),
        ...oyinlar.map(x => h('a.fh-oyin__k', { href: '/oyin/' + x.id + '?set=' + f.id + '-' + keyingi.t + '&go=1' }, h('img', { src: x.rasm, alt: '', loading: 'lazy', decoding: 'async' }), h('strong', x.nom))),
      ),
    );
  // 12 (karta): telefonda pastda yopishqoq tugma
  const yopishqoq = keyingi && h('a.fh-yop', { href: mUrl(f, keyingi), onclick: mOch(f, keyingi) }, (umumiy > 0 ? 'Davom etish · ' : 'Boshlash · ') + (keyingiI + 1) + '-mavzu', ikon('strelka', { o: 18 }));

  return {
    title: f.n,
    desc: `${f.n}: mavzular, mashqlar, testlar va o'yinlar — Doyse.`,
    node: h('div.sahifa.fan-v', bosh_, ichi, plitka, yopishqoq),
  };
}

/** 18.12 (karta 2): o'yin xaritasi — mavzular ilonizi yo'l bo'ylab bekatlar. Bekat bosilsa — O'qish, Test va o'yinlar oynasi. */
const XX = [62, 78, 80, 64, 36, 22, 20, 38];
function xarita(f, mavzular, foizlar, keyingiI) {
  const Q = 118;
  const nuqta = i => ({ x: XX[i % XX.length], y: i * Q + 46 });
  let d = '';
  let dO = '';
  mavzular.forEach((_, i) => {
    const p = nuqta(i);
    if (!i) d = `M ${p.x} ${p.y}`;
    else {
      const o = nuqta(i - 1);
      d += ` C ${o.x} ${o.y + Q / 2}, ${p.x} ${p.y - Q / 2}, ${p.x} ${p.y}`;
    }
    if (i === keyingiI) dO = d;
  });
  const H = mavzular.length * Q;
  const yol = h('span.xr__yol', { 'aria-hidden': 'true' });
  yol.innerHTML = `<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none"><path d="${d}" class="xr__iz"/>${keyingiI > 0 ? `<path d="${dO}" class="xr__otgan"/>` : ''}</svg>`;
  return h(
    'ol.xr',
    { style: { height: H + 'px' }, 'aria-label': mavzular.length + ' ta mavzu' },
    yol,
    ...mavzular.map((m, i) => {
      const p = nuqta(i);
      const holat = foizlar[i] >= 80 ? 'tayyor' : i === keyingiI ? 'joriy' : 'kutmoqda';
      return h(
        'li.xr__bekat',
        { class: 'xr__bekat--' + holat + (p.x >= 50 ? ' xr__bekat--chap' : ''), style: { left: p.x + '%', top: p.y + 'px' } },
        h('a.xr__tugun', { href: mUrl(f, m), onclick: mOch(f, m), 'aria-label': `${i + 1}-mavzu: ${m.nom}` }, holat === 'tayyor' ? ikon('tasdiq', { o: 26 }) : String(i + 1), holat === 'joriy' && h('span.xr__bayroq', 'Shu yerdasiz')),
        h('a.xr__nom', { href: mUrl(f, m), onclick: mOch(f, m) }, m.nom, h('small', foizlar[i] > 0 ? foizlar[i] + '%' : m.savol ? (m.jami || m.savol) + ' savol' : '')),
      );
    }),
  );
}

const mUrl = (f, m, qism) => `/fanlar/${f.id}/mavzu/${m.t}${qism ? '#' + qism : ''}`;

const mOch = (f, m) => e => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  mavzuOyna({ fan: f.id, t: m.t, tur: new Set(m.oyinlar.map(g => g.type)) }, m.nom, m.savol, mUrl(f, m));
};

