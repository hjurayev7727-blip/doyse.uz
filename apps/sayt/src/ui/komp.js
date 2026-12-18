// 19.12.2026 (Sultan: «komp versiyasi o'zi vauv bo'lishi kk», 27 karta): kompyuterga xos qismlar uchun yordamchilar.
// Faqat ≥1024 px da ishlaydi — telefon va mini app ko'rinishi o'zgarmaydi.
import { h } from '../core/dom.js';

export const komp = () => typeof matchMedia !== 'undefined' && matchMedia('(min-width: 1024px)').matches;

/** Bo'lim rangi (karta 1A): yo'lning birinchi bo'lagi → banner va urg'u rangi (CSS: [data-b]). */
export const bolimKalit = (p = typeof location !== 'undefined' ? location.pathname : '/') => (p.split('/')[1] || 'bosh').replace(/[^a-z]/g, '') || 'bosh';

/** Foiz halqasi (karta 4A, 7A, 10A): conic-gradient, ichida raqam. */
export function halqa(foiz, { o = 64, rang, matn, sinf = '' } = {}) {
  const f = Math.max(0, Math.min(100, Math.round(+foiz || 0)));
  const r = rang || (f >= 70 ? '#FFC800' : f >= 40 ? '#0F172A' : '#D6283A'); // faqat brend ranglari (Sultan 19.12)
  return h('span.kv-halqa' + (sinf ? '.' + sinf : ''), { style: { '--f': String(f), '--hr': r, '--o': o + 'px' }, role: 'img', 'aria-label': f + '%' }, h('strong', { 'data-sanoq': '' }, matn ?? f + '%'));
}

/** Ikki ustun (karta 3A): chapda asosiy, o'ngda yopishqoq yon panel. Telefonda faqat asosiy. */
export const ikkiUstun = (asosiy, yon) => (komp() && yon ? h('div.kv-ikki', h('div.kv-ikki__asosiy', ...[asosiy].flat()), h('aside.kv-yon', ...[yon].flat())) : asosiy);

/** Fan rangi (hue) — Studio Ishlarim, Darslarim, Kazuslar bir xil rangda (studiya-ish.js ham shu yerdan oladi). */
export const FAN_HUE = { jh: 6, dhn: 218, fh: 280, kh: 32, mah: 152 };
export const fanHue = f => FAN_HUE[f] ?? [...String(f || '?')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
export const darsTur = l => ((l.sg || []).some(s => s.t === 'taqdim') || /ma['’‘]?ruza/i.test(l.nm || '') ? 'maruza' : 'seminar');
/** Kompyuter muqovasi: fan rangidagi gradient, katta fan qisqartmasi va tur yorlig'i. */
export const fanMuqova = (f, tur) =>
  h('span.kv-muqova', { 'aria-hidden': 'true', dataset: { tur: tur || '' } }, h('b', (f || '?').toUpperCase()), tur && h('i', tur === 'maruza' ? 'MA’RUZA' : tur === 'seminar' ? 'SEMINAR' : tur));
/** Guruhlar uchun takrorlanmaydigan ranglar (17A). */
export const GURUH_RANG = ['#0F172A', '#D6283A', '#FFC800'];
/** Brend: fan → to'q ko'k / qizil / sariq (19.12 Sultan: «brend ranglardan chiqib ketma»). */
export const fanBrend = f => GURUH_RANG[Math.abs(fanHue(f)) % 3];
export const ustMatn = r => (r === '#FFC800' ? '#0F172A' : '#fff');
