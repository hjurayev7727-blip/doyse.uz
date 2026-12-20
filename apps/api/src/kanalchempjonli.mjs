// 20.12.2026 20:08 (Sultan: «kanalga ham chempionat boshlandi degan oraliq post yubor, siz ham ulguring degan»):
// @huquq_juraev ga poster + tugma, deploydan keyin darhol, bir marta (kv kcj_2012). 21:15 dan keyin yuborilmaydi.
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070',
  TUGASH = Date.parse('2026-12-20T16:15:00Z'),
  BELGI = 'kcj_2012';
export const KCJ_MATN =
  '🔴 <b>CHEMPIONAT BOSHLANDI!</b>\n\nYakshanba chempionati hozir jonli davom etmoqda: 45 savol, T-760 tartibida, elektron titul bilan. Bitta urinish.\n\nSiz ham ulguring — kirish <b>21:30 gacha</b> 👇';
export const KCJ_KB = {
  inline_keyboard: [[{ text: '🔴 Hozir qo‘shilish', url: 'https://t.me/doyse_uz_bot?startapp=chempionat' }]],
};

export async function kanalChempJonli(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  await enqueue(S, [
    {
      m: 'sendPhoto',
      p: {
        chat_id: KANAL,
        photo: 'https://doyse.uz/rasm/kanal/chemp-2012-poster.jpg',
        caption: KCJ_MATN,
        parse_mode: 'HTML',
        reply_markup: KCJ_KB,
        _d: 1,
      },
    },
  ]);
  return 1;
}
