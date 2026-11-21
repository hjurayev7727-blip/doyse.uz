// DHN guruhi: xabar ID larini saqlash, kunlik tozalash va e'lon/test yuborish.
// Telegram botlar guruh tarixini o'qiy olmaydi — o'chirish uchun message_id lar bazada turadi.
// Faqat bitta guruh (DHN). Boshqa guruhlar va Hamjamiyat bu yerga kirmaydi.
import { withFooter } from './footer.mjs';
const escT = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const DHN_CHAT_ID = -1004333402453; // «Davlat va huquq nazariyasi» (@DHN_CSU)
export const PURGE_CRON = '0 18 * * *'; // 18:00 UTC = 23:00 Toshkent
const DAY = 24 * 3600;
const CHUNK = 20; // bir vaqtda nechta deleteMessage

// 18.10 (12-poll): talaba xabarlari tozalanmaydi — webhookdan faqat texnik xabarlar (kirdi/chiqdi, nom/rasm, pin, bot buyruqlari) yoziladi
const TECH = [
  'new_chat_members',
  'left_chat_member',
  'new_chat_title',
  'new_chat_photo',
  'delete_chat_photo',
  'pinned_message',
  'migrate_from_chat_id',
  'video_chat_started',
  'video_chat_ended',
];
export const isTechMsg = m =>
  !!m && (TECH.some(k => m[k] !== undefined) || /^\/[a-z_]+(@\w+)?(\s|$)/i.test(String(m.text || '')));

// Webhook va outbox dan chaqiriladi. Boshqa chat bo'lsa hech narsa yozmaydi.
export async function logDhnMsg(db, chat, mid, ts) {
  if (Number(chat) !== DHN_CHAT_ID || !mid || !db) return;
  await db.prepare('INSERT OR IGNORE INTO tg_msg (chat, mid, ts) VALUES (?, ?, ?)').bind(DHN_CHAT_ID, mid, ts).run();
}

// deps: { db, tgApi(method, params) -> {ok, error_code?, description?}, now }
// 24 soatdan eski xabarlarni o'chiradi. Telegram o'chira olmagan (48 soatdan eski, topilmadi) qatorlar ham baribir jadvaldan olinadi.
export async function purgeDhn(deps) {
  const cutoff = deps.now - DAY;
  const { results } = await deps.db
    .prepare('SELECT mid FROM tg_msg WHERE chat = ? AND ts < ? ORDER BY mid LIMIT 1000')
    .bind(DHN_CHAT_ID, cutoff)
    .all();
  let deleted = 0,
    failed = 0;
  for (let i = 0; i < results.length; i += CHUNK) {
    const part = results.slice(i, i + CHUNK);
    const res = await Promise.all(
      part.map(r => deps.tgApi('deleteMessage', { chat_id: DHN_CHAT_ID, message_id: r.mid })),
    );
    for (let j = 0; j < part.length; j++) {
      if (res[j].ok) deleted++;
      else failed++;
      await deps.db.prepare('DELETE FROM tg_msg WHERE chat = ? AND mid = ?').bind(DHN_CHAT_ID, part[j].mid).run();
    }
  }
  return { deleted, failed, left: results.length === 1000 };
}

// e'lon: kind = 'text' | 'quiz' | 'link'. Bot nomidan. Yuborilgan xabar keyin tozalanadi.
export async function sendDhn(deps, body) {
  let res;
  if (body.kind === 'quiz') {
    const opts = Array.isArray(body.options) ? body.options.map(String) : [];
    if (!body.question || opts.length < 2 || opts.length > 10)
      return { ok: false, description: 'quiz: savol va 2–10 variant kerak' };
    res = await deps.tgApi('sendPoll', {
      chat_id: DHN_CHAT_ID,
      question: String(body.question).slice(0, 300),
      options: opts,
      type: 'quiz',
      correct_option_id: Number(body.correct ?? 0),
      is_anonymous: true,
      ...(body.explanation ? { explanation: String(body.explanation).slice(0, 200) } : {}),
    });
  } else {
    const text = body.kind === 'link' ? `${body.text || ''}\n${body.url || ''}`.trim() : String(body.text || '');
    if (!text) return { ok: false, description: "matn bo'sh" };
    // 21.10: oddiy matn ekranlanib HTML ga o'tadi — oxiriga havolalar qatori (animatsiyali logolar) qo'shiladi
    res = await deps.tgApi('sendMessage', {
      chat_id: DHN_CHAT_ID,
      text: withFooter(escT(text)),
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...(body.kb ? { reply_markup: body.kb } : {}),
    }); // kb — inline tugma (18.10)
  }
  if (res.ok && res.result?.message_id && !body.keep)
    await logDhnMsg(deps.db, DHN_CHAT_ID, res.result.message_id, deps.now); // keep:1 — kunlik savol/natija postlari: 23:00 tozalashdan chiqarilgan (13.10 poll)
  return res;
}

