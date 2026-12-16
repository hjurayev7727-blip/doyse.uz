// 16.12 (Sultan: «hamma o'yinda bir xil quiz chiqmasin»): har o'yinda javob variantlari o'yinning o'zi ichida chiqadi.
// Sharlar — 4 shar, vaqt tugaganda xatolari yoriladi, to'g'risi osmonga uchadi. Poyga — 4 yo'lak, to'g'ri yo'lakdagi mashina marraga yetadi.
// Poyezd (Ish yo'li) — 4 vagon, vaqt tugaganda faqat to'g'ri vagon tunnelga kiradi. Samolyot — 4 bulut, samolyot to'g'ri bulutga uchadi. Baliq ovi — 4 baliq, qarmoq to'g'ri baliqni tortadi.
// Harakat savol vaqtiga bog'langan (CSS: --jami, --otgan), kech ochilgan doska ham to'g'ri joydan davom etadi.
import './doska-oyinjavob.css';
import { h } from '../core/dom.js';
import { shakl } from '../oyin/shakl.js';
import { savolTuri } from './doska-turlar.js';
import { avatar, avatarRang } from './doska-sahna.js';

const RASM = '/rasm/oyin/el/';
const ICHI = { bal: 'shar', race: 'yolak', plane: 'bulut', fish: 'baliq', yol: 'poyezd' };
/** 16.12: kirish ekrani uchun bir qatorli qoida (o'yin ichidagi variantlar bilan mos). */
export const OYIN_QOIDA = {
  bal: 'To‘g‘ri sharni tanlang — u osmonga uchadi',
  race: 'To‘g‘ri yo‘lakni tanlang — o‘sha mashina marraga yetadi',
  plane: 'To‘g‘ri bulutni tanlang — samolyot o‘sha bulutga uchadi',
  fish: 'To‘g‘ri baliqni tanlang — qarmoq uni tortib oladi',
  yol: 'To‘g‘ri vagonni tanlang — faqat u tunnelga kiradi',
};
/** Variantlari o'yin ichida chiqadigan o'yinlar. */
export const oyinJavobli = k => k in ICHI;
/** 16.12 (vau): o'yin kaliti → sahna turi (shar, yolak, bulut, baliq, poyezd). */
export const oyinIchi = k => ICHI[k] || '';

/** s — xona holati ('q' yoki 'rev'), k — o'yin (mexanika) kaliti. Mos kelmasa null — oddiy javob plitalari qoladi. */
export function oyinJavob(s, k) {
  const q = s.q || {};
  const tur = savolTuri(q);
  if (!oyinJavobli(k) || (tur !== 'test' && tur !== 'tf') || !q.o?.length || q.o.length > 4) return null;
  const rev = s.ph === 'rev';
  const dist = s.dist || [];
  const kes = new Set(s.cut || []);
  const jami = (q.t || s.o?.tm || 20) * 1000;
  const qoldi = s.ends ? Math.max(0, s.ends - Date.now()) : jami;
  const n = q.o.length;
  const el = (j, v, ichi) =>
    h(
      'div.oj-el',
      { class: 'oj-r' + (j % 4) + (rev ? (j === q.c ? ' oj-el--togri' : ' oj-el--xato') : '') + (kes.has(j) ? ' oj-el--kesik' : '') + (String(v).length > 40 ? ' oj-el--uzun' : ''), style: { '--j': String(j) } },
      ichi,
      h('div.oj-yozuv', shakl(j), h('span', v), rev && s.dist ? h('b.oj-son', String(dist[j] || 0)) : null),
    );
  const T = {
    shar: () => q.o.map((v, j) => el(j, v, [h('i.oj-shar', shakl(j)), h('i.oj-ip')])),
    // 16.12 (Sultan kartalari 3-4): Gemini 3D mashinalar, eshikdagi oq doirada variant shakli; trek foni — tribuna va asfalt
    yolak: () => [q.o.map((v, j) => el(j, v, h('i.oj-iz', h('i.oj-mashina', h('img', { src: RASM + 'mashina-' + (j % 4) + '.webp', alt: '', draggable: false }), shakl(j))))), h('i.oj-marra')],
    // 16.12 (kartalar 1-2, 14): javob matni bulut ichida, Gemini 3D samolyot; samolyot izi — o'yin ichidagi taymer
    bulut: () => [h('i.oj-osmon-iz'), h('img.oj-samolyot', { src: RASM + 'samolyot.webp', alt: '', draggable: false }), q.o.map((v, j) => el(j, v, null))],
    poyezd: () => [h('i.oj-tunnel'), h('div.oj-tarkib', h('i.oj-lokomotiv'), q.o.map((v, j) => el(j, v, h('i.oj-vagon', shakl(j)))))],
    baliq: () => [h('i.oj-qarmoq'), q.o.map((v, j) => el(j, v, h('i.oj-baliq', shakl(j))))],
  };
  return h(
    'div.oj',
    {
      class: 'oj--' + ICHI[k] + (rev ? ' oj--ochiq' : ''),
      style: { '--jami': jami + 'ms', '--otgan': Math.min(0, qoldi - jami) + 'ms', '--n': String(n), '--c': String(q.c ?? 0) },
    },
    T[ICHI[k]](),
  );
}

