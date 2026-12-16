// 16.12 (Sultan: «hamma o'yinda bir xil quiz chiqmasin»): har o'yinda javob variantlari o'yinning o'zi ichida chiqadi.
// Sharlar — 4 shar, vaqt tugaganda xatolari yoriladi, to'g'risi osmonga uchadi. Poyga — 4 yo'lak, to'g'ri yo'lakdagi mashina marraga yetadi.
// Poyezd (Ish yo'li) — 4 vagon, vaqt tugaganda faqat to'g'ri vagon tunnelga kiradi. Samolyot — 4 bulut, samolyot to'g'ri bulutga uchadi. Baliq ovi — 4 baliq, qarmoq to'g'ri baliqni tortadi.
// Harakat savol vaqtiga bog'langan (CSS: --jami, --otgan), kech ochilgan doska ham to'g'ri joydan davom etadi.
import './doska-oyinjavob.css';
import { h } from '../core/dom.js';
import { shakl } from '../oyin/shakl.js';
import { savolTuri } from './doska-turlar.js';

const ICHI = { bal: 'shar', race: 'yolak', plane: 'bulut', fish: 'baliq', yol: 'poyezd' };
/** Variantlari o'yin ichida chiqadigan o'yinlar. */
export const oyinJavobli = k => k in ICHI;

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
      { class: 'oj-r' + (j % 4) + (rev ? (j === q.c ? ' oj-el--togri' : ' oj-el--xato') : '') + (kes.has(j) ? ' oj-el--kesik' : ''), style: { '--j': String(j) } },
      ichi,
      h('div.oj-yozuv', shakl(j), h('span', v), rev && s.dist ? h('b.oj-son', String(dist[j] || 0)) : null),
    );
  const T = {
    shar: () => q.o.map((v, j) => el(j, v, [h('i.oj-shar', shakl(j)), h('i.oj-ip')])),
    yolak: () => [q.o.map((v, j) => el(j, v, h('i.oj-iz', h('i.oj-mashina', shakl(j))))), h('i.oj-marra')],
    bulut: () => [h('i.oj-samolyot', '✈'), q.o.map((v, j) => el(j, v, h('i.oj-bulut')))],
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
