// 20.12.2026 20:00 (Sultan: «Aplus huquq botiga ham yuborsin chempionat haqida»): A+ bot foydalanuvchilariga (Doyse talabasi
// bo'lmaganlarga) chempionat davom etmoqda xabari — A+ boti nomidan (_ab), bir marta (kv cha_aplus_2012). 21:15 dan keyin yuborilmaydi.
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const TUGASH = Date.parse('2026-12-20T16:15:00Z'),
  BELGI = 'cha_aplus_2012';
export const CHA_MATN =
  '🔴 <b>JONLI: Yakshanba chempionati davom etmoqda!</b>\n\nHuquq milliy sertifikati formatida: 45 savol, T-760 tartibida, elektron titul bilan. Bitta urinish.\n\n⏰ <b>21:30 gacha</b> ulguring — hozir kiring 👇';
export const CHA_KB = {
  inline_keyboard: [[{ text: '🏆 Chempionatga kirish', url: 'https://t.me/doyse_uz_bot?startapp=chempionat' }]],
};

export async function chempAplus(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.APLUS_BOT_TOKEN || t >= TUGASH) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  const seen = new Set(
    (await S.db.prepare("SELECT tg FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0").all()).results.map(x =>
      Number(x.tg),
    ),
  );
  const ap = (
    await S.db
      .prepare('SELECT DISTINCT telegram_id t FROM profiles WHERE bot_enabled = 1 AND telegram_id IS NOT NULL')
      .all()
  ).results
    .map(x => Number(x.t))
    .filter(x => x > 0 && !seen.has(x));
  const all = ap.map(c => ({
    m: 'sendMessage',
    p: { chat_id: c, text: CHA_MATN, parse_mode: 'HTML', reply_markup: CHA_KB, _ab: 1 },
  }));
  for (let i = 0; i < all.length; i += 1000) await enqueue(S, all.slice(i, i + 1000));
  return ap.length;
}
