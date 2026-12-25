// 25.12.2026 (Sultan: «Botlardan ham instagramda kuzatib boring va bonuslarga ega chiqing degan xabarlar yubor»):
// @doyse_uz_bot foydalanuvchilariga BIR MARTA. 25.12 22:18 Toshkent Sultan: «deploy qil, botdan ham hozir yubor» — deploydan
// keyin darhol (birinchi so'rov yoki cron), jim soat bo'lgani uchun ovozsiz (disable_notification). Matn — «har kuni»siz.
// Takror yo'q: kv belgisi (IX_BELGI). Hisobot — kv IX_BELGI + '_rep'.
import { enqueue } from './outbox.mjs';
import { now, miniUrl } from './util.mjs';
import { INSTAGRAM_URL } from './botmenyu.mjs';

export const IX = {
  dan: Date.parse('2026-12-25T17:00:00Z'),
  gacha: Date.parse('2026-12-26T06:00:00Z'), // shu oraliqdan keyin boshlanmaydi
};
export const IX_BELGI = 'bx_insta_2512';
export const IX_MATN =
  '📸 <b>Doyse endi Instagramda!</b>\n\n' +
  'Huquqdan qisqa videodarslar, imtihon sirlari va test tahlillari.\n\n' +
  'Kuzatib boring va <b>+3 kun Premium</b> bonusini bepul oling 🎁';
export const ixKb = env => ({
  inline_keyboard: [
    [{ text: '📸 Instagramda kuzatish', url: INSTAGRAM_URL }],
    [{ text: '🎁 Bonusni olish', web_app: { url: miniUrl(env, '/instagram') } }],
  ],
});

export async function botInsta(S, t = now()) {
  const env = S.env || {};
  if (env.APP_URL !== 'https://doyse.uz' || !env.OUTBOX || !env.BOT_TOKEN) return null;
  if (t >= IX.gacha || t < IX.dan) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(IX_BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  const { results } = await S.db.prepare('SELECT tg FROM tg_user WHERE blocked = 0').all();
  const kb = ixKb(env);
  const items = results.map(u => ({
    m: 'sendMessage',
    p: {
      chat_id: u.tg,
      text: IX_MATN,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      disable_notification: true,
      reply_markup: kb,
    },
  }));
  if (items.length) await enqueue(S, items);
  await S.set(IX_BELGI + '_rep', { t, all: results.length, navbat: items.length });
  return items.length;
}
