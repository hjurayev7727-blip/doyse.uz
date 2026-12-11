// Dars (L1–L25, J14): kod bilan kirish tepada; guruh a'zosiga ichki tablar Bugun · Notes · Reyting · Guruh (L8),
// bir nechta guruh bo'lsa almashtirgich chiplar (L14); guruhsizga — ochiq guruhlar, bepul namuna dars, natija kafolati (L12).
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, kirishKerak, bosh, tugma } from '../ui/komponent.js';
import { kodForma } from './kod.js';
import './dars.css';

const TABLAR = [
  { id: '', nom: 'Bugun' },
  { id: 'notes', nom: 'Notes' },
  { id: 'reyting', nom: 'Reyting' },
  { id: 'guruh', nom: 'Guruh' },
];

export default async function dars({ p }) {
  songgiQosh({ nom: 'Dars', url: '/dars', ikonka: 'dars' });
  const guruhlar = kirganmi() ? S.fanlarim.filter(m => m.sgr) : [];
  const bolim = p.bolim || '';

  const kod = h(
    'section.karta.dars-kod',
    h('div', h('h2.h3', 'Darsga qo‘shilish'), h('p.kichik', "Ustoz doskada ko'rsatgan kod: 6 raqam — jonli o'yin, 5 belgi — seminar.")),
    kodForma({ ixcham: true }),
  );

  let ichi;
  if (!kirganmi()) {
    ichi = [kirishKerak('Guruh darslari va topshiriqlar'), guruhsiz()];
  } else if (!guruhlar.length) {
    ichi = [guruhsiz()];
  } else {
    const ichkiTab = h(
      'nav.ichki-tab',
      { 'aria-label': 'Dars bo‘limlari' },
      ...TABLAR.map(t => h('a', { href: '/dars' + (t.id ? '/' + t.id : ''), class: t.id === bolim ? 'faol' : '', 'aria-current': t.id === bolim ? 'page' : null }, t.nom)),
    );
    const mod = await import('./dars-azo.js');
    ichi = [
      guruhlar.length > 1 && h('div.chiplar', ...guruhlar.map((g, i) => h('button.chip', { type: 'button', class: i === 0 ? 'faol' : '' }, g.sgr))),
      ichkiTab,
      await mod.default({ bolim, guruh: guruhlar[0] }),
    ];
  }

  return {
    title: 'Dars',
    desc: "Guruh darslari, ustoz topshiriqlari, seminar va jonli o'yinlar.",
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Dars' }], nom: 'Dars', izoh: "Repetitor, seminar va A+ guruh darslari — bitta joyda." }),
      kod,
      ...[ichi].flat(),
    ),
  };
}

function guruhsiz() {
  return [
    blok(
      'Guruhga qo‘shilish',
      { id: 'd-g', izoh: "Ustoz havola yuboradi → siz bosasiz → ustoz tasdiqlaydi." },
      h(
        'div.ruyxat',
        qator({ url: '/dars/ochiq', nom: 'Ochiq guruhlar', izoh: "Yozilish ochiq bo'lgan A+ va repetitor guruhlari", ikonka: 'odamlar', rang: '#0E7C66' }),
        qator({ url: '/dars/namuna', nom: 'Bepul namuna dars', izoh: 'GIPER 1-kun: dars + namuna test', ikonka: 'kurslar', rang: '#0E7C66', vaqt: '40 daqiqa' }),
        qator({ url: '/dars/kafolat', nom: 'Natija kafolati', izoh: "Shartlar va A+ natijalari", ikonka: 'sertifikat', rang: '#0E7C66' }),
      ),
    ),
    blok(
      "O'zingiz uchun dars",
      { id: 'd-oz' },
      bosh({
        ikonka: 'studiya',
        nom: 'Studiyada dars tuzing',
        matn: "Mavzular, savol turi va sonini tanlang — Doyse siz uchun dars yig'adi (L24).",
        amal: tugma('Studiyaga o‘tish', { href: '/studiya?tur=dars' }),
      }),
    ),
  ];
}
