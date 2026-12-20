// 20.12.2026 (Sultan: «har safar linkni bosib kirsam qayta test ishlatib qayta ro'yxatdan o'tishimni so'rayapti»): kanaldagi BAHOR posti (876)
// tugmasi doyse.uz/bahor edi — Telegram ichki brauzerida ochiladi, kirish eslanmaydi. Mini App deep link ga almashtiriladi (bir marta, kv kt_876).
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070',
  XABAR = 876,
  TUGASH = Date.parse('2026-12-21T19:00:00Z'),
  BELGI = 'kt_876';

export const KT_KB = {
  inline_keyboard: [
    [{ text: '🎯 Testni ishlash va joy band qilish', url: 'https://t.me/doyse_uz_bot?startapp=bahor' }],
  ],
};

export async function kanalTugma(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  enqueue(S, [
    { m: 'editMessageReplyMarkup', p: { chat_id: KANAL, message_id: XABAR, reply_markup: KT_KB, _d: 1 }, at: t },
  ]);
  return 1;
}
