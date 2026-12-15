// 14.11 (monorepo): ushlanmagan server xatosi → egasiga Telegram xabari.
// Egasi — SAYT_ADMINS dagi birinchi Telegram ID. BOT_TOKEN yo'q yoki MUTE="1" bo'lsa jim (sinovda BOT_TOKEN hech qachon yo'q).
// Bir xil xato (joy + amal + matn) 1 soatda 1 marta: D1 `kv` dagi `xt_<xesh>` qatori atomik yangilanadi —
// bir vaqtda kelgan ikki so'rovdan faqat bittasi yuboradi. Xabarda so'rov tanasi, ism, telefon, token yo'q.
// 16.12 (P4): «Xato topdingizmi?» — o'quvchi savoldagi xatoni yozadi, xabar xuddi shu egasiga boradi (xato.savol, pastda).
import { FAN_DEF } from './fan.mjs';
import { tgApi } from './outbox.mjs';
import { webWho } from './sayt.mjs';
import { rl } from './sayt4.mjs';
import { now, sha, str, webTg } from './util.mjs';

const SOAT = 3600e3;

// xato matnidagi shaxsiy ma'lumot ehtimoli: email, uzun raqamlar (telefon, karta, Telegram ID), uzun tokenlar
export const tozala = s =>
  String(s)
    .replace(/\S+@\S+\.\S+/g, '[email]')
    .replace(/[A-Za-z0-9_-]{32,}/g, '[kalit]')
    .replace(/\+?\d[\d\s-]{6,}\d/g, '[raqam]')
    .slice(0, 300);

// FNV-1a — kalit uchun qisqa xesh (kripto shart emas)
const xesh = s => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};

const egasiId = env =>
  String(env?.SAYT_ADMINS || '')
    .split(/[\s,]+/)
    .find(Boolean);

export async function xatoTg(env, joy, amal, e, t = Date.now()) {
  try {
    const egasi = egasiId(env);
    if (!egasi || !env.BOT_TOKEN || env.MUTE === '1' || !env.DB) return false;
    const m = tozala(e?.message || e),
      a = tozala(amal || '?').slice(0, 60);
    const k = 'xt_' + xesh(`${joy}|${a}|${m}`);
    const r = await env.DB.prepare(
      'INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v WHERE CAST(kv.v AS INTEGER) < ?',
    )
      .bind(k, String(t), t - SOAT)
      .run();
    if (!r.meta?.changes) return false;
    await env.DB.prepare("DELETE FROM kv WHERE k >= 'xt_' AND k < 'xt_~' AND CAST(v AS INTEGER) < ?")
      .bind(t - 864e5)
      .run(); // 1 kundan eski belgilar
    const text = `⚠️ Doyse server xatosi\nQayerda: ${joy}\nAmal: ${a}\nXato: ${m}\n(bir xil xato 1 soatda 1 marta)`;
    const res = await fetch((env.TG_API || 'https://api.telegram.org') + '/bot' + env.BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: egasi, text, disable_web_page_preview: true }),
    });
    return res.ok;
  } catch (x) {
    console.error('xatoTg', x?.stack || x);
    return false;
  }
}

const KUNLIK = 10;
const esc = s => String(s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

// kv: xsh_<tg>_<savol xeshi> = { id, fan, url, q, t, tg, ts, sent } — qator bor bo'lsa, shu savolga ikkinchi xabar qabul qilinmaydi
export const PUBLIC_XATO = {
  async 'xato.savol'(S, b) {
    const s = await webWho(S, b);
    if (!s?.tg) return { err: 'auth' };
    const t = str(b.t, 600).trim(),
      q = str(b.q, 400).trim(),
      id = str(b.id, 80).trim(),
      fan = str(b.fan, 40).trim(),
      url = /^\/(?!\/)\S*$/.test(String(b.url || '')) ? str(b.url, 200) : '/';
    if (t.length < 3) return { err: 'short' };
    if (!q && !id) return { err: 'id' };
    // nega matn bo'yicha: savol ID si har raundda boshqa bo'lishi mumkin (oyinGet savollarni aralashtiradi)
    const k = 'xsh_' + s.tg + '_' + (await sha(q || id)).slice(0, 16);
    const x = { id, fan, url, q, t, tg: s.tg, ts: now(), sent: 0 };
    const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, JSON.stringify(x)).run();
    if (!r.meta?.changes) return { ok: 1, takror: 1 };
    if (!(await rl(S, 'xsh:' + s.tg, KUNLIK, 86400))) {
      await S.del(k);
      return { err: 'limit' };
    }
    const chat = egasiId(S.env);
    if (!chat || !S.env?.BOT_TOKEN) return { ok: 1 };
    // 📨 + #u<tg>: egasi shu xabarga Reply qilsa, javob murojaat.mjs murReply orqali o'quvchiga qaytadi. Veb-hisobda (manfiy ID)
    // bunday yo'l yo'q — boshqa belgi, aks holda o'quvchi yozgan «#u123» begona odamga javob ketishiga sabab bo'lardi
    const javob = !webTg(s.tg);
    const text = [
      (javob ? '📨' : '🚩') + ' <b>Savolda xato</b> #u' + s.tg,
      esc(String(s.name || 'Foydalanuvchi').slice(0, 60)),
      fan && 'Fan: ' + esc(FAN_DEF[fan]?.n || fan),
      id && 'Savol ID: ' + esc(id),
      'Sahifa: ' + esc((S.env.APP_URL || 'https://doyse.uz') + url),
      q && '\n<b>Savol:</b> ' + esc(q),
      '\n<b>Xabar:</b> ' + esc(t),
      javob && '\n↩️ Javob berish uchun shu xabarga «Reply» qiling.',
    ]
      .filter(Boolean)
      .join('\n');
    const j = await tgApi(S.env, 'sendMessage', {
      chat_id: chat,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }).catch(() => null);
    if (j?.ok && !j.muted) await S.set(k, { ...x, sent: 1 });
    return { ok: 1 };
  },
};
