// 12.12 (Sultan, H1–H2): «Murojaat» — saytning pastki o'ng burchagidagi tugma. Avval AI ustoz (web.ai.ask) javob beradi,
// «Odamga yozish» — murojaat admin(lar)ga Telegram bot orqali boradi; admin botda shu xabarga reply qilsa, javob
// foydalanuvchining sayt oynasiga (mur.list) va Telegramiga qaytadi.
// kv mur_<tg>: [{ id, k: 'u'|'a', t, ts }] — oxirgi 60 ta xabar.
import { webWho } from './sayt.mjs';
import { adminIds, isAdminTg } from './auth.mjs';
import { tgApi } from './outbox.mjs';
import { rl } from './sayt4.mjs';
import { now, rnd, str, kvUpdate } from './util.mjs';

const KEY = tg => 'mur_' + tg;
const MARK = /#u(\d{3,15})\b/;

export const PUBLIC_MUR = {
  async 'mur.list'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    return { ok: 1, list: ((await S.get(KEY(s.tg))) || []).slice(-60) };
  },
  async 'mur.send'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const t = str(b.t, 1500).trim();
    if (t.length < 3) return { err: 'short' };
    if (!(await rl(S, 'mur:' + s.tg, 5, 3600))) return { err: 'slow' };
    const m = { id: rnd(8), k: 'u', t, ts: now() };
    await kvUpdate(S, KEY(s.tg), [], L => [...L, m].slice(-60));
    const name = String(s.name || 'Foydalanuvchi').slice(0, 60),
      text =
        '📨 Saytdan murojaat #u' +
        s.tg +
        '\n' +
        name +
        (b.yol ? ' · ' + str(b.yol, 80) : '') +
        '\n\n' +
        t +
        '\n\n↩️ Javob berish uchun shu xabarga «Reply» qiling.';
    let sent = 0;
    for (const a of adminIds(S).slice(0, 5)) {
      const r = await tgApi(S.env, 'sendMessage', { chat_id: a, text }).catch(() => null);
      if (r?.ok) sent++;
    }
    return { ok: 1, sent, list: ((await S.get(KEY(s.tg))) || []).slice(-60) };
  },
};

/** Bot webhooki (tg.mjs onPrivate): admin murojaat xabariga reply qilsa — javob foydalanuvchiga. true — ishlandi. */
export async function murReply(S, env, m) {
  const src = m.reply_to_message?.text || '';
  const hit = MARK.exec(src);
  if (!hit || !src.startsWith('📨') || !isAdminTg(S, m.from?.id)) return false;
  const tg = hit[1],
    t = str(m.text, 1500).trim();
  if (!t) return true;
  await kvUpdate(S, KEY(tg), [], L => [...L, { id: rnd(8), k: 'a', t, ts: now() }].slice(-60));
  await tgApi(env, 'sendMessage', {
    chat_id: tg,
    text: '💬 Doyse yordam xizmati:\n\n' + t + '\n\nSaytda: doyse.uz → «Murojaat» tugmasi',
  }).catch(() => 0);
  await tgApi(env, 'sendMessage', { chat_id: m.chat.id, text: '✅ Javob yuborildi (sayt + Telegram).' }).catch(() => 0);
  return true;
}