// v34: tasdiqlangan DHN posti — deploydan keyingi birinchi so'rovda BIR MARTA (kv dhn_post_v34 atomik belgi)
const DHN_POST_V34 = [
  '🤖 Assalomu alaykum, DHN guruhining bot-nazoratchisi bu!',
  '',
  'Bu guruh mening nazoratim ostida. Shu sababli:',
  "— Keraksiz material va ma'lumot tashlamang.",
  "— Begonalarga bu yerda joy yo'q. 😎",
  "— Xabarlar faqat dars, mavzu va savollar haqida bo'lsin.",
  '',
  'Texnik savollar uchun menga shaxsiy xabar yozing. Guruhni tartibda saqlaymiz! 📚',
].join('\n');

export async function dhnPostOnce(deps) {
  const r = await deps.db
    .prepare("INSERT INTO kv (k, v) VALUES ('dhn_post_v34', ?) ON CONFLICT(k) DO NOTHING")
    .bind(String(deps.now))
    .run();
  if (!r?.meta?.changes) return null; // allaqachon yuborilgan
  const res = await sendDhn(deps, { kind: 'text', text: DHN_POST_V34 });
  await deps.db
    .prepare("UPDATE kv SET v = ? WHERE k = 'dhn_post_v34'")
    .bind(
      JSON.stringify({
        t: deps.now,
        ok: !!res.ok,
        mid: res.result?.message_id || 0,
        err: res.ok ? '' : String(res.description || ''),
      }),
    )
    .run();
  return res;
}

// v35 (12.10): Telegram ismi to'liq bo'lmaganlar — ogohlantirish (bir marta) va 12:00 da chiqarish (kick, ban emas)
import { KICK, WARN } from './dhn_names_data.mjs';
export const KICK_CRON = '0 7 * * *'; // 07:00 UTC = 12:00 Toshkent
export const KICK_DAY = '2026-10-12'; // faqat shu kuni ishlaydi

// to'liq ism: kamida 2 ta so'z, har birida ≥2 harf (lotin/kirill farqi yo'q; bezakli shrift NFKC bilan oddiy harfga aylanadi)
export const isFullName = s =>
  String(s || '')
    .normalize('NFKC')
    .split(/[\s|.~_,]+/)
    .filter(w => (w.match(/\p{L}/gu) || []).length >= 2).length >= 2;
