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
  "🏆 Bugungi ilk Doyse Yakshanba chempionati g'oliblari va barcha qatnashchilarni tabriklayman!\n\n<b>🔥 A+ BAHOR 2027 — SOTUV OCHILDI!</b>\n13-mart imtihoniga tayyorgarlikni bugundan boshlaymiz.\n\n📌 Tizim oddiy, nazorat qat'iy:\n• Har kuni 30 daqiqa tayyorgarlik\n• Har kuni Standart 20 yoki Turbo 40 savollik test\n• Yakshanba — 45 savollik imtihon sinovi\n• Haftasiga 2 ta jonli ma'ruza — shaxsan men bilan\n• Har kuni 21:00 da nazorat\nBarchasi Doyse ichida, bitta community'da 🚀\n\n💰 Asoschi narxi: oyiga 69 000 so'm (keyin 99 000). Faqat birinchi 100 kishiga!\n🎯 Imtihongacha to'liq paket — 179 000 so'm.\n\nAvval 5 daqiqalik bepul test: sertifikatdan necha ball olasiz?\n👇 Pastdagi tugma orqali testni ishlab, joyingizni band qiling!";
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
