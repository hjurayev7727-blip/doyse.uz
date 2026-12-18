// Fanlar (18.12 Sultan): tepada boshlangan fanlar foiz bilan (sarlavhasiz), pastda 1–4 kurs rasmli qatorlar, Premium tasma, rasmli Mashqlar.
import '../styles/bolimlar.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi, ochiq as yoOchiq } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { xato, bolimBosh, sekSarlavha, progress } from '../ui/komponent.js';
import './fanlar.css';
import { ikon } from '../ui/ikon.js';
import { fanBelgi } from '../data/fan-rang.js';
import { fanFoiz } from '../core/ozlash.js';

export const muqova = id => `/rasm/muqova/${id}.webp`;

export const fanMeta = f => [f.m ? son(f.m) + ' mavzu' : null, f.q ? son(f.q) + ' savol' : null].filter(Boolean).join(' · ');

/** 15.12: fan kartasi — o'z rangi va belgisi, nom, hajmi, o'zlashtirish chizig'i (butun karta — fan sahifasi). */
export function fanKarta(f) {
  const b = fanBelgi(f.id);
  const ochiq = f.st !== 'soon';
  return h(
    'a.fan-karta',
    // 17.12 03:29 (Sultan karta): «Tez kunda» fanlar kulrang va ixcham
    { href: '/fanlar/' + f.id, style: ochiq ? b.uslub : null, class: ochiq ? '' : 'fan-karta--tez' },
    h('span.fan-karta__ik', ikon(b.ikon, { o: 24 })),
    h('strong.fan-karta__nom', f.n),
    h('span.fan-karta__meta', ochiq ? fanMeta(f) : 'Tez kunda'),
    ochiq && progress(fanFoiz(f.id, f.q), 100, { nom: f.n + ': o‘zlashtirish' }),
  );
}

/** 18.12 (Sultan): boshlangan fan — katta rasmli karta, foiz halqasi, «Davom etish». Sarlavha yo'q («Mening fanlarim» tushunchasi yo'q). */
function boshlanganKarta(f) {
  const p = fanFoiz(f.id, f.q);
  const C = 2 * Math.PI * 22;
  const halqa = h('span.fb-halqa', { 'aria-hidden': 'true' });
  halqa.innerHTML = `<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" class="fb-halqa__iz"/><circle cx="26" cy="26" r="22" class="fb-halqa__yoy" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C * (1 - p / 100)).toFixed(1)}"/></svg>`;
  return h(
    'a.fb',
    { href: '/fanlar/' + f.id, 'aria-label': `${f.n}: ${p}% o‘zlashtirildi, davom etish` },
    h('img.fb__rasm', { src: muqova(f.id), alt: '', loading: 'lazy', decoding: 'async', width: 640, height: 358 }),
    h('span.fb__foiz', halqa, h('b', p + '%')),
    h('span.fb__past', h('strong.fb__nom', f.n), h('span.fb__tugma', 'Davom etish', ikon('strelka', { o: 16 }))),
  );
}

/** 18.12: kurslardagi fan kartasi — muqova rasmi, nom, hajm, o'zlashtirish chizig'i. */
function fanRasmKarta(f) {
  const ochiq = f.st !== 'soon';
  const p = ochiq ? fanFoiz(f.id, f.q) : 0;
  return h(
    ochiq ? 'a.fr' : 'div.fr.fr--tez',
    ochiq ? { href: '/fanlar/' + f.id } : { 'aria-label': f.n + ': tez kunda' },
    h('span.fr__rasm', h('img', { src: muqova(f.id), alt: '', loading: 'lazy', decoding: 'async', width: 640, height: 358 }), !ochiq && h('span.fr__tez', 'Tez kunda'), ochiq && p > 0 && h('span.fr__p', p + '%'), ochiq && !yoOchiq('f') && h('span.fr__qulf', { title: 'Premium' }, ikon('qulf', { o: 14 }), 'Premium')),
    h('span.fr__mt', h('strong.fr__nom', f.n), h('span.fr__meta', ochiq ? fanMeta(f) : '\u00a0')),
    ochiq && h('span.fr__chiziq', h('i', { style: { width: p + '%' } })),
  );
}