/** Telefon: variant tugmalari ham o'sha o'yin ko'rinishida (shar, yo'lak, bulut, baliq). */
export const telefonOyin = k => (oyinJavobli(k) ? '.oj-tel.oj-tel--' + ICHI[k] : '');

/* 16.12 (Sultan: «poygada ishtirokchilarni ham shunaqa qilish — raqobat kuchayadi»):
   javob ochilgach pastdan ishtirokchilar poygasi chiqadi — har o'yinchi o'z mashinasi (samolyotda — samolyoti) bilan,
   avvalgi joyidan yangi joyiga haydaydi. Yetakchi marraga savollar ulushicha yaqinlashadi: oxirgi savolda — marrada. */
const ULOV = { yolak: i => RASM + 'mashina-' + (i % 4) + '.webp', bulut: () => RASM + 'samolyot.webp' };
/** pl — reyting (ball bo'yicha), eski — Map(ism → {v, s}), k — oyinIchi, ulush — o'tgan savollar ulushi (0..1). */
export function ishtirokchiPoyga(pl, eski, { k, ulush = 1, soni = 6 } = {}) {
  const top = pl.slice(0, soni);
  const eng = Math.max(1, ...top.map(x => x.s || 0));
  const ulov = ULOV[k];
  const qator = top.map((x, i) => {
    const v = Math.min(1, ulush * ((x.s || 0) / eng));
    // har o'yinchiga doimiy rang (qizil, ko'k, sariq, yashil — kelish tartibida), o'rni almashsa ham mashinasi o'zgarmaydi
    const a = eski.get(x.n) || { v: 0, s: 0, r: eski.size % 4 };
    const qosh = Math.max(0, (x.s || 0) - (a.s || 0));
    const el = h(
      'div.ip-q',
      { style: { '--i': String(i), '--av': avatarRang(x.n) } },
      h('div.ip-ism', h('b.ip-orin', String(i + 1)), avatar(x.n), h('span', x.n)),
      h(
        'div.ip-iz',
        h(
          'div.ip-ulov',
          { style: { '--v0': a.v.toFixed(3), '--v': v.toFixed(3) } },
          ulov ? [h('img', { src: ulov(a.r), alt: '', draggable: false }), k === 'yolak' ? h('b.ip-raqam', String(i + 1)) : null] : avatar(x.n),
          qosh ? h('span.ip-qosh', '+' + qosh.toLocaleString('ru-RU')) : null,
        ),
      ),
      h('strong.ip-ball', (x.s || 0).toLocaleString('ru-RU')),
    );
    eski.set(x.n, { v, s: x.s || 0, r: a.r });
    return el;
  });
  const qolgan = pl.length - top.length;
  return h('section.ip.ip--' + (k || 'oddiy'), { 'aria-label': 'Ishtirokchilar poygasi' }, h('header.ip-sar', h('span', k === 'bulut' ? 'Osmon poygasi' : 'Ishtirokchilar poygasi'), qolgan > 0 ? h('small', '+' + qolgan + ' o‘yinchi') : null), h('div.ip-trek', qator, h('i.ip-marra')));
}
