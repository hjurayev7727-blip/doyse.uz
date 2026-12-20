// 20.12.2026 (Sultan: «birinchi sotuv bugun haftalik chempionat natijalaridan keyin ochiladi»): «A+ BAHOR 2027 — sotuv ochildi» posti (Premium/VIP emas) —
// @huquq_juraev kanaliga bir marta (kv ks_sotuv_2012), 20.12 22:00 Toshkent. Rasm Gemini'da (public/rasm/kanal/bahor-sotuv-2012.jpg).
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070', // @huquq_juraev
  VAQT = Date.parse('2026-12-20T17:00:00Z'),
  TUGASH = Date.parse('2026-12-21T19:00:00Z'),
  BELGI = 'ks_sotuv_2012';

export const SO_RASM = 'https://doyse.uz/rasm/kanal/bahor-sotuv-2012.jpg';
export const SO_MATN =
  "<b>🏆 Doyse tarixidagi ilk Yakshanba chempionati natijalari e'lon qilindi!</b>\n45 ta savol. 90 daqiqa. Haqiqiy imtihon muhiti.\nG'oliblarni chin dildan tabriklayman! 🎉 Bu hali boshlanishi.\n\n<b>🚀 Va nihoyat! Doyse'da RASMAN SOTUV OCHILDI!</b>\n\n💎 PREMIUM (Sertifikat yoki Fanlar):\n• 1 oy — 14 900 so'm\n• 3 oy — 37 900 so'm\n• 1 yil — 89 900 so'm (ikkala yo'nalish ham ochiq)\n\n👑 VIP — 49 990 so'm/oy, barcha imkoniyatlar cheksiz.\n\n🎁 Yangi foydalanuvchilarga 3 kun VIP BEPUL!\n\nIchida: 40 ta imtihon varianti, 40 qonun testlari, AI ustoz, xatolar ustida ishlash, o'yinlar, duel va har yakshanba chempionat.\n\n👇 Pastdagi tugmani bosing!";
export const SO_KB = {
  inline_keyboard: [[{ text: '🎯 Testni ishlash va joy band qilish', url: 'https://doyse.uz/bahor' }]],
};

export async function kanalSotuv(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH || t < VAQT - 35 * 60e3) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  enqueue(S, [
    {
      m: 'sendPhoto',
      p: { chat_id: KANAL, photo: SO_RASM, caption: SO_MATN, parse_mode: 'HTML', reply_markup: SO_KB, _d: 1 },
      at: Math.max(VAQT, t + 5 * 60e3),
    },
  ]);
  return 1;
}