// 18.12 (Sultan: «faqat shu fishka bormi, boshqa afzalliklarimizni ham qo'sh») — saytda bor imkoniyatlar, rasmli plitkalar
const MASHQ = [
  { url: '/chat/ai', nom: 'AI ustoz', ai: true, keng: true },
  { url: '/kazus', nom: 'Kazuslar', rasm: 'mashq/kazus' },
  { url: '/kartochka', nom: 'Kartochkalar', rasm: 'mashq/kartochka' },
  { url: '/oyinlar', nom: 'O‘yinlar', rasm: 'oyin/quiz', keng: true },
  { url: '/mashq/blits', nom: 'Blits', rasm: 'oyin/race' },
  { url: '/mashq/aqlli', nom: 'Xatolar ustida ishlash', rasm: 'mashq/aqlli' },
  { url: '/duel', nom: 'Duel', rasm: 'muqova/b-duel' },
  { url: '/musobaqa', nom: 'Haftalik musobaqa', rasm: 'oyin/gold' },
  { url: '/mashq/diagnostika', nom: 'Diagnostika', rasm: 'mashq/diagnostika' },
  { url: '/studiya', nom: 'Studio', rasm: 'muqova/b-seminar' },
];
const imkon = m =>
  h(
    'a.fm__k',
    { href: m.url, class: (m.keng ? 'fm__k--keng ' : '') + (m.ai ? 'fm__k--ai' : '') },
    m.rasm ? h('img', { src: '/rasm/' + m.rasm + '.webp', alt: '', loading: 'lazy', decoding: 'async' }) : h('span.fm__ai', { 'aria-hidden': 'true' }, ikon('uchqun', { o: 54 }), h('i'), h('i'), h('i')),
    h('span.fm__mt', h('strong', m.nom)),
  );

export default async function fanlarSahifa() {
  const r = await fanlar();
  if (r.err) return xato(r.err, () => location.reload());
  const F = r.fans;
  // 18.12 (Sultan): tepada boshlangan fanlar foizi bilan — server ro'yxati (o'qilganlar) + shu qurilmada savol ishlangan fanlar
  const boshId = new Set(kirganmi() ? S.fanlarim.map(m => m.fan) : []);
  for (const f of F) if (f.st !== 'soon' && fanFoiz(f.id, f.q) > 0) boshId.add(f.id);
  const boshlangan = F.filter(f => boshId.has(f.id) && f.st !== 'soon').sort((a, b) => fanFoiz(b.id, b.q) - fanFoiz(a.id, a.q));
  const ochiqSoni = F.filter(f => f.st !== 'soon').length;

  const kurslar = [1, 2, 3, 4].map(k => {
    const G = F.filter(f => f.kurs === k).sort((a, b) => (a.st === 'soon' ? 1 : 0) - (b.st === 'soon' ? 1 : 0));
    if (!G.length) return null;
    return h('section.fk', { 'aria-labelledby': 'fk-' + k }, h('h2.fk__nom', { id: 'fk-' + k }, h('span.fk__raqam', k + '-kurs'), h('small', G.length + ' ta fan')), h('div.fk__qator', ...G.map(fanRasmKarta)));
  });

  return {
    title: 'Yuridik fanlar',
    desc: "29 ta yuridik fan 1–4 kurs bo'yicha: mavzular, mashqlar, testlar va o'yinlar.",
    node: h(
      'div.sahifa.fanlar-v',
      bolimBosh({ nom: 'Fanlar', izoh: `${F.length} ta yuridik fan, 1–4 kurs`, rasm: '/rasm/kampus/kutubxona.webp' }),
      boshlangan.length > 0 && h('div.fb-qator', { role: 'list', 'aria-label': 'Boshlangan fanlar' }, ...boshlangan.map(boshlanganKarta)),
      // 18.12 (karta 8): Premium yo'nalishi «Fanlar» — barcha fanlar ochiladi (VIP/Premium-F egalarida ko'rinmaydi)
      !yoOchiq('f') &&
        h(
          'a.fp',
          { href: '/tariflar?yo=f' },
          h('span.fp__toj', '👑'),
          h('span.fp__mt', h('strong', `${son(ochiqSoni)} ta fan — bitta obunada`), h('small', 'Premium: barcha mavzu, test va o‘yinlar')),
          h('span.fp__tugma', 'Ochish'),
        ),
      ...kurslar,
      // 16.12 (Sultan): fan mashqlari; 18.12: rasmli plitkalar + boshqa imkoniyatlar (AI ustoz, o'yinlar, duel, musobaqa…)
      h('section.fm', { 'aria-labelledby': 'imkon' }, sekSarlavha('Yana nimalar bor', { id: 'imkon' }), h('div.fm__tor', ...MASHQ.map(imkon))),
    ),
  };
}
