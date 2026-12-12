// Dars (L1–L25, J14): kod bilan kirish tepada; guruh a'zosiga ichki tablar Bugun · Notes · Reyting · Guruh (L8),
// bir nechta guruh bo'lsa almashtirgich chiplar (L14); guruhsizga — qanday ishlaydi, ochiq guruhlar, bepul sinab ko'rish (M17).
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { api } from '../core/api.js';
import { blok, qator, kirishKerak, bosh, tugma, bolimBosh } from '../ui/komponent.js';
import { kodTugma } from './kod.js';
import './dars.css';

const TABLAR = [
  { id: '', nom: 'Bugun' },
  { id: 'notes', nom: 'Notes' },
  { id: 'reyting', nom: 'Reyting' },
  { id: 'guruh', nom: 'Guruh' },
];

const DARS_KARTA = [
  { nom: 'Vazifalarim', url: '/kabinet/vazifalar', rasm: '/rasm/oyin/quiz.webp' },
  { nom: 'Seminarga kirish', url: '/kod', rasm: '/rasm/oyin/court.webp' },
  { nom: 'Bugungi dars', url: '/dars#bugun', rasm: '/rasm/muqova/b-aplus.webp' }, // P71: «Sinov imtihoni» o'rniga
];

export default async function dars({ p }) {
  songgiQosh({ nom: 'Dars', url: '/dars', ikonka: 'dars' });
  const bolim = p.bolim || '';
  // Manba: A+ guruh (web.aplus → dars.home) va Doyse sinflari (web.cls.my). Ikkalasi bitta Dars bo'limida (L13).
  const [ap, cls] = kirganmi()
    ? await Promise.all([api('web.aplus', { token: S.token, x: 'dars.home' }), api('web.cls.my', { token: S.token })])
    : [{}, {}];
  const aplus = ap.ok && ap.student ? ap : null;
  const sinflar = cls.ok ? cls.list || [] : [];
  // P10 (12.12): guruh egasi (ustoz) — tepada «Mening guruhlarim», mehmon/yangi kelgan tushuntirishi emas
  const ustozG = ap.ok ? ap.teacher || [] : [];
  const meningGuruhlarim = ustozG.length
    ? blok('Mening guruhlarim', { id: 'd-mg', izoh: 'Siz olib boradigan guruhlar' }, h('div.ruyxat', ...ustozG.map(g => qator({ url: '/ustoz/aplus/' + g.id, nom: g.name, izoh: 'A+ Huquq · ustoz', ikonka: 'ustoz', rang: '#0E7C66' }))))
    : null;

  const kod = h(
    'section.karta.dars-kod',
    // P72/P73 (12.12): header «Kod» bilan bir xil oyna; texnik izoh yo'q — tur o'zi aniqlanadi
    h('div', h('h2.h3', 'Darsga qo‘shilish'), h('p.kichik', 'Ustoz bergan kod bilan.')),
    kodTugma(),
  );

  let ichi;
  if (!kirganmi()) {
    ichi = [kirishKerak('Guruh darslari va topshiriqlar'), guruhsiz(ap.join)];
  } else if (!aplus && !sinflar.length) {
    ichi = ustozG.length ? [meningGuruhlarim] : [guruhsiz(ap.join)];
  } else {
    const ichkiTab = h(
      'nav.ichki-tab',
      { id: 'dars-tab', 'aria-label': 'Dars bo‘limlari' },
      ...TABLAR.map(t => h('a', { href: '/dars' + (t.id ? '/' + t.id : ''), class: t.id === bolim ? 'faol' : '', 'aria-current': t.id === bolim ? 'page' : null }, t.nom)),
    );
    const mod = await import('./dars-azo.js');
    const nomlar = [aplus && aplus.student.group?.name, ...sinflar.map(c => c.nom)].filter(Boolean);
    ichi = [
      meningGuruhlarim,
      // L14: bir nechta guruh — chip qatori o'rniga ro'yxatdan tanlash (my.gov tartibi)
      nomlar.length > 1 && h('label.oyin-fan-l', h('span', 'Guruh:'), h('select.kiritma.oyin-fan', { 'aria-label': 'Guruh' }, ...nomlar.map(n => h('option', n)))),
      ichkiTab,
      await mod.default({ bolim, aplus, sinflar }),
    ];
  }

  return {
    title: 'Dars',
    desc: "Guruh darslari, ustoz topshiriqlari, seminar va jonli o'yinlar.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Dars',
        izoh: 'A+ guruh, repetitor va seminar darslari',
        rasm: '/rasm/kampus/auditoriya.webp',
        qidiruv: 'Mavzu yoki topshiriq qidiring',
        vidjet: ustozG.length ? { nom: 'Guruhlarim', qiymat: ustozG.length + ' ta' } : aplus?.student?.group?.name ? { nom: 'Guruhim', qiymat: aplus.student.group.name } : sinflar.length ? { nom: 'Guruhlarim', qiymat: sinflar.length + ' ta' } : null,
        kartalar: DARS_KARTA,
      }),
      kod,
      ...[ichi].flat(),
    ),
  };
}

/** M17: guruhsiz yoki mehmon — qanday ishlaydi (3 qadam), ochiq guruhlar, bepul sinab ko'rish. Yozilish — /dars/yozilish (Payme yoki chek). */
function guruhsiz(join) {
  const ochiq = join?.status === 'open' ? join.groups || [] : [];
  const yozil = '/dars/yozilish';
  return [
    blok(
      'Qanday ishlaydi',
      { id: 'd-q' },
      h(
        'ol.dars-qadam',
        h('li', h('strong', 'Guruhni tanlang'), h('span.kichik', 'A+ sertifikat guruhi, repetitor yoki seminar.')),
        h('li', h('strong', "Yoziling — ustoz tasdiqlaydi"), h('span.kichik', "Ariza va to'lov cheki yuboriladi, ustoz qabul qiladi.")),
        h('li', h('strong', 'Har kuni dars va topshiriq'), h('span.kichik', 'Material, test, kazus va reyting — shu bo‘limda.')),
      ),
    ),
    blok(
      'Ochiq guruhlar',
      { id: 'd-och', izoh: join?.status === 'pending' ? 'Arizangiz ko‘rib chiqilmoqda' : 'Yozilish ochiq bo‘lgan guruhlar' },
      ochiq.length
        ? h('div.ruyxat', ...ochiq.map(g => qator({ url: yozil + '?g=' + g.id, nom: g.name, izoh: [g.teacher_name, g.members && g.members + ' a’zo'].filter(Boolean).join(' · '), ikonka: 'odamlar', rang: '#0E7C66' })))
        : h('div.karta.qator-amal', h('p', "Guruhlar ro'yxati va yozilish shartlari."), tugma("Guruhlarni ko'rish", { href: yozil, ikonka: 'odamlar' })),
    ),
    blok(
      "Bepul sinab ko'rish",
      { id: 'd-sin' },
      h('div.karta.qator-amal', h('p', 'Guruhga yozilmasdan: kunlik test va Blits — bepul tarifda har kuni.'), tugma("Sinab ko'rish", { tur: 'oq', href: '/mashq/bugun' })),
    ),
  ];
}