const norm = s =>
  String(s || '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim();

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ment = ([id, n]) => `<a href="tg://user?id=${id}">${esc(n || "a'zo")}</a>`;
function chunks(head, lines) {
  const out = [];
  let cur = head;
  for (const l of lines) {
    if ((cur + '\n' + l).length > 3800) {
      out.push(cur);
      cur = l;
    } else cur += '\n' + l;
  }
  out.push(cur);
  return out;
}
export function warnTexts() {
  const intro = [
    '🤖 <b>Diqqat, DHN guruhi! Bot-nazoratchi gapiryapti.</b>',
    '',
    "Bugun soat <b>12:00</b> da Telegram'da ismi va familiyasi to'liq yozilmagan a'zolar guruhdan chiqariladi. Bu talab hammaga majburiy.",
    '',
    'Nima qilish kerak: Telegram → Sozlamalar → «Ism» va «Familiya» maydonlariga haqiqiy ism-familiyangizni yozing. Masalan: <i>Aliyev Jasur</i>. Taxallus, belgi va emoji hisobga olinmaydi.',
    '',
    "12:00 da har biringizni qayta tekshiraman. Ismini to'g'irlaganlar guruhda qoladi. Chiqarilganlar ismini to'g'irlab, havola orqali qaytishi mumkin. ⏰",
  ].join('\n');
  return [
    intro,
    ...chunks(
      "📋 <b>12:00 gacha ismini to'g'irlashi kerak bo'lganlar:</b>",
      KICK.map((m, i) => `${i + 1}. ${ment(m)}`),
    ),
    ...chunks(
      "⚠️ <b>Sizning ismingiz haqiqiy ism-familiyaga o'xshamayapti. 12:00 gacha o'zgartirmasangiz, siz ham chiqarilasiz:</b>",
      WARN.map((m, i) => `${i + 1}. ${ment(m)}`),
    ),
  ];
}

export async function warnOnce(deps) {
  const r = await deps.db
    .prepare("INSERT INTO kv (k, v) VALUES ('dhn_warn_v35', ?) ON CONFLICT(k) DO NOTHING")
    .bind(String(deps.now))
    .run();
  if (!r?.meta?.changes) return null;
  const mids = [],
    errs = [];
  for (const text of warnTexts()) {
    const res = await deps.tgApi('sendMessage', {
      chat_id: DHN_CHAT_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    if (res.ok) {
      mids.push(res.result.message_id);
      await logDhnMsg(deps.db, DHN_CHAT_ID, res.result.message_id, deps.now);
    } else errs.push(String(res.description || res.error_code));
  }
  await deps.db
    .prepare("UPDATE kv SET v = ? WHERE k = 'dhn_warn_v35'")
    .bind(JSON.stringify({ t: deps.now, mids, errs }))
    .run();
  return { mids, errs };
}

// deps: { db, tgApi, now, day } — day: Toshkent sanasi 'YYYY-MM-DD'
// KICK: ism to'liq bo'lmasa chiqariladi. WARN: ism o'zgarmagan bo'lsa chiqariladi.
export async function kickJob(deps) {
  if (deps.day !== KICK_DAY) return null;
  const r = await deps.db
    .prepare("INSERT INTO kv (k, v) VALUES ('dhn_kick_v35', ?) ON CONFLICT(k) DO NOTHING")
    .bind(String(deps.now))
    .run();
  if (!r?.meta?.changes) return null;
  const kicked = [],
    kept = [],
    gone = [],
    errs = [];
  const all = [...KICK.map(m => [...m, 'k']), ...WARN.map(m => [...m, 'w'])];
  for (const [id, shown, kind] of all) {
    const cm = await deps.tgApi('getChatMember', { chat_id: DHN_CHAT_ID, user_id: id });
    if (!cm.ok) {
      errs.push([id, String(cm.description || '')]);
      continue;
    }
    const st = cm.result.status,
      u = cm.result.user || {};
    if (st === 'left' || st === 'kicked') {
      gone.push(id);
      continue;
    }
    if (st === 'creator' || st === 'administrator' || u.is_bot) {
      kept.push(id);
      continue;
    }
    const cur = `${u.first_name || ''} ${u.last_name || ''}`;
    const out = kind === 'k' ? !isFullName(cur) : norm(cur) === norm(shown);
    if (!out) {
      kept.push(id);
      continue;
    }
    const b = await deps.tgApi('banChatMember', { chat_id: DHN_CHAT_ID, user_id: id, until_date: deps.now + 60 });
    if (!b.ok) {
      errs.push([id, String(b.description || '')]);
      continue;
    }
    await deps.tgApi('unbanChatMember', { chat_id: DHN_CHAT_ID, user_id: id, only_if_banned: true }); // kick: qayta qo'shila oladi
    kicked.push([id, shown]);
  }
  const rep = { t: deps.now, kicked: kicked.length, kept: kept.length, gone: gone.length, errs, list: kicked };
  await deps.db.prepare("UPDATE kv SET v = ? WHERE k = 'dhn_kick_v35'").bind(JSON.stringify(rep)).run();
  return rep;
}

// v36 (12.10): bir martalik tozalash — Telegram Web'dan olingan ID lar (egasi va ustoz Abdurahmon aka media xabarlari kirmaydi)
const DEL_V36 = [
  283, 286, 287, 288, 294, 296, 297, 299, 300, 301, 302, 303, 304, 307, 312, 316, 331, 342, 343, 346, 348, 349, 350,
  351, 352, 353, 354, 356, 358, 359, 360, 472, 473, 483, 485, 486, 487, 488, 489, 490, 491, 492, 493, 495,
];
export async function deleteOnce(deps) {
  const r = await deps.db
    .prepare("INSERT INTO kv (k, v) VALUES ('dhn_del_v36', ?) ON CONFLICT(k) DO NOTHING")
    .bind(String(deps.now))
    .run();
  if (!r?.meta?.changes) return null;
  let ok = 0;
  const fail = [];
  for (const mid of DEL_V36) {
    const res = await deps.tgApi('deleteMessage', { chat_id: DHN_CHAT_ID, message_id: mid });
    if (res.ok) ok++;
    else fail.push([mid, String(res.description || '').slice(0, 60)]);
    await deps.db.prepare('DELETE FROM tg_msg WHERE chat = ? AND mid = ?').bind(DHN_CHAT_ID, mid).run();
  }
  await deps.db
    .prepare("UPDATE kv SET v = ? WHERE k = 'dhn_del_v36'")
    .bind(JSON.stringify({ t: deps.now, ok, fail }))
    .run();
  return { ok, fail };
}

// v37 (12.10): chiqarish natijasi e'loni — tasdiqlangan matn, bir marta (kv dhn_ann_v37)
const ANN_V37 = [
  'Hurmatli talabalar!',
  '',
  "Ogohlantirishga qaramay, Telegram'dagi ismini haqiqiy ism-familiyaga o'zgartirmagan 64 nafar a'zo guruhdan chiqarildi.",
  '',
  "Ismini to'g'irlaganlar @DHN_CSU havolasi orqali guruhga qayta qo'shilishi mumkin.",
  '',
  "Talabni o'z vaqtida bajargan barchangizga rahmat. O'zaro hurmat va tartib — bilim olishning birinchi sharti. Bundan buyon guruhda faqat dars, mavzu va savollarga oid xabarlar yoziladi.",
].join('\n');
export async function annOnce(deps) {
  const r = await deps.db
    .prepare("INSERT INTO kv (k, v) VALUES ('dhn_ann_v37', ?) ON CONFLICT(k) DO NOTHING")
    .bind(String(deps.now))
    .run();
  if (!r?.meta?.changes) return null;
  const res = await sendDhn(deps, { kind: 'text', text: ANN_V37 });
  await deps.db
    .prepare("UPDATE kv SET v = ? WHERE k = 'dhn_ann_v37'")
    .bind(
      JSON.stringify({
        t: deps.now,
        ok: !!res.ok,
        mid: res.result?.message_id || 0,
        err: res.ok ? '' : String(res.description || ''),
      }),
    )
    .run();
  return res;
}
