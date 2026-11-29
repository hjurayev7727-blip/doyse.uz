// 08.10: «Sulton Juraev | Hamjamiyat · AI» — @huquq_klubi kanalining muhokama guruhi (4 bot to'liq admin, har biri HAMMA xabarni oladi).
// Egasining qarori (2026-10-08):
//   • qo'shilish so'rov orqali: 4 botdan birortasini boshlagan bo'lsa tasdiqlanadi (Doyse: tg_user da bo'lsa);
//   • har bot kuniga ≤1 o'z posti (Doyse: 13:00 Toshkent — jinoyat huquqidan bitta quiz-savol);
//   • bot faqat @eslatilganda yoki uning xabariga javob yozilganda gapiradi (5/foydalanuvchi, 40/chat kuniga, oshsa — jim).
// Salomlashish, spam va «avval botni boshlang» xabari — A+ boti vazifasi (bu yerda YO'Q).
// Muhim: guruhdagi oddiy xabarlar uchun D1 ga so'rov yo'q — tgWanted() (tg.mjs) ularni bazaga tegmasdan tashlaydi.
import { now, dayTK, rateOk } from './util.mjs';
import { tgApi } from './outbox.mjs';
import { QZ, CARDS } from './quiz_data.mjs';
import { JK } from './jk_data.mjs';
import { fmtSrc } from './manba.mjs';
import { escHtml } from './i18n.mjs';

export const HAM_DEFAULT = -1003651189754;
export const hamId = env => Number(env?.HAMJAMIYAT_CHAT_ID || HAM_DEFAULT);
const bot = env => String(env?.BOT_USERNAME || 'doyse_uz_bot');
export const hamLink = env => 'https://t.me/' + bot(env) + '?startapp=ham';
export const HAM_USER_LIM = 5,
  HAM_CHAT_LIM = 40,
  HAM_HOUR = 13; // 13:00 Toshkent = 08:00 UTC

// Xabar shu botga qaratilganmi: matnda @doyse_uz_bot (katta-kichik harf farqsiz) yoki bot xabariga javob
export function forMe(m, env) {
  const b = bot(env).toLowerCase(),
    text = String(m.text || m.caption || '');
  if (text.toLowerCase().includes('@' + b)) {
    const i = text.toLowerCase().indexOf('@' + b) + b.length + 1;
    if (!/\w/.test(text[i] || '')) return true; // @doyse_uz_bot2 — boshqa bot
  }
  const r = m.reply_to_message?.from;
  return !!(r && r.is_bot && String(r.username || '').toLowerCase() === b);
}

// Modda raqami: «JK 97», «97-modda», «278-4-modda», «278⁴», «ст. 97», «97 modda»
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const supOf = s => String(s || '').replace(/\d/g, d => SUP[d]);
export function articleOf(text) {
  const t = String(text || '');
  const a =
    t.match(/(\d{1,3})([⁰¹²³⁴⁵⁶⁷⁸⁹]*)(?:-(\d{1,2}))?\s*-?\s*(?:modda|moddasi|модда|статья|m\.)/i) ||
    t.match(/(?:\bJK|ЖК|\bУК|ст\.|статья|modda)\s*(\d{1,3})([⁰¹²³⁴⁵⁶⁷⁸⁹]*)(?:[-.](\d{1,2}))?/i);
  if (!a) return null;
  const k = a[1] + (a[2] || supOf(a[3]));
  if (JK[k]) return k;
  return JK[a[1]] ? a[1] : null;
}

export function hamAnswer(env, text) {
  const k = articleOf(text);
  const kb = { inline_keyboard: [[{ text: '⚖️ Doyse botini ochish', url: hamLink(env) }]] };
  if (k) {
    const [title, ex] = JK[k],
      card = CARDS.find(c => c.a === k);
    const body =
      '⚖️ <b>JK ' +
      escHtml(k) +
      '-modda. ' +
      escHtml(title) +
      '</b>\n\n' +
      escHtml(ex || '') +
      (card ? '\n\n💡 <i>' + escHtml(card.f) + '</i> — ' + escHtml(card.b.slice(0, 300)) : '') +
      '\n\n📚 Keyslar, test va tahlil — Doyse botida.';
    return { text: body, kb };
  }
  return {
    text:
      '👋 Men <b>Doyse</b> — jinoyat huquqi bo‘yicha seminar, test va keyslar boti.\n\n' +
      '• Modda raqamini yozing — qisqacha ko‘rsataman: <code>@' +
      escHtml(bot(env)) +
      ' JK 97</code>\n' +
      '• Kunlik savol, detektiv va liga — botda.\n\n' +
      'Boshqa yo‘nalishlar: sertifikat testlari — @aplushuquq_bot, ilmiy ish — @ilmiyagentbot.',
    kb,
  };
}

