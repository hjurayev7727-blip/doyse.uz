// Bot xabarlari me'yori (16.11, egasi qarori 6): DOYSE + A+ birga bir odamga kuniga JAMI 3 ta (Toshkent kuni);
// seminar, to'lov va guruh ishi — chegaradan tashqari; 22:00–08:00 (Toshkent) qolganlari yuborilmaydi.
// Hisob — mavjud `cap` jadvalida (tg, day = 'x:<kun>'): yangi jadval kerak emas. A+ bot ko'prik orqali (apbridge `ap.cap`) shu funksiyani chaqiradi.
import { now, dayTK } from './util.mjs';

export const XCAP = 3;
export const XFREE = new Set(['seminar', 'pay', 'group']);
export const quietTK = (t = now()) => {
  const h = new Date(t + 5 * 3600e3).getUTCHours();
  return h < 8 || h >= 22;
};

// kind: seminar | pay | group — doim true; promo — faqat bugun hali xabar olmaganga (reklama boshqa xabarni siqib chiqarmaydi); qolgani — umumiy 3 ta
export async function capTakeTg(S, tg, kind = 'norm', t = now()) {
  if (XFREE.has(kind)) return true;
  tg = Number(tg);
  if (!Number.isSafeInteger(tg) || tg <= 0 || quietTK(t)) return false;
  const r = await S.db
    .prepare(
      'INSERT INTO cap (tg, day, n) VALUES (?1, ?2, 1) ON CONFLICT(tg, day) DO UPDATE SET n = n + 1 WHERE n < ?3 RETURNING n',
    )
    .bind(tg, 'x:' + dayTK(t), kind === 'promo' ? 1 : XCAP)
    .first();
  return !!r;
}
// Istisno xabar (seminar/to'lov/guruh) tunda ham boradi, lekin ovozsiz
export const silentAt = (t = now()) => (quietTK(t) ? { disable_notification: true } : {});
