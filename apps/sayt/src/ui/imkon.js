// 18.12 (Sultan): «Yana nimalar bor» — saytda haqiqatda bor imkoniyatlar, rasmli plitkalar (Fanlar va Sertifikat).
import '../styles/imkon.css';
import { h } from '../core/dom.js';
import { ikon } from './ikon.js';
import { sekSarlavha } from './komponent.js';
import { aiPlitka } from './ai-ustoz.js';

export const FAN_IMKON = [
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

/** Sertifikat: hammasi sertifikat bazasidan (?bank=sert, qonun o'yinlari — sert.set, chempionat — sertifikat savollari). */
export const SERT_IMKON = [
  { url: '/chat/ai', nom: 'AI ustoz', ai: true, keng: true },
  { url: '/mashq/blits?bank=sert', nom: 'Blits', rasm: 'oyin/race' },
  { url: '/mashq/aqlli?bank=sert', nom: 'Xatolar ustida ishlash', rasm: 'mashq/aqlli' },
  { url: '/sertifikat/qonunlar', nom: 'Qonun o‘yinlari', rasm: 'oyin/court', keng: true },
  { url: '/mashq/duel?bank=sert', nom: 'Duel', rasm: 'muqova/b-duel' },
  { url: '/mashq/diagnostika?bank=sert', nom: 'Diagnostika', rasm: 'mashq/diagnostika' },
  { url: '/sertifikat/chempionat', nom: 'Yakshanba chempionati', rasm: 'oyin/gold' },
  { url: '/kitob/qonunchilik-1', nom: 'Qonunchilik to‘plami', rasm: 'muqova/kh' },
  { url: '/mashq/bugun', nom: 'Kunlik test', rasm: 'mashq/kun' },
  { url: '/sertifikat#s-d', nom: 'Darslik testlari', rasm: 'kampus/auditoriya' },
];

// 18.12 (Sultan 9-punkt): AI ustoz plitkasi — jonli shar + o'zi yozilayotgan savol (ui/ai-ustoz.js)
const imkon = m =>
  m.ai ? aiPlitka({ href: m.url, cls: m.keng ? '.fm__k--keng' : '' }) :
  h(
    'a.fm__k',
    { href: m.url, class: (m.keng ? 'fm__k--keng ' : '') + (m.ai ? 'fm__k--ai' : '') },
    m.rasm ? h('img', { src: '/rasm/' + m.rasm + '.webp', alt: '', loading: 'lazy', decoding: 'async' }) : h('span.fm__ai', { 'aria-hidden': 'true' }, ikon('uchqun', { o: 54 }), h('i'), h('i'), h('i')),
    h('span.fm__mt', h('strong', m.nom)),
  );

export const imkonBolim = L => h('section.fm', { 'aria-labelledby': 'imkon' }, sekSarlavha('Yana nimalar bor', { id: 'imkon' }), h('div.fm__tor', ...L.map(imkon)));
