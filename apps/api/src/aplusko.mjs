// 12.12 (Sultan: «A+ guruhlari va kanal ham Doyse botidan»): A+ Huquq 2-bosqichi.
// A+ worker (huquq.doyse.uz) guruh/kanal ishlarini Doyse boti nomidan bajaradi:
//   1) A+ → Doyse: service binding orqali https://ichki/tg/<metod> — so'rov Doyse tokeni (BOT_TOKEN) bilan Telegramga ketadi;
//   2) Doyse → A+: Doyse webhookiga A+ guruhlaridan kelgan yangilanishlar A+ /api/bot ga uzatiladi (env.APLUS service binding).
// Kalit: ikkala workerda ham bor A+ bot tokenidan hosila (sha256) — yangi sir kerak emas. Kalit: app_settings.doyse_guruh = '1' (bazadan, deploysiz).
// Hamjamiyat guruhi bu ko'prikdan tashqarida (uni Doyse 08.10 dan beri o'zi boshqaradi).

const enc = new TextEncoder();
export async function ichkiKalit(token) {
  token = String(token || '')
    .trim()
    .replace(/^["']|["']$/g, ''); // 12.12: sir qiymatidagi bo'shliq/qo'shtirnoq kalitni buzmasin
  if (!token) return '';
  const h = await crypto.subtle.digest('SHA-256', enc.encode('doyse-ichki:' + token));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Bot sozlamalarini o'zgartiradigan metodlar ko'prikdan o'tmaydi
const TAQIQ = /^(setWebhook|deleteWebhook|getUpdates|logOut|close|setMy|deleteMy|setChatMenuButton|getMyCommands)/;

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export async function ichki(req, env) {
  const kalit = await ichkiKalit(env.APLUS_BOT_TOKEN);
  if (!kalit || !env.BOT_TOKEN) return json({ ok: false, description: 'token yo‘q' }, 403);
  if (req.headers.get('x-ichki') !== kalit) return json({ ok: false, description: 'kalit mos emas' }, 403);
  const p = new URL(req.url).pathname;
  if (p === '/ichki/webhook') return webhookYangila(env);
  const m = p.startsWith('/ichki/tg/') ? p.slice(10) : '';
  if (!/^[A-Za-z]{3,40}$/.test(m) || TAQIQ.test(m)) return json({ ok: false, description: 'taqiq' }, 403);
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${m}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await req.text(),
  });
  return new Response(await r.text(), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

// GIPER javobini tahrirlash (edited_message) uchun Doyse webhookiga qo'shiladi — url va sir o'zgarmaydi
async function webhookYangila(env) {
  const tg = (m, b) =>
    fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${m}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(b || {}),
    }).then(r => r.json());
  const info = await tg('getWebhookInfo');
  const url = info?.result?.url;
  if (!url || !env.TG_SECRET) return json({ ok: false, description: 'webhook yo‘q' });
  const au = info.result.allowed_updates || [
    'message',
    'callback_query',
    'pre_checkout_query',
    'poll_answer',
    'chat_join_request',
  ];
  if (au.includes('edited_message')) return json({ ok: true, result: 'bor' });
  return json(await tg('setWebhook', { url, secret_token: env.TG_SECRET, allowed_updates: [...au, 'edited_message'] }));
}

// ---- Doyse → A+ ----
let kesh = { at: 0, on: false, chats: new Set() };
async function holat(env, ham) {
  if (Date.now() - kesh.at < 60_000) return kesh;
  const [s, c] = await Promise.all([
    env.DB.prepare("SELECT value FROM app_settings WHERE key = 'doyse_guruh'").first(),
    env.DB.prepare("SELECT chat_id FROM bot_chats WHERE status = 'administrator'").all(),
  ]);
  const chats = new Set((c?.results || []).map(r => Number(r.chat_id)).filter(id => id < 0 && id !== ham));
  kesh = { at: Date.now(), on: String(s?.value || '').replace(/"/g, '') === '1', chats };
  return kesh;
}

export function aplusChat(up) {
  const m = up.message || up.edited_message || up.channel_post;
  if (m?.chat) return Number(m.chat.id);
  if (up.chat_join_request) return Number(up.chat_join_request.chat?.id);
  if (up.callback_query?.message?.chat) return Number(up.callback_query.message.chat.id);
  return 0;
}

// true — yangilanish A+ ga tegishli va uzatildi (Doyse uni o'zi qayta ishlamaydi)
export async function aplusgaUzat(up, env, ctx, ham) {
  if (!env.APLUS || !up || typeof up !== 'object') return false;
  let h;
  try {
    h = await holat(env, ham);
  } catch {
    return false; // jadval yo'q (sinov) — ko'prik o'chiq
  }
  if (!h.on) return false;
  let biz = false;
  const chat = aplusChat(up);
  if (chat) biz = h.chats.has(chat);
  else if (up.poll_answer?.poll_id)
    biz = !!(await env.DB.prepare('SELECT 1 FROM group_quiz_polls WHERE poll_id = ?')
      .bind(String(up.poll_answer.poll_id))
      .first()
      .catch(() => null));
  if (!biz) return false;
  const kalit = await ichkiKalit(env.APLUS_BOT_TOKEN);
  ctx.waitUntil(
    env.APLUS.fetch('https://huquq.doyse.uz/api/bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-ichki': kalit },
      body: JSON.stringify(up),
    })
      .then(r => (r.ok ? null : console.error('aplusga', r.status)))
      .catch(e => console.error('aplusga', e?.stack || e)),
  );
  return true;
}
