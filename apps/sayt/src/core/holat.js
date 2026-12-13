// 13.12 (D1 limiti): ping har 3 daqiqada (avval 90 s); onlayn oynasi serverda 5 daqiqa.
// 12.12 (Sultan, Z13): «kim nima qilyapti» — kirgan foydalanuvchi holatini serverga bildiradi (ij.ping).
// Faqat holat kodi yuboriladi (qaysi bo'limda), sahifa manzili emas. «Holatimni yashirish» — localStorage dy_holat=0.
import { api } from './api.js';
import { S, kirganmi } from './sessiya.js';

const KOD = [
  [/^\/imtihon/, 'test'],
  [/^\/(dars\/urinish|mashq)/, 'test'],
  [/^\/sertifikat/, 'sert'],
  [/^\/duel/, 'duel'],
  [/^\/(oyinlar|oyin|jonli)/, 'oyin'],
  [/^\/(dars|seminar|sinf)/, 'dars'],
  [/^\/fan/, 'fan'],
  [/^\/kurs/, 'kurs'],
  [/^\/kitob/, 'kitob'],
  [/^\/studiya/, 'studiya'],
  [/^\/chat/, 'chat'],
];
export const holatKodi = yol => (KOD.find(([r]) => r.test(yol)) || [0, 'sayt'])[1];
export const holatYashirin = () => localStorage.getItem('dy_holat') === '0';
let oxirgi = '',
  vaqt = 0,
  taymer = 0;
export function holatPing(yol = location.pathname, majbur = false) {
  if (!kirganmi() || document.visibilityState !== 'visible') return;
  const d = holatKodi(yol),
    h = holatYashirin() ? 0 : 1,
    k = d + h;
  if (!majbur && k === oxirgi && Date.now() - vaqt < 175e3) return;
  oxirgi = k;
  vaqt = Date.now();
  api('ij.ping', { stok: S.stok, d, h }).catch(() => {});
  if (!taymer) {
    taymer = setInterval(() => holatPing(location.pathname), 180e3);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && holatPing(location.pathname));
  }
}
