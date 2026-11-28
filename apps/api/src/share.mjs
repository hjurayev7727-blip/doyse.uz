// v30 (10.10, A+ dan ko'chirish poll «Ulashish»): natija kartochkasini Telegram'da ulashish va Story.
// Rasm mijozda (canvas) chiziladi → 'shr.put' bilan kv img_<id> ga (7 kun) → GET /api/img/<id>.jpg orqali Telegram'ga beriladi.
// 'shr.prep' — Bot API savePreparedInlineMessage: rasm + izoh + tugma (t.me/<bot>?startapp=ref_<kod> — do'stga −30%, engage.refRegister);
// mijoz WebApp.shareMessage(id) bilan yuboradi; Story — WebApp.shareToStory(url) (mijozda).
import { now, rnd, rateOk } from './util.mjs';
import { fileKind } from './taqdim.mjs';
import { whoAuth } from './premium.mjs';
import { tgApi } from './outbox.mjs';
import { refCode, botName } from './engage.mjs';

const MAX_B64 = 700000,
  TTL = 7 * 864e5;
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const base = env => env.APP_URL || 'https://doyse.uz';
async function tgOf(S, pk) {
  const r = await S.db.prepare("SELECT tg FROM tgu WHERE pk = ? AND r = 's' LIMIT 1").bind(pk).first();
  return r?.tg || Number(await S.get('pkt_' + pk)) || 0;
}

export const PUBLIC_SHARE = {
  async 'shr.put'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('shr:' + w.pk, 12)) return { err: 'slow' };
    const m = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img || ''));
    if (!m || m[2].length > MAX_B64) return { err: 'img' };
    // 28.11 audit: tur mijoz yozgan prefiksdan emas, fayl imzosidan (fileKind)
    const k = fileKind(Uint8Array.from(atob(m[2].slice(0, 32)), c => c.charCodeAt(0)));
    if (k !== (m[1] === 'png' ? 'png' : 'jpg')) return { err: 'img' };
    const id = rnd(12, 'abcdefghijkmnpqrstuvwxyz23456789');
    await S.set('img_' + id, { t: now(), ct: 'image/' + m[1], b: m[2], pk: w.pk });
    return { ok: 1, id, url: base(S.env || {}) + '/api/img/' + id + (m[1] === 'png' ? '.png' : '.jpg') };
  },
  async 'shr.prep'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const id = String(b.id || '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12),
      im = id && (await S.get('img_' + id));
    if (!im || im.pk !== w.pk) return { err: 'img' };
    const tg = await tgOf(S, w.pk);
    if (!tg || !S.env?.BOT_TOKEN) return { err: 'nobot' };
    const url = base(S.env) + '/api/img/' + id + (im.ct === 'image/png' ? '.png' : '.jpg'),
      link = 'https://t.me/' + botName(S.env) + '?startapp=ref_' + refCode(tg);
    const result = {
      type: 'photo',
      id: 's' + id,
      photo_url: url,
      thumbnail_url: url,
      caption: esc(String(b.cap || '').slice(0, 600)),
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: [[{ text: String(b.btn || '⚡ Men ham yechaman').slice(0, 40), url: link }]] },
    };
    try {
      const r = await tgApi(S.env, 'savePreparedInlineMessage', {
        user_id: tg,
        result,
        allow_user_chats: true,
        allow_group_chats: true,
        allow_channel_chats: false,
        allow_bot_chats: false,
      });
      if (r?.ok && r.result?.id) return { ok: 1, pid: r.result.id, url, link };
      return { ok: 1, pid: null, url, link, why: r?.description || '' };
    } catch (e) {
      return { ok: 1, pid: null, url, link };
    }
  },
};
// GET /api/img/<id>.jpg — Telegram (va Story) rasmni shu yerdan oladi
export async function shareImg(S, path) {
  const m = /^\/api\/img\/([a-z0-9]{6,12})\.(jpg|png)$/.exec(path);
  if (!m) return null;
  const im = await S.get('img_' + m[1]);
  if (!im || now() - im.t > TTL) return new Response('nf', { status: 404 });
  const bin = Uint8Array.from(atob(im.b), c => c.charCodeAt(0));
  return new Response(bin, {
    headers: {
      'Content-Type': im.ct,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=604800',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
