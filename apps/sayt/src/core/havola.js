// Qisqa havolalar (15.12, Sultan): doyse.uz/sinov va t.me/doyse_uz_bot?startapp=sinov — bitta jadval, ikkala tomonga ishlaydi.
import { moslash } from './router.js';

/** Qisqa manzil → sahifa. Yangi qator qo'shilsa, sayt yo'li ham, startapp ham o'zi ishlaydi (prodda /y* band — «y» bilan boshlanmasin). */
export const QISQA = {
  '/sinov': '/sertifikat/sinov',
  '/kunlik': '/sertifikat/kunlik',
  '/xatolar': '/sertifikat/aqlli',
  '/qonunlar': '/sertifikat/qonunlar',
  '/mavzular': '/sertifikat',
  '/chempion': '/chempionat',
};
const TESKARI = Object.fromEntries(Object.entries(QISQA).map(([q, y]) => [y, q]));

/** Ulashish tugmasi chiqadigan sahifalar: har test, o'yin va dars (ishlayotgan test ekrani emas — uning tanishtiruvi ulashiladi; bo'lim boshlarida ham yo'q). */
const ULASH = /^\/(sertifikat\/(?!qonunlar).+|fanlar\/[^/]+(\/mavzu\/[^/]+)?|oyinlar\/[^/]+|oyin\/[^/]+|u\/[^/]+|duel|musobaqa|kartochka|kazus(\/.+)?|kurslar\/[^/]+(\/dars\/[^/]+)?)\/?$/;

/** Sahifaning ulashiladigan qisqa yo'li yoki null. */
export function ulashYoli(path, query = new URLSearchParams()) {
  if (/^\/dars\/urinish\//.test(path)) return query.get('d') ? '/sertifikat/dars/' + query.get('d') : null; // darslik testi — o'sha dars
  if (!ULASH.test(path)) return null;
  const yol = path.replace(/\/$/, '');
  if (yol === '/sertifikat/qonun') return query.get('id') ? '/qonun/' + encodeURIComponent(query.get('id')) : null;
  const q = new URLSearchParams([...query].filter(([k]) => ['id', 'k', 'set'].includes(k))).toString();
  return (TESKARI[yol] || yol) + (q ? '?' + q : '');
}

export const saytHavola = yol => 'https://doyse.uz' + yol;
/** startapp faqat harf, raqam, «_» va «-» oladi: «/» o'rniga «__». Sig'magan manzil (so'rovli) — sayt havolasi. */
export const botHavola = yol => (/^\/[\w/-]+$/.test(yol) && !yol.includes('__') ? 'https://t.me/doyse_uz_bot?startapp=' + yol.slice(1).replaceAll('/', '__') : saytHavola(yol));

/** Server yuborayotgan eski startapp havolalari (o'yin, seminar, duel) → sahifa. */
const ESKI = { u_: '/u/', r_: '/seminar/', duel_: '/duel/' };
/** startapp parametri → sahifa manzili; bunday sahifa bo'lmasa null (bosh sahifa ochiladi). */
export function startYoli(sp) {
  if (!/^[\w-]{1,512}$/.test(sp || '')) return null;
  const eski = !sp.includes('__') && Object.keys(ESKI).find(k => sp.startsWith(k));
  const yol = eski ? ESKI[eski] + sp.slice(eski.length) : '/' + sp.replaceAll('__', '/');
  return moslash(yol) ? yol : null;
}
