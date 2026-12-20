// 20.12.2026 (Sultan: «Yakshanba chempionati haqida post chiqsin… kirganlar xotirlaymiz, kirmaganlar o'rganamiz, rasmlari bn»):
// @huquq_juraev kanaliga albom (poster + elektron titul + qoidalar) va ostidan tugmali qisqa xabar — 20.12 18:00 Toshkent, bir marta.
// Telegram albomga inline tugma qo'yib bo'lmaydi, shuning uchun tugma alohida xabarda (20 soniyadan keyin).
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070', // @huquq_juraev
  VAQT = Date.parse('2026-12-20T13:00:00Z'),
  TUGASH = Date.parse('2026-12-20T15:00:00Z'),
  BELGI = 'kc_chemp_2012',
  R = 'https://doyse.uz/rasm/kanal/';

export const KC_RASMLAR = [R + 'chemp-2012-poster.jpg', R + 'chemp-2012-titul.jpg', R + 'chemp-2012-qoida.jpg'];
export const KC_MATN =
  "<b>Bunaqasini hali hech bir Telegram ustozda ko'rmagansiz: elektron titul, imtihon bilan 1:1 🧾</b>\n\nBugungi Yakshanba chempionatida topshirishdan oldin javoblar varaqangizni xuddi imtihondagidek ko'rasiz. 21:32 da esa o'sha varaqada qaysi javob to'g'ri, qaysi xato ekani chiqadi ✅\n\nKechagi imtihonga o'zim kirdim va yo'nalishni o'z ko'zim bilan ko'rdim. Chempionat aynan o'sha yo'nalishda. Kirganlar xotirlaymiz, kirmaganlar o'rganamiz.\n\n📝 45 savol, T-760 tartibida, 90 daqiqa, bitta urinish\n🥇 Ko'p to'g'ri + tezroq = g'olib. TOP-3 ga coin va «Doyse chempioni» unvoni\n\n⏰ Bugun 20:00 da, Doyse'da. Kirish 21:30 gacha.";
export const KC_TUGMA_MATN = '🏆 Yakshanba chempionati bugun 20:00 da. Kirish shu yerda 👇';
export const KC_KB = {
  inline_keyboard: [[{ text: '🏆 Chempionatga kirish', url: 'https://t.me/doyse_uz_bot?startapp=chempionat' }]],
};

export async function kanalChemp(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH || t < VAQT - 35 * 60e3) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  const at = Math.max(VAQT, t + 5 * 60e3);
  const media = KC_RASMLAR.map((u, i) =>
    i ? { type: 'photo', media: u } : { type: 'photo', media: u, caption: KC_MATN, parse_mode: 'HTML' },
  );
  enqueue(S, [
    { m: 'sendMediaGroup', p: { chat_id: KANAL, media, _d: 1 }, at },
    { m: 'sendMessage', p: { chat_id: KANAL, text: KC_TUGMA_MATN, reply_markup: KC_KB, _d: 1 }, at: at + 20e3 },
  ]);
  return 1;
}