// Kunlik limit: cap jadvali (tg, day, n) — engage.capTake bilan bir xil atomik upsert; day = 'hm:<sana>' (oddiy kunlardan ajratilgan)
async function hamQuota(S, uid, chat) {
  const day = 'hm:' + dayTK(),
    Q =
      'INSERT INTO cap (tg, day, n) VALUES (?, ?, 1) ON CONFLICT(tg, day) DO UPDATE SET n = n + 1 WHERE n < ? RETURNING n';
  const u = await S.db.prepare(Q).bind(uid, day, HAM_USER_LIM).first();
  if (!u) return false;
  return !!(await S.db.prepare(Q).bind(chat, day, HAM_CHAT_LIM).first());
}

// Guruhdagi @eslatma / javob (tgWanted allaqachon tekshirgan: shu chat, shu botga, sender_chat emas)
export async function hamMention(S, env, m) {
  if (!rateOk('ham:' + m.from.id, 2) || !rateOk('ham:chat', 6)) return; // xotirada, bazaga tegmasdan
  if (!(await hamQuota(S, m.from.id, m.chat.id))) return; // limit — jim
  const r = hamAnswer(env, m.text || m.caption || '');
  return tgApi(env, 'sendMessage', {
    chat_id: m.chat.id,
    text: r.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true },
    ...(m.is_topic_message && m.message_thread_id ? { message_thread_id: m.message_thread_id } : {}),
    reply_markup: r.kb,
  });
}

// Qo'shilish so'rovi: tg_user da bo'lsa (Doyse botini boshlagan) — tasdiqlanadi; yo'q bo'lsa — hech narsa (boshqa botlar/A+ hal qiladi)
export async function hamJoin(S, env, jr) {
  const uid = jr.from?.id;
  if (!uid) return;
  if (!(await S.db.prepare('SELECT 1 FROM tg_user WHERE tg = ?').bind(uid).first())) return;
  return tgApi(env, 'approveChatJoinRequest', { chat_id: jr.chat.id, user_id: uid });
}

// Kunlik post: bitta savol (quiz bankidan, sana bo'yicha aniq tanlanadi). Hourly cron 13:00–16:59 Toshkent oynasida;
// kv 'ham_post_<sana>' — atomik belgi (ikki marta chiqmaydi); yuborilmasa belgi o'chiriladi va keyingi soatda qayta urinadi.
const hash = s => {
  let h = 5381;
  for (const ch of String(s)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
  return h;
};
export const hamPick = day => (QZ.length ? QZ[hash('ham' + day) % QZ.length] : null);
export async function hamDaily(S, { force = false, t = now() } = {}) {
  const env = S.env || {};
  if (!env.BOT_TOKEN) return { skip: 'notoken' };
  const h = new Date(t + 5 * 3600e3).getUTCHours();
  if (!force && (h < HAM_HOUR || h >= HAM_HOUR + 4)) return { skip: 'hour' }; // bazaga tegmasdan
  const day = dayTK(t),
    key = 'ham_post_' + day;
  if (
    !(await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(key, String(now())).run()).meta.changes
  )
    return { skip: 'done' };
  const q = hamPick(day);
  if (!q) return { skip: 'empty' };
  const idx = [0, 1, 2, 3].sort((a, b) => hash(day + a) - hash(day + b)),
    opts = idx.map(i => q.o[i]);
  const pre = '⚖️ Kun savoli · Doyse\n\n',
    src = fmtSrc(q.s, 'uz');
  let question = (pre.length + q.q.length <= 300 ? pre : '') + q.q;
  if (src && question.length + src.length + 2 <= 300) question += '\n\n' + src;
  const r = await tgApi(env, 'sendPoll', {
    chat_id: hamId(env),
    question: question.slice(0, 300),
    options: opts.map(text => ({ text: text.slice(0, 100) })),
    type: 'quiz',
    correct_option_id: idx.indexOf(0),
    explanation: (q.e || '').slice(0, 200),
    is_anonymous: true,
    reply_markup: { inline_keyboard: [[{ text: '🎯 Yana savollar — Doyse', url: hamLink(env) }]] },
  });
  if (!r?.ok) {
    await S.db.prepare('DELETE FROM kv WHERE k = ?').bind(key).run();
    return { err: r?.description || 'send' };
  }
  await S.db
    .prepare('UPDATE kv SET v = ? WHERE k = ?')
    .bind(JSON.stringify({ t: now(), q: q.id, m: r.result?.message_id || null }), key)
    .run();
  return { ok: 1, q: q.id };
}

export const ADMIN_HAM = {
  // Qo'lda: kunlik postni hozir chiqarish (soat tekshirilmaydi, lekin bugun chiqqan bo'lsa — takrorlanmaydi)
  async 'ham.post'(S) {
    return hamDaily(S, { force: true });
  },
};
