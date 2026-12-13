// v10: Telegram bot (webhook POST /api/tg) + Mini App autentifikatsiyasi + xabarnomalar.
// Talaba ro'yxatdan o'tishi: til -> telefon (kontakt tugmasi, faqat o'ziniki) -> guruh -> familiya-ism
//   -> (o'xshash ism bo'lsa tanlash) -> PIN (mavjud profil PIN bilan himoyalangan bo'lsa — tekshiriladi, yo'q bo'lsa — yangi).
// O'qituvchi: shtabda olingan bir martalik kod (t.me/<bot>?start=t_<KOD>) bilan ulanadi (r = 't').
// Muhit: BOT_TOKEN, TG_SECRET (secret), BOT_USERNAME, APP_URL (vars), TG_API (faqat test uchun).
import { murReply } from './murojaat.mjs';
import { DHN_CHAT_ID, isTechMsg, logDhnMsg, sendDhn } from './tgmsg.mjs';
import { hubLater, hubResolve } from './people.mjs';
import { arenaOfGr, isArenaGr } from './arena.mjs';
import { now, sha, rnd, str, strML, studentName, cleanName, rateOk, dayTK, miniUrl, safeEq } from './util.mjs';
import { ustAdd } from './sinf.mjs';
import { GROUPS, isGroup, loadGroups } from './game.mjs';
import { hamId, forMe, hamMention, hamJoin } from './hamjamiyat.mjs'; // 08.10: Hamjamiyat guruhi
import { aplusgaUzat } from './aplusko.mjs'; // 12.12: A+ → Doyse 2-bosqich
import { canonName, translit, similarInGroup, simKey } from './names.mjs';
import { progState, pinCheck, progCreate, groupCfg } from './group.mjs';
import { t, LANGS, escHtml } from './i18n.mjs';
import { tgApi, enqueue, REPLY } from './outbox.mjs';
import { stokDropFor } from './stok.mjs';
import { webLoginConfirm, webLoginInfo, webLoginOnce } from './sayt.mjs';
import { aplusAdopt } from './apbor.mjs';
import {
  enrollments,
  enrollForRoom,
  fanOf,
  memEnsure,
  fanEnsure,
  useEnroll,
  FAN_DEF,
  fanList,
  webJoin,
} from './fan.mjs';
import { memSet, memPatch, contentGr, isHome, homeFan, newPk, legacyGr } from './mem.mjs';
import { fioReg, nameOfTg } from './fio.mjs';
import { issueToken, pwGen, siteAdmin, isAdminTg, adminRows } from './auth.mjs';
import { mnomOf } from './game.mjs';
import { starsPreCheckout, starsPaid, premiumOf } from './premium.mjs';
import {
  soddaOn,
  soddaMatn,
  soddaKb,
  buyruqlarQoy,
  kitobMsg,
  kitobTolov,
  yordamMsg,
  yordamJavob,
} from './botmenyu.mjs'; // 13.12: sodda bot
import { payCardMsg, payPaymeMsg, payStarsMsg, payReceipt, teacherDecide } from './grow.mjs';
import { onPollAnswer, quizMore, refRegister, setResume, topWeek } from './engage.mjs';
import { detStart, detList, detClue, detAccuse } from './detective.mjs';
import { seriesCb } from './series.mjs';
import { tSeminarCmd, tSeminarCb, tReportCmd, myGroups } from './teacher.mjs'; // v16: o'qituvchi — /seminar, /hisobot
import { ev } from './ph.mjs'; // 14.10: PostHog (serverdan)
const ROLE = { s: 'student', w: 'teacher', t: 'admin' };

const OPTS = ['live', 'res', 'liga', 'mis', 'quiz', 'rem', 'promo'];
const OPT0 = { live: 1, res: 1, liga: 1, mis: 1, quiz: 1, rem: 1, promo: 1 };
const optOf = u => {
  try {
    return { ...OPT0, ...JSON.parse(u.opt || '{}') };
  } catch {
    return { ...OPT0 };
  }
};
const tmpOf = u => {
  try {
    return JSON.parse(u.tmp || '{}') || {};
  } catch {
    return {};
  }
};
const appUrl = (env, room) => miniUrl(env, room ? '?room=' + room : '');
const mname = (mid, L = 'uz') => mnomOf(mid, L);
// 12.12: A+ Huquq botidan o'tganlarga salom (start=aplus)
export const APLUS_SALOM =
  '👋 <b>Xush kelibsiz! A+ Huquq endi Doyse’da.</b>\n\n' +
  'Natijalaringiz, Premium, coin va A+ guruhingiz joyida — hammasi shu yerda davom etadi.\n' +
  'Eslatmalar, kunlik vazifa va yangiliklar endi shu botdan keladi.\n\n' +
  'Pastdagi tugmani bosing 👇';

// 10.11 (poll): ustoz/admin ham o'quvchi — mashq, seriya, Premium; rol o'zgarmaydi ('w' — kiritilmaydi)
export const learner = u => !!u && u.st === 'ok' && ['s', 't', 'w'].includes(u.r); // 14.11 (8-poll): hamma rol fanlarda mashq qiladi (Creator ham)
export async function getUser(S, tg) {
  return S.db.prepare('SELECT * FROM tg_user WHERE tg = ?').bind(tg).first();
}
export async function saveUser(S, u) {
  await S.db
    .prepare(`INSERT INTO tg_user (tg, r, lang, phone, gr, name, pk, st, tmp, opt, ts, seen, blocked) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 0)
    ON CONFLICT(tg) DO UPDATE SET r = ?2, lang = ?3, phone = ?4, gr = ?5, name = ?6, pk = ?7, st = ?8, tmp = ?9, opt = ?10, ts = ?11, seen = ?12, blocked = 0`)
    .bind(
      u.tg,
      u.r || 's',
      u.lang || 'uz',
      u.phone || null,
      u.gr || null,
      u.name || null,
      u.pk || null,
      u.st || null,
      u.tmp || null,
      u.opt || null,
      u.ts || now(),
      now(),
    )
    .run();
}

// ---------- klaviaturalar ----------
const shtabUrl = env => (env.APP_URL || 'https://doyse.uz') + '/shtab';
const panelUrl = env => (env.APP_URL || 'https://doyse.uz') + '/panel'; // v22: telefon paneli (keng ekranda o'zi shtabga o'tkazmaydi — paneldan «🖥 Keng shtab»)
const T_SEM = '🎓 Seminar',
  T_REP = '📋 Bugungi hisobot'; // v16: o'qituvchi tugmalari (faqat r = 't')
const T_INV = '🔗 Taklif havolasi',
  T_HLP = '❓ Yo‘riqnoma'; // 06.10
// 09.10 (QARORLAR-SODDA #8): xodimga klaviatura yo'q — faqat menyudagi «Doyse» tugmasi va xabar ichidagi tugma; 16.11: ikkalasi ham Mini App (miniUrl)
// v30: ro'yxat ilova ichida — bitta web_app tugma (Mini App to'g'ridan)
// 14.10: «🕵️ Detektiv» o'rniga — Kunlik serial «NurPay ishi» (Mini App, Bosh sahifadagi serial kartasi)
const serGo = (env, chat, u) =>
  say(
    env,
    chat,
    '📺 <b>Kunlik serial · NurPay ishi</b>\n\nHar kuni yangi qism: tergov hikoyasi va 3 savol. Ilovaning Bosh sahifasida.',
    { inline_keyboard: [[{ text: '📺 Serialni ochish', web_app: { url: appUrl(env) } }]] },
  );
const appKb = (env, L) => ({ inline_keyboard: [[{ text: t(L, 'btnStart'), web_app: { url: appUrl(env) } }]] });
const teacherKb = env => ({ inline_keyboard: [[{ text: '📲 Doyse', web_app: { url: appUrl(env) } }]] }); // 16.11: ustoz ham Mini App'da talabadek; panel — ilova Profil'ida va «📲 Panel» xabarlarida
// Bir martalik: eski pastki klaviaturani olib tashlash va chat menyusi tugmasini panelga ulash (kv mb2_<tg>)
const KB_OLD = Date.parse('2026-10-10T00:00:00+05:00'); // 10.10 dan keyin kelganlarda eski pastki klaviatura yo'q — «menyu yangilandi» xabari kerak emas
const oldUser = u => Number(u.ts) > 0 && Number(u.ts) < KB_OLD;
async function staffMenu(S, env, u, chat) {
  // v30 (10.10): eski xodim klaviaturasi (🖥 SHTAB · 🎓 Seminar · 📋 Bugungi hisobot · 🔗 Taklif havolasi · ❓ Yo‘riqnoma) Telegram'da qolib ketgan —
  // reply-klaviatura faqat remove_keyboard bilan o'chadi; har xodimga bir marta (kv kbrm_<tg>). Buyruqlar (/seminar /hisobot /taklif /yoriqnoma) ishlayveradi.
  if (!(await S.get('kbrm_' + u.tg))) {
    await S.set('kbrm_' + u.tg, 1);
    if (oldUser(u))
      await say(env, chat, '🧹 Eski menyu olib tashlandi — hammasi pastdagi <b>«Doyse»</b> tugmasida.', {
        remove_keyboard: true,
      });
  }
  if (await S.get('mb2_' + u.tg)) return;
  await S.set('mb2_' + u.tg, 1);
  try {
    await tgApi(env, 'setChatMenuButton', {
      chat_id: chat,
      menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: appUrl(env) } },
    });
  } catch {}
  if (oldUser(u))
    await say(
      env,
      chat,
      '✨ <b>Menyu soddalashdi</b>\nEndi hamma narsa bitta joyda: pastdagi <b>«Doyse»</b> tugmasi → Bugun · Seminar · ' +
        (u.r === 't' ? 'Odamlar' : 'Guruhim') +
        ' · Profil.\nSeminar telefondan ochiladi va boshqariladi, ekran — kompyuterda doyse.uz/doska.',
      { remove_keyboard: true },
    );
}
// 06.10: ustoz uchun 1 daqiqalik yo'riqnoma
const T_GUIDE =
  '❓ <b>Doyse — ustoz yo‘riqnomasi</b>\n\nHammasi pastdagi <b>«Doyse»</b> tugmasida: Bugun · Seminar · Guruhim · Profil.\n\n' +
  '<b>0. Doska (bir marta)</b>\nKompyuter (HDMI → panel) → Chrome → <b>doyse.uz/doska</b> → ekrandagi 4 raqamni Doyse → Profil → «🖥 Doskani ulash» ga yozing. Parol ham, Telegram ham kompyuterga kerak emas.\n\n' +
  '<b>1. Talabalarni qo‘shish</b>\n/taklif → havola va QR keladi. Guruh chatiga yuboring yoki sinfda ko‘rsating. Bosgan talaba uchun guruh avtomatik tanlanadi (faqat telefon va ism).\nGuruh chatiga botni qo‘shib <code>/bind 101</code> yozsangiz — taklif xabari o‘zi chiqadi.\n\n' +
  '<b>2. Seminar</b>\nDOYSE → Seminar → fan, guruh, mavzu → «▶ Lobbini ochish». Doskada QR o‘zi chiqadi — talabalar skanerlab qo‘shiladi.\nTelefondagi <b>📱 pult</b>: katta tugma — keyingi qadam (boshlash → javobni ochish → keyingi savol), yonida pauza, +15 s, QR. Oxirida «🏁 Yakunlash».\n\n' +
  '<b>3. Natijalar</b>\nSeminar yakunida natija arxivga va ligaga avtomatik yoziladi, talabalarga shaxsiy hisobot boradi. «📋 Bugungi hisobot» — kim keldi, kim kelmadi, faollik.\n\n' +
  '<b>4. Kirish so‘rovlari</b>\nGuruhda ro‘yxat bo‘lsa, ro‘yxatda yo‘q talaba kirganda sizga xabar keladi — shtabda «Kirish so‘rovlari»dan tasdiqlaysiz.\n\n' +
  '<i>Savol bo‘lsa — admin bilan bog‘laning.</i>';
// v16: o'qituvchi chatida buyruqlar ro'yxati (talabalar ko'rmaydi)
const T_CMDS = [
  ['seminar', 'Seminarni ochish va boshqarish'],
  ['hisobot', 'Bugungi hisobot'],
  ['holat', 'Server holati'],
  ['zaxira', 'Zaxira fayli'],
  ['start', 'Menyu'],
];
// DHN guruhi (09.10 poll «faqat DHN»): JH tugmalari (Kunlik savol, Detektiv) o'rniga DHN menyusi
const DHN_BTN = { blits: '⚡ DHN Blits', top: '🏆 DHN reyting' };
const arB = gr => arenaOfGr(gr) || arenaOfGr('DHN'); // 09.10 kech: arena fanlari (DHN, XOH, KH, FH) — bir xil menyu, o'z nomi bilan
// v30 (10.10, foydalanuvchi): A+ va Ilmiy agentdagidek — doimiy pastki klaviatura YO'Q; xabar ichida bitta Mini App tugmasi, qolgani «/» menyusida
// (/quiz /detektiv /premium /natija /sozlama) va chap pastdagi «Doyse» menyu tugmasida. Eski klaviatura — kbClean (bir marta remove_keyboard).
const dhnKb = (env, L, gr = 'DHN') => ({
  inline_keyboard: [[{ text: arB(gr).ic + ' Doyse · ' + arB(gr).short, web_app: { url: appUrl(env) } }]],
});
const menuKb = (env, L, gr) =>
  isArenaGr(gr)
    ? dhnKb(env, L, gr)
    : { inline_keyboard: [[{ text: t(L, 'btnStart'), web_app: { url: appUrl(env) } }]] };
async function kbClean(S, env, u, chat) {
  if (await S.get('kbrm_' + u.tg)) return;
  await S.set('kbrm_' + u.tg, 1);
  if (oldUser(u))
    await say(
      env,
      chat,
      '🧹 Menyu yangilandi — hammasi chap pastdagi <b>«Doyse»</b> tugmasida.\nBuyruqlar: /quiz · /natija · /premium · /sozlama',
      { remove_keyboard: true },
    );
}
const langKb = () => ({
  inline_keyboard: [
    [
      { text: 'O‘zbekcha', callback_data: 'l_uz' },
      { text: 'Русский', callback_data: 'l_ru' },
    ],
  ],
}); // v30 (audit): ingliz tili olib tashlandi (7 kishi → rus)
const groupKb = () => ({
  inline_keyboard: chunk(
    GROUPS.filter(g => !isArenaGr(g)).map(g => ({ text: g, callback_data: 'g_' + g })),
    3,
  ),
});
const setKb = (L, o) => ({
  inline_keyboard: OPTS.map(k => [
    {
      text: (o[k] ? t(L, 'on') : t(L, 'off')) + ' ' + t(L, 'opt' + k[0].toUpperCase() + k.slice(1)),
      callback_data: 'o_' + k,
    },
  ]),
});
const joinKb = (env, L, room) => ({
  inline_keyboard: [[{ text: t(L, 'btnJoin'), web_app: { url: appUrl(env, room) } }]],
});
function chunk(a, n) {
  const o = [];
  for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n));
  return o;
}

const say = (env, chat, text, kb) =>
  tgApi(env, 'sendMessage', {
    chat_id: chat,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(kb ? { reply_markup: kb } : {}),
  });

// ---------- webhook ----------
export async function tgWebhook(req, env, ctx, S) {
  if (!env.TG_SECRET || !safeEq(req.headers.get('X-Telegram-Bot-Api-Secret-Token'), env.TG_SECRET))
    return new Response('forbidden', { status: 403 });
  let u;
  try {
    u = await req.json();
  } catch {
    return new Response('bad', { status: 400 });
  }
  const dm = u?.message;
  if (dm?.chat && Number(dm.chat.id) === DHN_CHAT_ID && dm.message_id && isTechMsg(dm))
    ctx.waitUntil(
      logDhnMsg(env.DB, dm.chat.id, dm.message_id, Math.floor(Date.now() / 1000)).catch(e =>
        console.error('dhn_log', e?.stack || e),
      ),
    ); // v34: DHN xabar ID si (tozalash uchun)
  if (await aplusgaUzat(u, env, ctx, hamId(env))) return new Response('ok'); // 12.12: A+ guruh/kanal yangilanishi — A+ ga (aplusko.mjs)
  if (!tgWanted(u, env)) return new Response('ok'); // 08.10: guruhlardagi oddiy xabarlar — bazaga tegmasdan (D1 so'rovi yo'q)
  try {
    await REPLY.run(1, async () => {
      await loadGroups(S);
      await onUpdate(S, env, u);
    });
  } catch (e) {
    console.error(e?.stack || e);
    if (u?.pre_checkout_query || u?.message?.successful_payment) return new Response('retry', { status: 500 }); // 16.11: to'lov yangilanishi yo'qolmasin — Telegram qayta yuboradi
  }
  return new Response('ok');
}

// 08.10: bot endi 250+ a'zoli Hamjamiyat guruhida admin — HAMMA xabar keladi. Faqat kerakli yangilanishlar o'tadi (sof funksiya, D1 yo'q):
//   shaxsiy chat, tugma/poll/to'lov; guruhda — /bind, supergroupga ko'chish; Hamjamiyatda — faqat @eslatma yoki bot xabariga javob, va qo'shilish so'rovi.
//   Kanal nomidan (sender_chat) va kanaldan avtomatik uzatilgan postlar — e'tiborsiz.
export function tgWanted(up, env) {
  if (!up || typeof up !== 'object') return false;
  if (up.callback_query || up.poll_answer || up.pre_checkout_query) return true;
  if (up.chat_join_request) return Number(up.chat_join_request.chat?.id) === hamId(env);
  const m = up.message;
  if (!m || !m.from || m.from.is_bot || !m.chat) return false;
  if (m.chat.type === 'private') return true;
  if (m.sender_chat || m.is_automatic_forward) return false;
  if (Number(m.chat.id) === hamId(env)) return forMe(m, env);
  return !!(m.migrate_to_chat_id || m.migrate_from_chat_id || /^\/bind(@\w+)?(\s|$)/.test(String(m.text || '').trim()));
}

async function onUpdate(S, env, up) {
  if (up.chat_join_request) return hamJoin(S, env, up.chat_join_request); // 08.10: Hamjamiyatga qo'shilish so'rovi
  if (up.callback_query) return onCallback(S, env, up.callback_query);
  if (up.poll_answer) return onPollAnswer(S, up.poll_answer); // v11: quiz javoblari
  if (up.pre_checkout_query) return starsPreCheckout(S, env, up.pre_checkout_query); // v10: Telegram Stars
  const m = up.message;
  if (!m || !m.from || m.from.is_bot) return;
  if (m.successful_payment) return starsPaid(S, env, m.chat.id, m.successful_payment);
  if (!rateOk('tg:' + m.from.id, 30)) return;
  if (m.chat.type !== 'private')
    return Number(m.chat.id) === hamId(env) ? hamMention(S, env, m) : onGroupMsg(S, env, m);
  return onPrivate(S, env, m);
}

async function onPrivate(S, env, m) {
  if (m.reply_to_message && (await murReply(S, env, m))) return; // 12.12: sayt «Murojaat»iga admin javobi
  const tg = m.from.id,
    chat = m.chat.id,
    text = String(m.text || '').trim();
  let u = await getUser(S, tg);
  const L0 =
    u?.lang || (LANGS.includes((m.from.language_code || '').slice(0, 2)) ? m.from.language_code.slice(0, 2) : 'uz');
  if (!u) {
    u = { tg, r: 's', lang: L0, st: 'lang', tmp: '{}' };
    await saveUser(S, u);
  }
  const L = u.lang,
    tmp = tmpOf(u);

  // --- buyruqlar ---
  if ((u.r === 't' || u.r === 'w') && chat === tg) await staffMenu(S, env, u, chat);
  else if (u.r === 's' && u.st === 'ok' && chat === tg) await kbClean(S, env, u, chat);
  if (text.startsWith('/start')) {
    // 08.10: Hamjamiyatga so'rov yuborgan bo'lsa — botni boshlashi bilan tasdiqlanadi (so'rov bo'lmasa Telegram xato qaytaradi — e'tiborsiz)
    S.later(tgApi(env, 'approveChatJoinRequest', { chat_id: hamId(env), user_id: tg }).catch(() => {}));
    const pay = (text.split(/\s+/)[1] || '').slice(0, 64);
    hubLater(S, tg, u.name || [m.from.first_name, m.from.last_name].filter(Boolean).join(' '), pay); // yagona ID (fon)
    if (pay.startsWith('wl_')) {
      // sayt platformasi (08.11); 09.11: brauzerdagi raqamni tanlash (fishingga qarshi)
      const code = pay.slice(3, 15).replace(/[^a-z0-9]/g, ''),
        wn = await webLoginInfo(S, code);
      if (!wn) return say(env, chat, '⌛ Bu kirish havolasi eskirgan. Saytda «Kirish» ni qaytadan bosing.');
      return say(
        env,
        chat,
        '🔐 <b>' +
          (wn.o || 'https://doyse.uz')
            .replace(/^https?:\/\//, '')
            .replace(/\/.*$/, '')
            .replace(/[^a-z0-9.-]/gi, '') +
          ' saytiga kirishni tasdiqlang</b>\n\n🕒 So‘rov: ' +
          new Date(wn.t + 5 * 3600e3).toISOString().slice(11, 16) +
          ' (Toshkent)' +
          (wn.dev ? '\n💻 Qurilma: ' + String(wn.dev).replace(/[^A-Za-z0-9 ·.+-]/g, '') : '') +
          (wn.ip ? '\n🌍 IP: ' + String(wn.ip).replace(/[^0-9a-f.:]/gi, '') : '') +
          (wn.num ? '\n🔢 Tasdiqlash kodi: <b>' + wn.num + '</b> — brauzerdagi kod bilan bir xil bo‘lishi kerak' : '') +
          '\n\n⚠️ Bu so‘rovni siz boshlamagan bo‘lsangiz yoki havolani sizga boshqa birov yuborgan bo‘lsa — «Bekor qilish» ni bosing: u hisobingizga kirmoqchi.',
        {
          inline_keyboard: [
            [
              { text: '✅ Tasdiqlash', callback_data: 'wl:' + code + ':ok' },
              { text: '❌ Bekor qilish', callback_data: 'wl:' + code + ':no' },
            ],
          ],
        },
      );
    }
    if (pay.startsWith('t_')) return teacherLink(S, env, u, chat, pay.slice(2));
    if (pay === 'ustoz') return tchRequest(S, env, u, chat, m.from); // v23: ustoz kodsiz — admin tasdiqlaydi
    // 12.12 (Sultan): @aplushuquq_bot yopildi — hamma xabar va ish Doyse botida. Undan kelgan odam (start=aplus) shu yerda kutib olinadi;
    // ilova /aplus ochadi: bitta tanishuv ekrani, keyin A+ guruh a'zosi → Dars, qolganlar → Sertifikat (apps/sayt/src/pages/aplus.js)
    if (pay === 'aplus') {
      ev(S, { tg }, 'aplus.moved', { known: u.st === 'ok' ? 1 : 0 });
      return say(env, chat, APLUS_SALOM, {
        inline_keyboard: [
          [{ text: '🚀 Doyse’ni ochish', web_app: { url: miniUrl(env, '').replace(/\/talaba$/, '') + '/aplus' } }],
        ],
      });
    }
    if (u.r === 'w')
      return say(
        env,
        chat,
        '🧑‍🏫 «Doyse» — ilova, talabalar ko‘radigandek. Ustoz paneli: ilova → Profil → «Ustoz paneli».',
        teacherKb(env, L),
      );
    if (pay.startsWith('r_'))
      tmp.room = pay
        .slice(2)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);
    // 06.10: guruh havolasi (?start=g_101) va seminar QR — ro'yxatdan o'tishda guruh avtomatik tanlanadi
    if (pay.startsWith('g_') && isGroup(pay.slice(2))) tmp.gr = pay.slice(2);
    if (tmp.room && !tmp.gr) {
      const rr = await S.get('rm_' + tmp.room);
      if (rr && isGroup(rr.gr)) tmp.gr = rr.gr;
    }
    // DHN Sinf Blitsi QR (09.10 poll): botga tushib qolgan talabaga uzun ro'yxat o'rniga BITTA tugma — ilova ichida faqat ism so'raladi
    if (pay.startsWith('r_') && u.st !== 'ok') {
      // DHN jonli seminari QR: ro'yxatsiz talabaga ham bitta tugma (ilovada faqat ism)
      const rc = pay
          .slice(2)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 6),
        rr = await S.get('rm_' + rc);
      if (rr && isArenaGr(rr.gr)) {
        u.tmp = JSON.stringify(tmp);
        await saveUser(S, u);
        return say(
          env,
          chat,
          arB(rr.gr).ic +
            ' <b>' +
            arB(rr.gr).short +
            ' jonli seminari</b>\n\nPastdagi tugmani bosing — familiya va ismingizni yozasiz va seminarga kirasiz.',
          { inline_keyboard: [[{ text: '▶ Seminarga kirish', web_app: { url: appUrl(env, rc) } }]] },
        );
      }
    }
    if (pay.startsWith('hub_dhnc_')) {
      const code = pay
        .slice(9)
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 6);
      if (u.st !== 'ok') {
        u.tmp = JSON.stringify(tmp);
        await saveUser(S, u);
      }
      return say(
        env,
        chat,
        '⚡ <b>Sinf Blitsi</b>\n\nPastdagi tugmani bosing va o‘yinga kiring.' +
          (u.st === 'ok' ? '' : '\nBirinchi marta — faqat familiya va ismingizni yozasiz.'),
        { inline_keyboard: [[{ text: '⚡ Blitsga kirish', web_app: { url: appUrl(env) + '?hub=dhnc_' + code } }]] },
      );
    }
    if (u.st === 'ok' && (await startGo(S, env, u, chat, pay))) return;
    if (u.st !== 'ok') {
      if (pay.startsWith('ref_')) tmp.ref = pay.slice(4, 16);
      else if (pay && !pay.startsWith('r_')) tmp.go = pay; // v13: duel_/hub_/quiz/detektiv/pay — ro'yxatdan o'tgach bajariladi (finishReg)
    }
    if (u.st === 'ok') {
      if (u.r !== 't' && !isArenaGr(u.gr) && soddaOn(S, tg)) {
        await say(env, chat, soddaMatn, soddaKb(env)); // 13.12: 4 tugma
        S.later(buyruqlarQoy(S, tgApi, null));
      } else await say(env, chat, t(L, 'menu'), u.r === 't' ? teacherKb(env, L) : menuKb(env, L, u.gr));
      if (tmp.room) {
        await say(env, chat, t(L, 'live', { g: u.gr, m: '' }), joinKb(env, L, tmp.room));
        delete tmp.room;
      }
      u.tmp = JSON.stringify(tmp);
      return saveUser(S, u);
    }
    // 16.11: Telegram tilni bersa — til qadami yo'q (ru → rus, qolgani → o'zbek); almashtirish: /til
    const lc = (m.from.language_code || '').slice(0, 2);
    if (lc) {
      u.lang = lc === 'ru' ? 'ru' : 'uz';
      u.st = 'app';
      u.tmp = JSON.stringify(tmp);
      await saveUser(S, u);
      if (env.BOT_SODDA === '1') return say(env, chat, soddaMatn, soddaKb(env)); // 13.12: yangi odamga ham 4 tugma
      return say(env, chat, t(u.lang, 'welcomeApp'), appKb(env, u.lang));
    }
    u.st = 'lang';
    u.tmp = JSON.stringify(tmp);
    await saveUser(S, u);
    return say(env, chat, t(L, 'hello'), langKb());
  }
  if (text === '/til' || text === '/lang') return say(env, chat, t(L, 'hello'), langKb());
  // 13.12: sodda bot buyruqlari (sinovda faqat adminlar; BOT_SODDA=1 — hamma)
  if (soddaOn(S, tg) && chat === tg) {
    if (/^\/kitob(@\w+)?$/.test(text)) {
      const r = await kitobMsg(S, tg);
      return say(env, chat, r.text, r.kb);
    }
    if (/^\/yordam(@\w+)?$/.test(text) || (env.BOT_SODDA === '1' && /^\/help(@\w+)?$/.test(text))) {
      const r = yordamMsg();
      return say(env, chat, r.text, r.kb);
    }
    if (/^\/bot_sinov(@\w+)?$/.test(text) && isAdminTg(S, tg)) {
      await buyruqlarQoy(S, tgApi, chat);
      return say(env, chat, soddaMatn, soddaKb(env));
    }
  }
  if (text.startsWith('/shtab')) return teacherLink(S, env, u, chat, text.split(/\s+/)[1] || '');
  if (u.r === 'w') {
    // v20: seminarchi ustoz — SHTAB, Seminar, Bugungi hisobot (faqat o'z guruhlari); admin buyruqlari yo'q
    if (text === T_SEM || /^\/seminar(@\w+)?$/.test(text)) return tSeminarCmd(S, u, chat);
    if (text === T_REP || /^\/hisobot(@\w+)?$/.test(text)) return tReportCmd(S, u, chat);
    if (text === T_INV || /^\/taklif(@\w+)?$/.test(text)) return inviteCmd(S, u, chat);
    if (text === T_HLP || /^\/yoriqnoma(@\w+)?$/.test(text)) return say(env, chat, T_GUIDE, teacherKb(env, L));
    return say(
      env,
      chat,
      '🧑‍🏫 «Doyse» — ilova, talabalar ko‘radigandek. Ustoz paneli: ilova → Profil → «Ustoz paneli». Buyruqlar: /seminar /hisobot /taklif /yoriqnoma',
      teacherKb(env, L),
    );
  }
  if (u.r === 't') {
    if (text === '/holat' || text === '/zaxira') {
      // 10.11: faqat SAYT_ADMINS
      if (!siteAdmin(S, tg, u)) return say(env, chat, '⛔ Bu amal faqat admin uchun.', teacherKb(env, L));
      return text === '/holat' ? say(env, chat, await statusText(S), teacherKb(env, L)) : sendBackup(S, env, chat);
    }
    // 15.11: yangi Mini App (mini.doyse.uz) ni hammaga ulashdan oldin faqat egasi sinab ko'radi; boshqalar uchun buyruq yo'qdek (pastga o'tadi)
    if (/^\/mini_sinov(@\w+)?$/.test(text) && siteAdmin(S, tg, u))
      return say(
        env,
        chat,
        '🧪 <b>Yangi Mini App sinovi</b>\nFaqat sizga ko‘rinadi. Boshqalar hali eski manzilda (' +
          escHtml(miniUrl(env)) +
          ').',
        {
          inline_keyboard: [
            [{ text: '📱 mini.doyse.uz', web_app: { url: env.MINI_SINOV_URL || 'https://mini.doyse.uz' } }],
          ],
        },
      );
    if (u.st === 'ok' && (text === T_SEM || /^\/seminar(@\w+)?$/.test(text))) return tSeminarCmd(S, u, chat);
    if (u.st === 'ok' && (text === T_INV || /^\/taklif(@\w+)?$/.test(text))) return inviteCmd(S, u, chat); // 06.10
    if (u.st === 'ok' && (text === T_HLP || /^\/yoriqnoma(@\w+)?$/.test(text)))
      return say(env, chat, T_GUIDE, teacherKb(env, L));
    if (u.st === 'ok' && (text === T_REP || /^\/hisobot(@\w+)?$/.test(text))) return tReportCmd(S, u, chat);
  }

  // --- ro'yxatdan o'tish bosqichlari ---
  switch (u.st) {
    case 'lang':
      return say(env, chat, t(L, 'hello'), langKb());
    // biome-ignore lint/suspicious/noFallthroughSwitchClause: ataylab — kontakt yuborilsa eski bot oqimi (pastga)
    case 'app':
      if (!m.contact) return say(env, chat, t(L, 'welcomeApp'), appKb(env, L)); // v30: ro'yxat ilova ichida (tg.reg); kontakt yuborsa — eski bot oqimi (pastga)
    case 'phone': {
      const c = m.contact;
      if (!c) return say(env, chat, t(L, 'welcomeApp'), appKb(env, L)); // v30: eski holat — telefon endi shart emas, ilovaga yo'naltiriladi
      if (!c)
        return say(env, chat, t(L, 'askPhone'), {
          keyboard: [[{ text: t(L, 'btnPhone'), request_contact: true }]],
          resize_keyboard: true,
          one_time_keyboard: true,
        });
      if (c.user_id !== tg) return say(env, chat, t(L, 'notMine'));
      u.phone = String(c.phone_number || '')
        .replace(/[^\d+]/g, '')
        .slice(0, 20);
      u.st = 'group';
      const pg = tmpOf(u).gr; // 06.10: havola/QR orqali kelgan — guruh so'ralmaydi
      if (pg && isGroup(pg)) {
        u.gr = pg;
        u.st = 'name';
        await saveUser(S, u);
        await say(env, chat, '✅ ' + escHtml(pg) + '-guruh', { remove_keyboard: true });
        return say(env, chat, t(L, 'askName'));
      }
      await saveUser(S, u);
      await say(env, chat, '✅', { remove_keyboard: true });
      return say(env, chat, t(L, 'askGroup'), groupKb());
    }
    case 'group':
      return say(env, chat, t(L, 'welcomeApp'), appKb(env, L)); // 10.11 (poll): chala ro'yxat — ilovada bir bosishda yakunlanadi (guruh tugmalari g_ ham ishlaydi)
    case 'name': {
      const n = canonName(studentName(translit(text)));
      if (!n || text.startsWith('/')) return say(env, chat, t(L, 'badName'));
      const opts = await similarInGroup(S, u.gr, n);
      if (opts.length) {
        tmp.name = n;
        tmp.opts = opts;
        u.tmp = JSON.stringify(tmp);
        u.st = 'pick';
        await saveUser(S, u);
        return say(env, chat, t(L, 'similar'), {
          inline_keyboard: opts
            .map((o, i) => [{ text: '✅ ' + o, callback_data: 'p_' + i }])
            .concat([[{ text: t(L, 'btnNew', { n }), callback_data: 'p_n' }]]),
        });
      }
      return askPin(S, env, u, chat, n);
    }
    case 'pick':
      return say(env, chat, t(L, 'similar'));
    case 'pin':
    case 'newpin': {
      // v23: eski holat (PIN kutayotgan) — PINsiz yakunlanadi
      if (/^\d{4}$/.test(text))
        try {
          await tgApi(env, 'deleteMessage', { chat_id: chat, message_id: m.message_id });
        } catch {}
      if (tmp.name) return askPin(S, env, u, chat, tmp.name);
      u.st = 'name';
      await saveUser(S, u);
      return say(env, chat, t(L, 'askName'));
    }
    case 'pin_old': {
      if (!/^\d{4}$/.test(text)) return say(env, chat, t(L, 'pinFormat'));
      if (u.st === 'pin') {
        const r = await pinCheck(S, u.gr, tmp.name, text, true); // botda PIN bilan kirish — haqiqiy urinish
        if (r.err === 'pinlock') return say(env, chat, t(L, 'pinLock', { n: Math.ceil(r.wait / 60000) }));
        if (r.err) return say(env, chat, t(L, 'badPin', { n: r.left ?? 0 }));
        if (r.nopin) await progCreate(S, r.key, text);
        return finishReg(S, env, u, chat, r.key, tmp.name);
      }
      const ps = await progState(S, u.gr, tmp.name);
      if (ps.st === 'pin') {
        u.st = 'pin';
        await saveUser(S, u);
        return say(env, chat, t(L, 'askPin', { n: tmp.name }));
      }
      await progCreate(S, ps.key, text);
      return finishReg(S, env, u, chat, ps.key, tmp.name);
    }
  }

  // --- ro'yxatdan o'tgan: menyu ---
  if (u.st === 'ok' && u.r === 't') return say(env, chat, t(L, 'tLinked'), teacherKb(env, L));
  if (u.st === 'ok') {
    if (m.contact) {
      // v21: telefon ro'yxatda so'ralmaydi — to'lovda Mini App «Raqamni ulashish» (requestContact) yoki botda
      if (m.contact.user_id !== tg) return say(env, chat, t(L, 'notMine'));
      u.phone = String(m.contact.phone_number || '')
        .replace(/[^\d+]/g, '')
        .slice(0, 20);
      await saveUser(S, u);
      return say(env, chat, '✅', menuKb(env, L, u.gr));
    }
    if (m.photo?.length || (m.document && /^image\//.test(m.document.mime_type || '')))
      return say(
        env,
        chat,
        await receiptIn(S, u, tmp, m.photo?.length ? m.photo[m.photo.length - 1].file_id : m.document.file_id),
        menuKb(env, L, u.gr),
      );
    if (
      isArenaGr(u.gr) &&
      (LANGS.some(l => text === t(l, 'btnQuiz') || text === t(l, 'btnDet')) ||
        ['/quiz', '/test', '/detektiv'].includes(text))
    )
      return say(
        env,
        chat,
        arB(u.gr).ic + ' ' + arB(u.gr).short + ' — mashq, Blits va kartochkalar ilovada.',
        dhnKb(env, L, u.gr),
      );
    if (LANGS.some(l => text === t(l, 'btnQuiz')) || text === '/quiz' || text === '/test') return quizMore(S, u);
    if (LANGS.some(l => text === t(l, 'btnDet')) || text === '/detektiv') return serGo(env, chat, u); // 14.10 (QARORLAR-QUIZ-NURPAY 104, 115): detektiv → Kunlik serial (Mini App)
    if (LANGS.some(l => text === t(l, 'btnPrem')) || text === '/premium') {
      await markPay(S, u);
      const r = await payCardMsg(S, u);
      return say(env, chat, r.text, r.kb || menuKb(env, L, u.gr));
    }
    if (LANGS.some(l => text === t(l, 'btnMe')) || /^\/natija(@\w+)?$/.test(text))
      return say(env, chat, await meText(S, u), menuKb(env, L, u.gr));
    if (LANGS.some(l => text === t(l, 'btnSet')) || text === '/sozlama')
      return say(env, chat, t(L, 'set'), setKb(L, optOf(u)));
    if (LANGS.some(l => text === t(l, 'btnHelp')) || text === '/help')
      return say(env, chat, t(L, 'help'), menuKb(env, L, u.gr));
    // v15: PIN (sayt uchun) — botda Telegram shaxsi tasdiqlangan: /pin — yangi PIN; ro'yxat yangilanganda ham so'raladi (tmp.setpin)
    if (text === '/pin') {
      await S.db.prepare('UPDATE prog SET ph = NULL WHERE k = ?').bind(u.pk).run();
      tmp.setpin = now();
      u.tmp = JSON.stringify(tmp);
      await saveUser(S, u);
      return say(env, chat, t(L, 'pinNew'));
    }
    if (tmp.setpin && now() - tmp.setpin < 7 * 864e5 && /^\d{4}$/.test(text)) {
      await progCreate(S, u.pk, text);
      delete tmp.setpin;
      u.tmp = JSON.stringify(tmp);
      await saveUser(S, u);
      return say(env, chat, t(L, 'pinSet', { n: u.name || '', g: u.gr || '' }), menuKb(env, L, u.gr));
    }
    if (tmp.ask && now() - tmp.ask < 30 * 60e3 && text && !text.startsWith('/')) {
      // savol o'qituvchilarga (talaba profiliga havola bilan)
      delete tmp.ask;
      u.tmp = JSON.stringify(tmp);
      await saveUser(S, u);
      const who =
        '<a href="tg://user?id=' + u.tg + '">' + escHtml(u.name || 'Talaba') + '</a> (' + escHtml(u.gr || '—') + ')';
      if (hasBot(S))
        enqueue(
          S,
          (await teachers(S)).map(tc => msg(tc.tg, '💬 Savol: ' + who + '\n\n' + escHtml(text.slice(0, 1500)))),
        );
      return say(env, chat, t(L, 'askSent'), menuKb(env, L, u.gr));
    }
    if (!isArenaGr(u.gr) && soddaOn(S, tg)) return say(env, chat, soddaMatn, soddaKb(env)); // 13.12
    return say(env, chat, t(L, 'menu'), menuKb(env, L, u.gr));
  }
}

// /start parametri (ro'yxatdan o'tgan talaba uchun): bajarilsa — true
async function startGo(S, env, u, chat, pay) {
  const L = u.lang;
  if (pay.startsWith('duel_')) {
    await say(env, chat, t(L, 'duelGo'), {
      inline_keyboard: [
        [
          {
            text: t(L, 'btnDuel'),
            web_app: { url: appUrl(env) + '?duel=' + pay.slice(5, 14).replace(/[^A-Za-z0-9]/g, '') },
          },
        ],
      ],
    });
    return true;
  }
  if (pay.startsWith('hub_')) {
    const h = pay
      .slice(4)
      .replace(/[^A-Za-z0-9_]/g, '')
      .slice(0, 20);
    if (!h) return false;
    await say(env, chat, t(L, 'hubGo'), {
      inline_keyboard: [[{ text: t(L, 'btnApp'), web_app: { url: appUrl(env) + '?hub=' + h } }]],
    });
    return true;
  }
  if (u.r === 't') return false;
  if (pay === 'detektiv') {
    await serGo(env, u.tg || u.chat, u);
    return true;
  }
  if (pay === 'quiz') {
    await quizMore(S, u);
    return true;
  }
  if (pay === 'quizmis') {
    await seriesCb(S, u, 'sm_mis');
    return true;
  }
  if (pay === 'pay') {
    await markPay(S, u);
    const r = await payCardMsg(S, u);
    await say(env, chat, r.text, r.kb || menuKb(env, L, u.gr));
    return true;
  }
  return false;
}
// «💳 Premium» bosildi — keyingi 30 daqiqada yuborilgan rasm chek sifatida qabul qilinadi
async function markPay(S, u) {
  const tm = tmpOf(u);
  tm.payAt = now();
  u.tmp = JSON.stringify(tm);
  await saveUser(S, u);
}
// v13: rasm → chek faqat to'lov oqimida: bepul guruhda emas; kutilayotgan buyurtma bo'lsa yoki «Premium» 30 daqiqa ichida bosilgan bo'lsa;
//      bitta buyurtmaga ko'pi bilan 3 ta rasm (o'qituvchilarga ortiqcha yuborilmaydi)
async function receiptIn(S, u, tmp, fileId) {
  const L = u.lang;
  if ((await premiumOf(S, u.gr, u.pk)).free) return t(L, 'premFree');
  const pend = await S.db
    .prepare("SELECT id FROM pay WHERE pk = ? AND method = 'manual' AND status = 'pending'")
    .bind(u.pk)
    .first();
  if (!pend && !(Number(tmp.payAt) > now() - 30 * 60e3)) return t(L, 'photoNo');
  if (pend) {
    const k = 'rcn_' + pend.id,
      n = Number(await S.get(k, 1)) || 1;
    if (n >= 3) return t(L, 'rcLimit');
    await S.set(k, n + 1);
  }
  return payReceipt(S, u, fileId);
}

// v11: ro'yxatni tugatmaganlarga — qaysi qadamda to'xtagan bo'lsa, shu qadam matni va tugmasi
export function resumeMsg(env, u) {
  const L = u.lang || 'uz';
  switch (u.st) {
    case 'lang':
      return { text: t(L, 'hello'), kb: langKb() };
    case 'phone':
    case 'app':
      return { text: t(L, 'welcomeApp'), kb: appKb(env, L) }; // v30: telefonsiz
    case 'group':
      return { text: t(L, 'askGroup'), kb: groupKb() };
    case 'name':
      return { text: t(L, 'askName') };
    case 'pin':
    case 'newpin':
      return { text: t(L, 'askName') }; // v23: PIN so'ralmaydi
    default:
      return null;
  }
}
setResume(resumeMsg);

// Eski profil ma'lumotlarini yangi kalitga ko'chirish (guruh almashtirilganda): obuna, faollik, nishonlar, to'lovlar, yakka mashq
export async function moveProfile(S, from, to) {
  const db = S.db,
    a = await db.prepare('SELECT * FROM sub WHERE pk = ?').bind(from).first(),
    b = await db.prepare('SELECT * FROM sub WHERE pk = ?').bind(to).first();
  const st = [];
  // v14: obuna — qolgan kunlar qo'shiladi (ustidan yozilmaydi); faol pullik manba sinovdan ustun
  if (a) {
    const n = now(),
      au = Number(a.until) || 0,
      bu = Number(b?.until) || 0,
      add = Math.max(0, au - n);
    const until = add ? Math.max(n, bu) + add : Math.max(au, bu),
      live = [a, b].filter(x => x && x.until > n);
    const src = (live.find(x => x.src !== 'trial') || live[0] || (bu >= au ? b : a)).src;
    st.push(
      db
        .prepare(
          'INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, ?, ?, ?) ON CONFLICT(pk) DO UPDATE SET until = excluded.until, trial = MAX(trial, excluded.trial), src = excluded.src, ts = excluded.ts',
        )
        .bind(to, until, a.trial, src, n),
      db.prepare('DELETE FROM sub WHERE pk = ?').bind(from),
    );
  }
  // faollik: ikkala kalitda bor kunlar yig'iladi (UPDATE OR IGNORE ularni yo'qotardi)
  st.push(
    db
      .prepare(
        'INSERT INTO act (pk, day, n, ok) SELECT ?, day, n, ok FROM act WHERE pk = ? ON CONFLICT(pk, day) DO UPDATE SET n = act.n + excluded.n, ok = act.ok + excluded.ok',
      )
      .bind(to, from),
    db.prepare('DELETE FROM act WHERE pk = ?').bind(from),
    db.prepare('UPDATE OR IGNORE badge SET pk = ? WHERE pk = ?').bind(to, from),
    db.prepare('DELETE FROM badge WHERE pk = ?').bind(from),
    db.prepare('UPDATE pay SET pk = ? WHERE pk = ?').bind(to, from),
    db.prepare('UPDATE OR IGNORE ref SET pk = ? WHERE pk = ?').bind(to, from),
  );
  // mashq natijalari: yangi profil ro'yxatda allaqachon (bo'sh) yaratilgan bo'ladi — XP ko'proq bo'lgan natija yangi profilga o'tadi, yangi PIN saqlanadi
  const pt = await db.prepare('SELECT json FROM prog WHERE k = ?').bind(to).first(),
    pf = await db.prepare('SELECT ts, json FROM prog WHERE k = ?').bind(from).first();
  const xpOf = r => {
    try {
      return Number(JSON.parse(r.json).xp) || 0;
    } catch {
      return 0;
    }
  };
  if (!pt) st.push(db.prepare('UPDATE prog SET k = ? WHERE k = ?').bind(to, from));
  else if (pf && xpOf(pf) > xpOf(pt))
    st.push(db.prepare('UPDATE prog SET ts = ?, json = ? WHERE k = ?').bind(pf.ts, pf.json, to));
  await db.batch(st);
}

// v23 (09.10, foydalanuvchi ruxsati bilan): PIN so'ralmaydi — Telegram shaxsi (imzolangan) yetarli. Yangi profilga tasodifiy PIN (faqat sayt uchun).
// Saytda PIN bilan yaratilgan, Telegramga ulanmagan profil — ulanadi (ma'lumotlar saqlanadi), adminga «❌ Ajratish» tugmasi bilan xabar.
export async function claimProfile(S, u, name) {
  const ps = await progState(S, u.gr, name);
  const other = await S.db.prepare('SELECT tg FROM tg_user WHERE pk = ? AND tg <> ?').bind(ps.key, u.tg).first();
  if (other) return { err: 'taken' };
  if (ps.st !== 'pin') await progCreate(S, ps.key, String(1000 + Math.floor(Math.random() * 9000)));
  return { key: ps.key, had: ps.st === 'pin' };
}
export async function claimNotify(S, u, name) {
  if (!hasBot(S)) return;
  const results = await adminRows(S);
  const who = '<a href="tg://user?id=' + u.tg + '">' + escHtml(name) + '</a> (' + escHtml(u.gr || '') + ')';
  enqueue(
    S,
    results.map(t =>
      msg(
        t.tg,
        '🔗 ' +
          who +
          ' — saytda PIN bilan yaratilgan profil Telegramga ulandi (natijalari saqlandi).\nAgar bu boshqa odam bo‘lsa — ajrating.',
        { inline_keyboard: [[{ text: '❌ Ajratish', callback_data: 'ux_' + u.tg }]] },
      ),
    ),
  );
}
async function askPin(S, env, u, chat, name) {
  const L = u.lang,
    tmp = tmpOf(u);
  tmp.name = name;
  delete tmp.opts;
  u.tmp = JSON.stringify(tmp);
  const c = await claimProfile(S, u, name);
  if (c.err) {
    u.st = 'name';
    await saveUser(S, u);
    return say(env, chat, t(L, 'taken'));
  }
  await finishReg(S, env, u, chat, c.key, name);
  if (c.had) await claimNotify(S, u, name);
}

async function finishReg(S, env, u, chat, key, name) {
  const L = u.lang,
    tmp = tmpOf(u),
    room = tmp.room;
  if (u.pk && u.pk !== key) await stokDropFor(S, u.tg);
  const refBy = tmp.ref,
    isNew = !u.pk && !tmp.prev;
  Object.assign(u, { pk: key, name, st: 'ok', tmp: '{}', ts: now() });
  try {
    await saveUser(S, u);
  } catch {
    u.st = 'name';
    u.pk = null;
    await saveUser(S, u);
    return say(env, chat, t(L, 'taken'));
  }
  if (isNew)
    ev(S, { tg: u.tg }, 'user.signed_up', {
      source: 'bot',
      has_ref: refBy ? 1 : 0,
      $set: { role: 'student', lang: L },
    });
  try {
    const fan = await fanOf(S, u.gr);
    await S.db.prepare('DELETE FROM mem WHERE tg = ? AND fan = ? AND pk <> ?').bind(u.tg, fan, key).run();
    await memSet(S, { pk: key, tg: u.tg, fan, gr: isHome(fan, u.gr) ? null : u.gr, name });
  } catch (e) {
    console.error('mem', e?.stack || e);
  } // v31: a'zolik
  if (refBy)
    try {
      await refRegister(S, key, refBy);
    } catch {}
  if (tmp.prev && tmp.prev !== key)
    try {
      await moveProfile(S, tmp.prev, key);
    } catch (e) {
      console.error('moveProfile', e?.stack || e);
    }
  await say(env, chat, t(L, 'done', { n: name, g: u.gr }), menuKb(env, L, u.gr));
  if (room) await say(env, chat, t(L, 'live', { g: u.gr, m: '' }), joinKb(env, L, room));
  if (tmp.go)
    try {
      await startGo(S, env, u, chat, String(tmp.go));
    } catch (e) {
      console.error('startGo', e?.stack || e);
    } // duel/hub havolasi yo'qolmasin
}

async function onCallback(S, env, q) {
  const tg = q.from.id,
    chat = q.message?.chat?.id,
    d = String(q.data || '');
  await tgApi(env, 'answerCallbackQuery', { callback_query_id: q.id });
  if (d.startsWith('wl:')) {
    const [code, n] = d.slice(3).split(':');
    const okk = await webLoginConfirm(S, code, tg, [q.from.first_name, q.from.last_name].filter(Boolean).join(' '), n); // sayt platformasi (08.11)
    if (okk === true) {
      const c = code.replace(/[^a-z0-9]/g, '').slice(0, 12),
        o = (await S.get('wl_' + c))?.o || env.APP_URL || 'https://doyse.uz',
        once = await webLoginOnce(S, c, tg, [q.from.first_name, q.from.last_name].filter(Boolean).join(' '));
      return say(env, chat, '✅ Kirdingiz. Qayerda davom etasiz?', {
        inline_keyboard: once
          ? [
              [{ text: '📱 Doyse’ni ochish', web_app: { url: appUrl(env) } }],
              [{ text: '🌐 Brauzerda davom etish', url: once }],
            ]
          : [[{ text: '↩️ Saytga qaytish', url: o.replace(/\/$/, '') + '/?wl=' + c }]],
      });
    }
    return say(
      env,
      chat,
      okk === 'no'
        ? '❌ Kirish bekor qilindi.'
        : okk === 'num'
          ? '⛔ Raqam mos kelmadi — kirish bekor qilindi. Saytda «Kirish» ni qaytadan bosing.'
          : '⌛ Bu havola eskirgan. Saytda «Kirish» ni qaytadan bosing.',
    );
  }
  if (!rateOk('cb:' + tg, 20)) return; // eski tugmalarni ketma-ket bosib faollik yig'ish
  const u = await getUser(S, tg);
  if (!u || !chat) return;
  const tmp = tmpOf(u);
  // 13.12: sodda bot tugmalari
  if (d === 'm_kb' || d.startsWith('kbo_')) {
    const r = d === 'm_kb' ? await kitobMsg(S, tg) : await kitobTolov(S, tg, u.name || q.from.first_name, d.slice(4));
    return say(env, chat, r.text, r.kb);
  }
  if (d === 'm_yo' || d.startsWith('yq_')) {
    const r = d === 'm_yo' ? yordamMsg() : yordamJavob(d.slice(3));
    return say(env, chat, r.text, r.kb);
  }
  if (d.startsWith('l_') && LANGS.includes(d.slice(2))) {
    u.lang = d.slice(2);
    const L = u.lang;
    if (u.st === 'lang') {
      u.st = 'app';
      await saveUser(S, u);
      await say(env, chat, t(L, 'langSet'), { remove_keyboard: true });
      return say(env, chat, t(L, 'welcomeApp'), appKb(env, L));
    } // v30: telefon so'ralmaydi — ro'yxat ilovada
    await saveUser(S, u);
    return say(
      env,
      chat,
      t(L, 'langSet'),
      u.st !== 'ok' ? undefined : u.r === 't' ? teacherKb(env, L) : menuKb(env, L, u.gr),
    );
  }
  const L = u.lang;
  // 10.11: to'lov, ustoz arizasi, profil ajratish — faqat SAYT_ADMINS (tugma ma'lumotini istalgan kishi yubora oladi)
  if (/^(pa|pr|tg|ta|tn|ux)_/.test(d) && u.r === 't' && !siteAdmin(S, tg, u))
    return tgApi(env, 'answerCallbackQuery', {
      callback_query_id: q.id,
      text: 'Bu amal faqat admin uchun',
      show_alert: true,
    }).catch(() => {});
  if ((d.startsWith('pa_') || d.startsWith('pr_')) && u.r === 't')
    return teacherDecide(S, env, q, d.startsWith('pa_'), d.slice(3));
  if (/^t[gan]_/.test(d) && u.r === 't') return tchReqCb(S, env, q, d); // v23: ustoz so'rovi — guruh tanlash / tasdiqlash / rad
  if (d.startsWith('ux_') && u.r === 't') {
    // v23: PINsiz ulangan profilni ajratish (boshqa odam bo'lsa)
    const x = await getUser(S, Number(d.slice(3)));
    if (!x || x.r !== 's') return;
    await S.db.batch([
      S.db.prepare("UPDATE tg_user SET st = 'name', pk = NULL, name = NULL, tmp = '{}' WHERE tg = ?").bind(x.tg),
      S.db.prepare('DELETE FROM mem WHERE tg = ? AND pk = ?').bind(x.tg, x.pk || ''),
    ]);
    await stokDropFor(S, x.tg); // v31: ajratilgan profil «Bu sizmisiz?» da yana chiqadi
    enqueue(S, [msg(x.tg, t(x.lang, 'askName'))]);
    try {
      await tgApi(env, 'editMessageReplyMarkup', {
        chat_id: chat,
        message_id: q.message.message_id,
        reply_markup: { inline_keyboard: [] },
      });
    } catch {}
    return say(env, chat, '✅ Ajratildi: ' + escHtml(x.name || '') + '. Talabadan ismini qayta yozish so‘raldi.');
  }
  if ((d.startsWith('ts:') || d.startsWith('tc:')) && (u.r === 't' || u.r === 'w')) return tSeminarCb(S, q, u); // v16: botdan seminar boshqarish
  if (/^(pq1|pqg|pqn|gja|gjn|mg)_/.test(d) && (u.r === 't' || u.r === 'w')) return joinReqCb(S, env, q, u, d); // v32: kirish so'rovi — bir bosishda
  if (u.st === 'ok' && u.pk) {
    if (d === 'qn') return quizMore(S, u);
    if (/^(sm_|sl_)/.test(d) || ['sc', 'sx', 'sr'].includes(d)) return seriesCb(S, u, d);
    if (d === 'dt') return detStart(S, u);
    if (d === 'dl') return detList(S, u);
    if (d.startsWith('ds_')) return detStart(S, u, d.slice(3));
    if (d.startsWith('dc_')) {
      const [, id, k] = d.split('_');
      return detClue(S, u, id, Number(k));
    }
    if (d.startsWith('da_')) {
      const [, id, i] = d.split('_');
      return detAccuse(S, u, id, Number(i));
    }
  }
  if (d === 'qa') {
    const tm = tmpOf(u);
    tm.ask = now();
    u.tmp = JSON.stringify(tm);
    await saveUser(S, u);
    return say(env, chat, t(L, 'askQ'));
  }
  // v34: yillik — pcy/pmy/psy; eski semestr tugmalari (pcs/pms/pss) ham yillikka
  if (/^p[cms](|[sy])$/.test(d)) {
    if (u.st === 'ok') await markPay(S, u);
    const k = d.length > 2 ? 'y' : 'm',
      f = { c: payCardMsg, m: payPaymeMsg, s: payStarsMsg }[d[1]];
    const r = await f(S, u, k);
    return say(env, chat, r.text, r.kb);
  } // 09.10: Payme — asosiy usul; 12.10: Telegram Stars
  if (d.startsWith('g_') && u.st === 'group' && isGroup(d.slice(2))) {
    u.gr = d.slice(2);
    u.st = 'name';
    await saveUser(S, u);
    return say(env, chat, t(L, 'askName'));
  }
  if (d.startsWith('p_') && u.st === 'pick') {
    const name = d === 'p_n' ? tmp.name : (tmp.opts || [])[Number(d.slice(2))];
    if (!name) return;
    return askPin(S, env, u, chat, name);
  }
  if (d.startsWith('o_') && OPTS.includes(d.slice(2)) && u.st === 'ok') {
    const o = optOf(u);
    o[d.slice(2)] = o[d.slice(2)] ? 0 : 1;
    u.opt = JSON.stringify(o);
    await saveUser(S, u);
    return tgApi(env, 'editMessageReplyMarkup', {
      chat_id: chat,
      message_id: q.message.message_id,
      reply_markup: setKb(L, o),
    });
  }
}

// v32: ustoz botda kirish so'rovini hal qiladi — seminar (pq*) yoki havola (gj*); faqat o'z guruhi (admin — hammasi)
async function joinReqCb(S, env, q, u, d) {
  const chat = q.message?.chat?.id,
    [k, ...rest] = d.split('_'),
    done = txt => {
      tgApi(env, 'editMessageReplyMarkup', {
        chat_id: chat,
        message_id: q.message.message_id,
        reply_markup: { inline_keyboard: [] },
      }).catch(() => {});
      return say(env, chat, txt);
    };
  const mine = async gr => u.r === 't' || (await myGroups(S, u)).includes(gr);
  if (k.startsWith('pq')) {
    const room = rest[0],
      sid = rest.slice(1).join('_'),
      rm = await S.get('rm_' + room);
    if (!rm || !(await mine(rm.gr))) return say(env, chat, 'Ruxsat yo‘q.');
    const { ADMIN_ROOM } = await import('./room.mjs');
    const r =
      k === 'pqn'
        ? await ADMIN_ROOM['ses.reject'](S, { room, sid })
        : await ADMIN_ROOM['ses.approve'](S, { room, sid, add: k === 'pqg' ? 1 : 0 });
    return done(
      r.ok
        ? k === 'pqn'
          ? '❌ Rad etildi.'
          : k === 'pqg'
            ? '✅ ' + escHtml(r.name) + ' guruhga qo‘shildi (' + escHtml(r.team) + ').'
            : '✅ ' + escHtml(r.name) + ' bugungi seminarga kiritildi.'
        : 'Xato: ' + (r.err || '?'),
    );
  }
  if (k === 'mg') {
    // masofaviy dars hisoboti: mehmonni guruh ro'yxatiga (21.10 poll)
    const L = await S.get('mg_' + rest.slice(0, -1).join('_')),
      x = L?.list?.[Number(rest.at(-1))]; // id = XONA_ts
    if (!x) return say(env, chat, 'Ma’lumot topilmadi.');
    if (!(await mine(L.gr))) return say(env, chat, 'Ruxsat yo‘q.');
    const { rosterAddOne } = await import('./roster.mjs'),
      r = await rosterAddOne(S, L.gr, x.n, (await groupCfg(S, L.gr)).teams?.[0] || ''); // masofaviyda «jamoa» = ism — guruhning 1-jamoasiga, ustoz keyin ko'chiradi
    return say(
      env,
      chat,
      r.ok
        ? '✅ ' + escHtml(r.name) + ' ' + escHtml(L.gr) + '-guruh ro‘yxatiga qo‘shildi (' + escHtml(r.team) + ').'
        : 'Xato: ' + (r.err === 'name' ? 'familiya va ism to‘liq emas' : r.err || '?'),
    );
  }
  const id = rest.join('_'),
    rq = await S.get('gj_' + id);
  if (!rq) return say(env, chat, 'So‘rov topilmadi yoki hal qilingan.');
  if (!(await mine(rq.gr))) return say(env, chat, 'Ruxsat yo‘q.');
  const { ADMIN_A31 } = await import('./a31.mjs'),
    r = await ADMIN_A31['mem.jreq'](S, { gr: rq.gr, id, ok: k === 'gja' ? 1 : 0 });
  return done(
    r.ok
      ? k === 'gja'
        ? '✅ ' + escHtml(rq.name) + ' ' + escHtml(rq.gr) + '-guruhga qo‘shildi.'
        : '❌ Rad etildi.'
      : 'Xato: ' + (r.err || '?'),
  );
}

// Guruh chatida: o'qituvchi "/bind 105" — chatni guruhga bog'laydi
async function onGroupMsg(S, env, m) {
  // v13: guruh supergroupga aylandi — bog'lanish yangi chat id ga ko'chadi
  if (m.migrate_to_chat_id)
    return S.db.prepare('UPDATE tg_chat SET chat = ? WHERE chat = ?').bind(m.migrate_to_chat_id, m.chat.id).run();
  if (m.migrate_from_chat_id)
    return S.db.prepare('UPDATE tg_chat SET chat = ? WHERE chat = ?').bind(m.chat.id, m.migrate_from_chat_id).run();
  const text = String(m.text || '').trim();
  if (!/^\/bind(@\w+)?(\s|$)/.test(text)) return;
  const u = await getUser(S, m.from.id),
    L = u?.lang || 'uz';
  // 16.11: guruh chatiga texnik javob tushmaydi — xato yozgan odamning shaxsiy chatiga (bot bilan yozishmagan bo'lsa — jim)
  if (!u || (u.r !== 't' && u.r !== 'w')) return say(env, m.from.id, t(L, 'chatNo')).catch(() => {});
  const g = text.split(/\s+/)[1] || '',
    mine = await myGroups(S, u);
  if (!isGroup(g) || !mine.includes(g))
    return say(
      env,
      m.from.id,
      '«' +
        escHtml(str(m.chat.title, 80) || 'Guruh') +
        '» chatini bog‘lash uchun guruh raqamini yozing: ' +
        (mine.map(x => '/bind ' + x).join(', ') || 'sizga hali guruh biriktirilmagan — adminga yozing.'),
    ).catch(() => {});
  await S.db
    .prepare(
      'INSERT INTO tg_chat (gr, chat, title, ts) VALUES (?, ?, ?, ?) ON CONFLICT(gr) DO UPDATE SET chat = excluded.chat, title = excluded.title, ts = excluded.ts',
    )
    .bind(g, m.chat.id, str(m.chat.title, 80), now())
    .run();
  await say(env, m.chat.id, t(L, 'chatBound', { g }));
  return say(env, m.chat.id, inviteText(g), inviteKb(await inviteLink(S, g))); // 06.10: guruh chatiga taklif (16.11: havola obyekt emas, matn)
}
// 06.10: guruhga taklif — havola bosilsa guruh avtomatik tanlanadi, faqat telefon va ism so'raladi
// v31: ustozning maxfiy guruh havolasi (startapp=j_<kod>; «Yangi havola» bilan almashadi) — guruhga qo'shiladi va jamoa tanlanadi
const inviteLink = async (S, g) => (await PUBLIC_A31L())['grp.link'](S, { gr: g }).then(r => r.url);
const PUBLIC_A31L = async () => (await import('./a31.mjs')).ADMIN_A31;
const inviteText = g =>
  '📣 <b>' +
  escHtml(g) +
  '-guruh talabalari!</b>\n\nDOYSE — seminarlar, kunlik mashq va musobaqalar. Qo‘shilish 30 soniya: pastdagi tugmani bosing → ism-familiya → jamoangizni tanlang. Natijalaringiz saqlanadi.';
const inviteKb = link => ({ inline_keyboard: [[{ text: '🚀 Guruhga qo‘shilish', url: link }]] });
async function inviteCmd(S, u, chat) {
  const env = S.env || {};
  for (const g of await myGroups(S, u)) {
    const link = await inviteLink(S, g);
    // 16.11: maxfiy havola uchinchi tomon QR xizmatiga yuborilmaydi; QR — panelda (Guruhim → Taklif)
    await say(
      env,
      chat,
      '🔗 <b>' +
        escHtml(g) +
        '-guruh taklif havolasi</b>\n' +
        escHtml(link) +
        '\n\nGuruh chatiga yuboring. Bosgan talaba shu guruhga qo‘shiladi va jamoasini tanlaydi. QR kod — panelda: Guruhim → Taklif.\n<i>Guruh chatiga botni qo‘shib, /bind ' +
        escHtml(g) +
        ' yozsangiz — taklif xabari o‘zi chiqadi.</i>',
    );
    await say(env, chat, inviteText(g), inviteKb(link));
  }
}

// ---------- o'qituvchi ----------
async function teacherLink(S, env, u, chat, code) {
  const c = await S.get('tgcode'),
    L = u.lang || 'uz';
  if (!c || c.exp < now() || !code || (await sha('tc|' + code.toUpperCase())) !== c.h)
    return say(env, chat, t(L, 'tBadCode'));
  if (!c.tid && !isAdminTg(S, u.tg))
    return say(env, chat, '⛔ Bu kod faqat admin akkauntini ulash uchun. Ustoz bo‘lish uchun: /start ustoz'); // 10.11: kod sarflanmaydi
  await S.del('tgcode');
  if (c.tid) {
    // v20: seminarchi ustoz
    const T = (await S.get('tch', [])).find(x => x.id === c.tid);
    if (!T) return say(env, chat, t(L, 'tBadCode'));
    Object.assign(u, {
      r: 'w',
      st: 'ok',
      gr: null,
      name: T.name,
      pk: null,
      ts: now(),
      opt: JSON.stringify({ ...optOf(u), tid: T.id, adm: 0 }),
    });
    await saveUser(S, u);
    await tgApi(env, 'setChatMenuButton', {
      chat_id: chat,
      menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: appUrl(env) } },
    });
    return say(
      env,
      chat,
      '✅ ' +
        escHtml(T.name) +
        ', bot ulandi. Guruhlaringiz: ' +
        escHtml((T.groups || []).join(', ')) +
        '.\nHammasi pastdagi «Doyse» tugmasida. Seminar hisobotlari, kirish so‘rovlari va halollik ogohlantirishlari shu yerga keladi.',
      teacherKb(env, L),
    );
  }
  Object.assign(u, {
    r: 't',
    st: 'ok',
    gr: null,
    name: 'Shtab',
    pk: null,
    ts: now(),
    opt: JSON.stringify({ ...optOf(u), adm: 0 }),
  });
  await saveUser(S, u);
  await tgApi(env, 'setChatMenuButton', {
    chat_id: chat,
    menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: appUrl(env) } },
  });
  await tgApi(env, 'setMyCommands', {
    commands: T_CMDS.map(([command, description]) => ({ command, description })),
    scope: { type: 'chat', chat_id: chat },
  }).catch(() => {});
  return say(
    env,
    chat,
    t(L, 'tLinked') +
      '\n\n🎓 /seminar — seminarni botdan ochish va boshqarish\n📋 /hisobot — bugungi hisobot (har kuni 21:00 da avtomatik)',
    teacherKb(env, L),
  );
}

// ---------- v23: ustozni kodsiz/parolsiz qo'shish ----------
// Ustoz t.me/<bot>?start=ustoz ni bosadi → adminlarga so'rov (Telegram ismi, @username) guruh tugmalari bilan → ✅ → r = 'w' (seminarchi ustoz).
// So'rov kv: tq_<tg> = {tg, name, un, groups[], ts}. Panel: tch.reqs / tch.approve / tch.reject.
const tqKb = r => ({
  inline_keyboard: [
    ...(r.src === 'sayt'
      ? []
      : chunk(
          GROUPS.filter(g => g !== 'MEHMON').map(g => ({
            text: ((r.groups || []).includes(g) ? '✅ ' : '') + g,
            callback_data: 'tg_' + r.tg + '_' + g,
          })),
          3,
        )), // 14-poll: saytdan kelgan ustoz — o'z sinflari, guruh tanlanmaydi
    [
      { text: '✔️ Tasdiqlash', callback_data: 'ta_' + r.tg },
      { text: '❌ Rad etish', callback_data: 'tn_' + r.tg },
    ],
  ],
});
const tqText = r =>
  '🧑‍🏫 <b>Ustoz so‘rovi</b>' +
  (r.src === 'sayt' ? ' · sayt' : '') +
  (r.prem ? ' · ⭐ Premium' : '') +
  '\n<a href="tg://user?id=' +
  r.tg +
  '">' +
  escHtml(r.name) +
  '</a>' +
  (r.un ? ' @' + escHtml(r.un) : '') +
  (r.tel ? '\n📞 ' + escHtml(r.tel) : '') +
  (r.ish ? '\n🏛 ' + escHtml(r.ish) : '') +
  ((r.ijt || []).length ? '\n🔗 ' + r.ijt.map(escHtml).join('\n🔗 ') : '') +
  (r.taklif ? '\n💬 ' + escHtml(r.taklif) : '') +
  '\nGuruhlarini belgilang va tasdiqlang.';
// 16.11: rad javobida sabab (bo'lsa) va bitta keyingi qadam
const tchNoText = why =>
  'Ustozlik so‘rovingiz tasdiqlanmadi.' +
  (why ? '\nSabab: ' + escHtml(why) : '') +
  '\n\nIsh joyingiz va guruhlaringizni ko‘rsatib, doyse.uz → «Ustoz bo‘lish» orqali qayta ariza yuboring.';
// 8-poll: saytdagi «Ustoz bo'lish» arizasi ham adminlarga shu tugmalar bilan boradi
export async function tchNotify(S, r) {
  const results = await adminRows(S);
  enqueue(
    S,
    results.map(a => msg(a.tg, tqText(r), tqKb(r))),
  );
}
async function tchRequest(S, env, u, chat, from) {
  if (u.r === 't' || u.r === 'w')
    return say(env, chat, '🧑‍🏫 Siz allaqachon ustoz sifatida ulangansiz.', teacherKb(env, u.lang));
  const r = {
    tg: u.tg,
    name: [from?.first_name, from?.last_name].filter(Boolean).join(' ').slice(0, 60) || 'Ustoz',
    un: from?.username || '',
    groups: [],
    ts: now(),
  };
  await S.set('tq_' + u.tg, r);
  const results = await adminRows(S);
  enqueue(
    S,
    results.map(a => msg(a.tg, tqText(r), tqKb(r))),
  );
  return say(
    env,
    chat,
    '📨 So‘rovingiz adminga yuborildi. Tasdiqlangach shu yerga xabar keladi va «📲 Panel» ochiladi.',
  );
}
export async function tchAdd(S, env, tg, groups, name) {
  const u = await getUser(S, tg);
  if (!u) return { err: 'none' };
  groups = [...new Set((groups || []).map(String).filter(g => isGroup(g)))];
  if (!groups.length) return { err: 'groups' };
  const L = await S.get('tch', []),
    T = { id: rnd(8), name: String(name || u.name || 'Ustoz').slice(0, 60), groups, at: now(), on: 1, tg };
  L.push(T);
  await S.set('tch', L);
  if (u.pk) await stokDropFor(S, tg);
  Object.assign(u, {
    r: 'w',
    st: 'ok',
    gr: null,
    name: T.name,
    pk: null,
    ts: now(),
    tmp: '{}',
    opt: JSON.stringify({ ...optOf(u), tid: T.id, adm: 0 }),
  });
  await saveUser(S, u);
  await S.del('tq_' + tg);
  if (env.BOT_TOKEN)
    await tgApi(env, 'setChatMenuButton', {
      chat_id: tg,
      menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: appUrl(env) } },
    }).catch(() => {}); // 16.11 kech (egasi): ustoz ham Mini App'da talabadek
  if (hasBot(S))
    enqueue(S, [
      msg(
        tg,
        '✅ ' +
          escHtml(T.name) +
          ', siz Doyse ustozisiz. Guruhlaringiz: ' +
          escHtml(groups.join(', ')) +
          '.\n\n«Doyse» tugmasi — bugungi holat, seminar, guruhingiz, profil.',
        teacherKb(env, u.lang),
      ),
      msg(tg, T_GUIDE),
    ]);
  return { ok: 1, id: T.id };
}
async function tchReqCb(S, env, q, d) {
  const [k, tgs, g] = d.split('_'),
    tg = Number(tgs),
    chat = q.message?.chat?.id,
    mid = q.message?.message_id;
  const r = await S.get('tq_' + tg);
  const done = text =>
    tgApi(env, 'editMessageText', { chat_id: chat, message_id: mid, text, parse_mode: 'HTML' }).catch(() => {});
  if (!r) return done('ℹ️ So‘rov allaqachon ko‘rib chiqilgan.');
  if (k === 'tg') {
    const s = new Set(r.groups || []);
    s.has(g) ? s.delete(g) : s.add(g);
    r.groups = [...s];
    await S.set('tq_' + tg, r);
    return tgApi(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: mid, reply_markup: tqKb(r) }).catch(
      () => {},
    );
  }
  if (k === 'tn') {
    await S.del('tq_' + tg);
    if (hasBot(S)) enqueue(S, [msg(tg, tchNoText(''))]);
    return done('❌ Rad etildi: ' + escHtml(r.name));
  }
  if (r.src === 'sayt') {
    await ustAdd(S, tg, r);
    if (hasBot(S))
      enqueue(S, [msg(tg, '✅ Arizangiz tasdiqlandi. doyse.uz → Ustoz bo‘limida sinf ochishingiz mumkin.')]);
    return done('✅ Ustoz (sayt): ' + escHtml(r.name));
  }
  if (!(r.groups || []).length)
    return tgApi(env, 'answerCallbackQuery', {
      callback_query_id: q.id,
      text: 'Avval guruh(lar)ni belgilang',
      show_alert: true,
    }).catch(() => {});
  const x = await tchAdd(S, env, tg, r.groups, r.name);
  return done(
    x.ok ? '✅ Ustoz qo‘shildi: ' + escHtml(r.name) + ' · ' + escHtml(r.groups.join(', ')) : '⚠️ Xato: ' + x.err,
  );
}

async function statusText(S) {
  const c = await S.db
    .prepare(
      "SELECT (SELECT COUNT(*) FROM arch) a, (SELECT COUNT(*) FROM tg_user WHERE r = 's' AND st = 'ok') u, (SELECT COUNT(*) FROM tg_user WHERE blocked = 1) b, (SELECT COUNT(*) FROM tg_user WHERE blocked = 2) ns",
    )
    .first();
  const rooms = [];
  for (const g of GROUPS) {
    const code = await S.get('or_' + g, '');
    if (code) rooms.push(g + ': ' + code);
  }
  return (
    '🖥 <b>Doyse</b> · ' +
    dayTK() +
    '\n\nArxiv: ' +
    c.a +
    '\nBotdagi talabalar: ' +
    c.u +
    (c.b ? ' (bloklagan: ' + c.b + ')' : '') +
    (c.ns ? ' (/start bosmagan: ' + c.ns + ')' : '') +
    '\nJonli xonalar: ' +
    (rooms.join(', ') || '—')
  );
}

async function backupJson(S) {
  const { results: kv } = await S.db
    .prepare(
      "SELECT k, v FROM kv WHERE (k >= 'cfg_' AND k < 'cfg_\uffff') OR (k >= 'lg_' AND k < 'lg_\uffff') OR k = 'groups'",
    )
    .all();
  const { results: arch } = await S.db.prepare('SELECT id, gr, ts, json FROM arch').all();
  const { results: prog } = await S.db.prepare('SELECT k, ts, json, ph FROM prog').all();
  const { results: sub } = await S.db.prepare('SELECT * FROM sub').all(),
    { results: pay } = await S.db.prepare('SELECT * FROM pay').all(); // v13: obuna va to'lovlar ham
  return (
    '{"app":"Doyse","v":14,"at":' +
    now() +
    ',"kv":[' +
    kv.map(r => '[' + JSON.stringify(r.k) + ',' + r.v + ']').join(',') +
    '],"arch":[' +
    arch
      .map(
        r =>
          '{"id":' +
          JSON.stringify(r.id) +
          ',"gr":' +
          JSON.stringify(r.gr) +
          ',"ts":' +
          (Number(r.ts) || 0) +
          ',"json":' +
          r.json +
          '}',
      )
      .join(',') +
    '],"prog":[' +
    prog
      .map(
        r =>
          '{"k":' +
          JSON.stringify(r.k) +
          ',"ts":' +
          (Number(r.ts) || 0) +
          ',"ph":' +
          JSON.stringify(r.ph || null) +
          ',"json":' +
          r.json +
          '}',
      )
      .join(',') +
    '],"sub":' +
    JSON.stringify(sub) +
    ',"pay":' +
    JSON.stringify(pay) +
    '}'
  );
}
// v14: zaxira fayli — 1,5 MB dan katta bo'lsa gzip (.json.gz); TgOutbox qatoriga yozilmaydi, to'g'ridan-to'g'ri yuboriladi
const BK_GZ = 1.5e6;
async function backupFile(S) {
  const text = await backupJson(S),
    name = 'DOYSE_zaxira_' + dayTK() + '.json';
  if (text.length <= BK_GZ || typeof CompressionStream === 'undefined') return { name, text };
  const data = new Uint8Array(
    await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(),
  );
  return { name: name + '.gz', data, type: 'application/gzip', gz: 1 };
}
async function sendBackup(S, env, chat, cap, f) {
  f = f || (await backupFile(S));
  return tgApi(
    env,
    'sendDocument',
    {
      _i: 1,
      chat_id: chat,
      caption: (cap || 'Doyse zaxira · ' + dayTK()) + (f.gz ? '\n(gzip: oching — 7-Zip / «gunzip»)' : ''),
    },
    f,
  );
}

async function meText(S, u) {
  const { results } = await S.db.prepare('SELECT json FROM arch WHERE gr = ?').bind(u.gr).all();
  let s = 0,
    p = 0,
    ok = 0,
    n = 0;
  const me = String(u.name).toLowerCase();
  for (const r of results) {
    let rec;
    try {
      rec = JSON.parse(r.json);
    } catch {
      continue;
    }
    const x = (rec.studs || []).find(y => String(y.n).toLowerCase() === me);
    if (!x) continue;
    s++;
    p += Number(x.p) || 0;
    ok += (x.ok.match(/1/g) || []).length;
    n += (x.ok.match(/[01]/g) || []).length;
  }
  const pr = u.pk ? await S.db.prepare('SELECT json FROM prog WHERE k = ?').bind(u.pk).first() : null;
  let xp = 0;
  try {
    xp = pr ? JSON.parse(pr.json).xp || 0 : 0;
  } catch {}
  return t(u.lang, 'me', {
    n: u.name,
    g: u.gr,
    s: s || t(u.lang, 'noData'),
    p: Math.round(p * 10) / 10,
    k: n ? Math.round((ok / n) * 100) : 0,
    x: xp,
  });
}

// ---------- Mini App: initData tekshiruvi ----------
async function hmac(key, data) {
  const k = await crypto.subtle.importKey(
    'raw',
    typeof key === 'string' ? new TextEncoder().encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
}
const hex = a => [...a].map(b => b.toString(16).padStart(2, '0')).join('');
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}; // vaqtga chidamli
// 16.11: imzo 24 soat amal qiladi (avval 7 kun — o'g'irlangan initData bir hafta ishlardi)
export async function checkInitData(init, token, maxAge = 864e5) {
  if (!token || typeof init !== 'string' || init.length > 4096) return null;
  const p = new URLSearchParams(init),
    hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  const calc = hex(await hmac(await hmac('WebAppData', token), dcs));
  if (!same(calc, hash)) return null;
  if (now() - Number(p.get('auth_date') || 0) * 1000 > maxAge) return null;
  let user = null;
  try {
    user = JSON.parse(p.get('user') || 'null');
  } catch {}
  return user?.id ? { user, start: p.get('start_param') || '' } : null;
}

// Brauzer (Telegramsiz): sayt sessiyasi egasi uchun checkInitData o'tadigan satr — tg.* amallari ikki eshik uchun bitta bo'lib qoladi
// start — Mini App kirish parametri (25.11: A+ bot imzosi qayta imzolanganda start_param yo'qolmasin)
export async function signInitData(token, user, start) {
  const ad = Math.floor(now() / 1000),
    uj = JSON.stringify(user),
    p = { auth_date: String(ad), ...(start ? { start_param: String(start) } : {}), user: uj },
    dcs = Object.keys(p)
      .sort()
      .map(k => k + '=' + p[k])
      .join('\n');
  return new URLSearchParams({ ...p, hash: hex(await hmac(await hmac('WebAppData', token), dcs)) }).toString();
}

// 09.12 (egasi, DOY-0043): botni boshlagan yoki A+ da bor odamdan ism qayta so'ralmaydi — fanga o'zi yoziladi (saytdagi web.fans kabi).
// Seminar/sinf QR i — istisno: jurnalga to'liq familiya-ism kerak (tg.reg).
async function knownJoin(S, d, u, cls) {
  if (cls || d.start.startsWith('hub_dhnc_') || (u && u.r !== 's')) return u;
  const tg = d.user.id,
    ap = await aplusAdopt(S, tg);
  if (!u && !ap && !(await S.get('apx_' + tg))?.has) return u;
  const ref = d.start.startsWith('ref_') ? d.start.slice(4, 16) : u && tmpOf(u).ref,
    tgName = cleanName([d.user.first_name, d.user.last_name].filter(Boolean).join(' ')).slice(0, 40),
    fan = (await fanList(S)).find(f => f.st === 'open')?.id || '';
  await webJoin(S, tg, (await nameOfTg(S, tg, u?.name)) || tgName, fan);
  const n = await getUser(S, tg);
  if (ref && n?.pk) await refRegister(S, n.pk, ref);
  return n;
}

export const PUBLIC_TG = {
  // Shtab Telegram ichida, parolsiz (imzolangan initData, 24 soat): seminarchi ustoz ('w') — o'z guruhlari tokeni;
  // to'liq admin tokeni — faqat SAYT_ADMINS dagi r='t' akkaunt (10.11, egasi qarori: «faqat menga»).
  async 'tg.alogin'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN, 864e5);
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    if (u && u.r === 'w' && u.st === 'ok' && !u.blocked) {
      // v20: seminarchi ustoz — faqat o'z guruhlari (parolsiz, bot orqali)
      const tid = optOf(u).tid,
        T = (await S.get('tch', [])).find(x => x.id === tid && x.on !== 0);
      return T ? { ...(await issueToken(S, T.id)), name: T.name, groups: T.groups } : { err: 'noteacher' };
    }
    if (!u || u.r !== 't' || u.st !== 'ok' || u.blocked) return { err: 'noteacher' };
    // 'noteacher' emas: mijoz uni talaba ilovasiga yo'naltiradi, u esa r='t' ni panelga qaytaradi (tg.auth teacher:1) — cheksiz aylanish
    if (!siteAdmin(S, d.user.id, u)) return { err: 'noadmin' };
    return issueToken(S);
  },

  // Mini App ochilganda: Telegram foydalanuvchisi -> talaba profili + token.
  // v31: profil = Telegram + fan (a'zolik). Ochiladigan fan: b.fan (mijoz eslab qolgan) → oxirgisi (enl_) → birinchisi. Seminar QR / ustoz havolasi — guruhga qo'shiladi
  // Yagona tizim (04.11, B varianti): profil ekranidagi «Profil ID» + «Mening loyihalarim». Hub sozlanmagan / xato bo'lsa — hub: null
  async 'hub.me'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    if (!u || u.st !== 'ok' || S.dev) return { ok: 1, hub: null };
    const r = await hubResolve(S.env, u.tg, u.name, '');
    return {
      ok: 1,
      hub: r ? { profile_no: r.profile_no ?? null, apps: Array.isArray(r.projects) ? r.projects : [] } : null,
    };
  },
  async 'tg.auth'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    let u = await getUser(S, d.user.id);
    const room = d.start.startsWith('r_')
      ? d.start
          .slice(2)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 6)
      : '';
    if (!u || u.st !== 'ok') u = await knownJoin(S, d, u, room || b.room || b.cls);
    if (!u || u.st !== 'ok') return { err: 'noreg', bot: S.env?.BOT_USERNAME || '' };
    // Mini App ochilishi (tgBoot — har ochilishda bir marta); tg.reg dan ichki chaqiruv (_reg) — sanalmaydi
    if (!b._reg) hubLater(S, u.tg, u.name, d.start); // yagona ID: A+ / Ilmiy bilan bitta odam (fon, D1 ga tegmaydi)
    if (!b._reg)
      ev(S, { tg: u.tg }, 'app.opened', {
        entry: 'tg_miniapp',
        start_kind: (/^[a-z]+/.exec(d.start) || ['direct'])[0].slice(0, 12),
        $set: { role: ROLE[u.r] || u.r, lang: u.lang },
      });
    // 16.11 (egasi): ustoz/admin Mini App'da o'z talaba profili bilan, talabadek (avval: teacher:1 → panel/demo). Profili bo'lmasa quyida guruhsiz JH ochiladi;
    // rol (r='t'/'w') va panel huquqlari o'zgarmaydi — staff/adm faqat Profil'dagi «Ustoz paneli»/«Admin» tugmalari uchun
    const sf = {
      ...(u.r === 't' || u.r === 'w' ? { staff: u.r, ...(siteAdmin(S, u.tg, u) ? { adm: 1 } : {}) } : {}),
      ...(b._bot === 'aplus' ? { ap: 1 } : {}), // 25.11: A+ bot ochdi — Mini App «Milliy sertifikat» rejimida (index.mjs)
    };
    await memEnsure(S, u.tg);
    const rc =
      room ||
      String(b.room || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);
    if (rc) {
      const x = await enrollForRoom(S, u, rc);
      if (x) return { ...x, room, ...sf };
    }
    let jfio = '';
    // ustoz havolasi — bir marta (jd_<tg>_<kod>): chiqarilgan talaba eski havolani qayta ochsa qo'shilmaydi
    if (
      d.start.startsWith('j_') &&
      !b.nojoin &&
      (
        await S.db
          .prepare("INSERT OR IGNORE INTO kv (k, v) VALUES (?, '1')")
          .bind('jd_' + u.tg + '_' + d.start.slice(2, 18))
          .run()
      ).meta.changes > 0
    ) {
      const { PUBLIC_A31 } = await import('./a31.mjs');
      const x = await PUBLIC_A31['tg.join'](S, { init: b.init, code: d.start.slice(2) });
      if (x.ok) return x;
      if (x.err === 'fio') {
        await S.del('jd_' + u.tg + '_' + d.start.slice(2, 18));
        jfio = d.start.slice(2, 18);
      }
    } // 12.11: ism-familiya so'raladi — ilova shu kod bilan qayta qo'shiladi
    // v32 (poll #12, #20): yopiq fan («Tez orada») profili saqlanadi, lekin talaba ochiq fanga (JH) o'tadi
    const open = new Set((await fanList(S)).filter(f => f.st === 'open').map(f => f.id));
    let L = (await enrollments(S, u.tg)).filter(x => open.has(x.fan));
    if (!L.length) {
      await fanEnsure(S, u, open.has(await fanOf(S, u.gr || 'MEHMON')) ? await fanOf(S, u.gr || 'MEHMON') : 'jh');
      L = (await enrollments(S, u.tg)).filter(x => open.has(x.fan));
    }
    const want =
      String(b.fan || '') || (b.gr ? await fanOf(S, String(b.gr)) : '') || (await S.get('enl_' + u.tg)) || '';
    const e = L.find(x => x.fan === want || x.gr === want) || L.find(x => x.pk === u.pk) || L[0];
    if (!e) return { err: 'noreg', bot: S.env?.BOT_USERNAME || '' };
    // 26.11 (egasi 3-poll): «Shtab» — bot admin/ustoz kodida yozgan texnik nom; profil, reyting va o'yin muallifida Telegram ismi chiqsin
    if (e.name === 'Shtab') {
      const nm = cleanName([d.user.first_name, d.user.last_name].filter(Boolean).join(' ')).slice(0, 40);
      if (nm && nm !== 'Shtab') e.name = (await memPatch(S, e.pk, { name: nm }))?.name || nm;
    }
    return { ...(await useEnroll(S, u, e)), needTeam: 0, room, ...(jfio ? { jfio } : {}), ...sf }; // v31: oddiy ochilishda jamoa so'ralmaydi (faqat havola/QR bilan qo'shilganda yoki seminar lobbisida)
  },
  // 10.10 (poll #7): talaba telefonidagi JS xatosi / kirishda qolib ketish — kunlik xulosa uchun (kv cerr_<kun>, 200 tagacha)
  async cerr(S, b) {
    if (!rateOk('cerr', 60)) return { ok: 1 }; // D1 ni tejash: bitta isolate'da 10 soniyada 60 tagacha
    const k = 'cerr_' + dayTK(),
      L = (await S.get(k, [])) || [];
    if (L.length >= 200) return { ok: 1 };
    L.push({ t: now(), k: str(b.k, 20), m: str(b.m, 300), u: str(b.u, 80), gr: str(b.gr, 12) });
    await S.set(k, L);
    return { ok: 1 };
  },

  // v31 (poll #2, #11, #21): ro'yxatdan o'tish ilova ichida — faqat familiya-ism. Fan: havoladan (f_<fan>, DHN QR) yoki Jinoyat huquqi.
  // Telegramga ulanmagan eski profil (sayt PIN) shu ism bilan bo'lsa — {similar:[{pk, name, gr}]} → «Bu sizmisiz?» → b.pick = pk (natijalar qo'shiladi)
  async 'tg.reg'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const tg = d.user.id;
    if (!rateOk('treg:' + tg, 12)) return { err: 'rate' };
    let u = await getUser(S, tg);
    if (u && u.st === 'ok') return PUBLIC_TG['tg.auth'](S, b);
    if (u && u.r !== 's') return { err: 'role' };
    const st = d.start,
      rmGr = st.startsWith('r_')
        ? (
            await S.get(
              'rm_' +
                st
                  .slice(2)
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, '')
                  .slice(0, 6),
            )
          )?.gr
        : null;
    let fan =
      st.startsWith('f_') && FAN_DEF[st.slice(2)]
        ? st.slice(2)
        : rmGr && isGroup(rmGr)
          ? await fanOf(S, rmGr)
          : st.startsWith('hub_dhnc_') ||
              (b.cls &&
                (await S.get(
                  'dhc_' +
                    String(b.cls)
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 6),
                )))
            ? 'dhn'
            : st.startsWith('j_')
              ? await fanOf(
                  S,
                  (await S.get(
                    'jt_' +
                      st
                        .slice(2)
                        .replace(/[^A-Za-z0-9]/g, '')
                        .slice(0, 16),
                  )) || 'MEHMON',
                )
              : FAN_DEF[b.fan]
                ? String(b.fan)
                : homeFan(String(b.gr || '')) || 'jh'; // gr — faqat fanning umumiy kodi (seminar guruhi — havola bilan)
    const name = canonName(studentName(translit(String(b.name || '').slice(0, 60))));
    if (!name || name.split(' ').length < 2) return { err: 'name' };
    // eski (Telegramga ulanmagan) profillar shu ism bilan
    const sk = simKey(name),
      w = name.split(' ')[0].toLowerCase().slice(0, 20); // 22.10: D1 da LIKE namunasi ≤ 50 bayt — uzun ism «pattern too complex» berardi (natija baribir simKey bilan suziladi)
    const { results: old } = await S.db
      .prepare(
        'SELECT k FROM prog WHERE k LIKE ? AND k NOT IN (SELECT pk FROM mem) AND k NOT IN (SELECT pk FROM tg_user WHERE pk IS NOT NULL) LIMIT 50',
      )
      .bind('a:%' + w + '%')
      .all();
    const sim = old
      .filter(r => simKey(r.k.split(':').slice(2).join(':')) === sk)
      .map(r => ({ pk: r.k, name: canonName(r.k.split(':').slice(2).join(':')), gr: legacyGr(r.k) }))
      .slice(0, 3);
    let pk = '',
      gr = null,
      had = false;
    if (b.pick) {
      const x = sim.find(y => y.pk === b.pick);
      if (!x) return { err: 'pick' };
      // Xavfsizlik (09.11): PINli eski profilni faqat PIN bilan olish mumkin — oldin sinfdoshning ismini yozib, uning profili (va Premiumi) olinardi
      const [, kg, ...kn] = x.pk.split(':');
      if ((await S.db.prepare('SELECT ph FROM prog WHERE k = ?').bind(x.pk).first())?.ph) {
        if (!b.pin) return { err: 'needpin' };
        const pc = await pinCheck(S, kg, kn.join(':'), String(b.pin), true);
        if (!pc.ok || pc.key !== x.pk) return { err: pc.err === 'nopin' ? 'needpin' : pc.err || 'pin' };
      }
      pk = x.pk;
      fan = await fanOf(S, x.gr);
      gr = isHome(fan, x.gr) ? null : x.gr;
      had = true;
    } else if (sim.length && !b.fresh) return { similar: sim, name };
    if (!pk)
      pk =
        (await S.db.prepare('SELECT pk FROM mem WHERE tg = ? AND fan = ?').bind(tg, fan).first())?.pk || newPk(tg, fan); // qayta ro'yxat (regroup) — eski profil saqlanadi
    const L = LANGS.includes(b.lang)
      ? b.lang
      : LANGS.includes((d.user.language_code || '').slice(0, 2))
        ? d.user.language_code.slice(0, 2)
        : 'uz';
    const tmp = u ? tmpOf(u) : {},
      isNew = !u?.pk;
    if (st.startsWith('ref_')) tmp.ref = st.slice(4, 16);
    u = {
      ...(u || {}),
      tg,
      r: 's',
      lang: u?.lang || L,
      gr: contentGr({ fan, gr }),
      name,
      pk,
      st: 'ok',
      tmp: '{}',
      ts: now(),
    };
    try {
      await saveUser(S, u);
    } catch {
      return { err: 'taken' };
    }
    if (isNew)
      ev(S, { tg }, 'user.signed_up', {
        source: st ? 'startapp' : 'miniapp',
        has_ref: tmp.ref ? 1 : 0,
        fan,
        $set: { role: 'student', lang: u.lang },
        $set_once: { first_start_kind: (/^[a-z]+/.exec(st) || ['direct'])[0].slice(0, 12) },
      });
    if (had) await S.db.prepare('DELETE FROM mem WHERE tg = ? AND fan = ? AND pk <> ?').bind(tg, fan, pk).run(); // eski profil tanlandi — shu fandagi bo'sh yangisi o'rniga
    const m = await memSet(S, { pk, tg, fan, gr, name, ts: now() });
    await S.set('enl_' + tg, fan);
    await fioReg(S, tg, name); // 12.11: ro'yxatda o'zi yozgan to'liq ism — guruhga qo'shilishda qayta so'ralmaydi
    if (tmp.ref)
      try {
        await refRegister(S, pk, tmp.ref);
      } catch {}
    if (hasBot(S))
      enqueue(S, [
        msg(
          tg,
          m.gr ? t(u.lang, 'done', { n: name, g: m.gr }) : t(u.lang, 'done2', { n: name }),
          menuKb(S.env, u.lang, u.gr),
        ),
      ]); // bot menyusi (yozish ruxsati bo'lmasa — jim)
    if (had) await claimNotify(S, u, name);
    return PUBLIC_TG['tg.auth'](S, { ...b, fan, _reg: 1 });
  },
};

// ---------- xabarnomalar (navbat orqali) ----------
async function students(S, gr, opt) {
  const { results } = await S.db
    .prepare("SELECT tg, lang, name, opt, pk FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
    .bind(gr)
    .all();
  return results.filter(u => !opt || optOf(u)[opt]);
}
async function teachers(S) {
  const { results } = await S.db.prepare("SELECT tg, lang FROM tg_user WHERE r = 't' AND blocked = 0").all();
  return results;
}
// v20: seminarchi ustozlar (tg_user r = 'w', opt.tid) — faqat o'z guruhlari bo'yicha xabarlar oladi (to'lov, zaxira, admin xabarlari — yo'q)
export async function groupTeachers(S, g) {
  if (!g) return [];
  const T = await S.get('tch', []),
    ok = new Set(T.filter(x => x.on !== 0 && (x.groups || []).map(String).includes(String(g))).map(x => x.id));
  if (!ok.size) return [];
  const { results } = await S.db.prepare("SELECT tg, lang, opt FROM tg_user WHERE r = 'w' AND blocked = 0").all();
  return results.filter(u => {
    try {
      return ok.has(JSON.parse(u.opt || '{}').tid);
    } catch {
      return false;
    }
  });
}
const msg = (chat, text, kb) => ({
  m: 'sendMessage',
  p: { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(kb ? { reply_markup: kb } : {}) },
});
const hasBot = S => !!(S.env?.BOT_TOKEN && S.env?.OUTBOX);

export async function notifyLive(S, gr, room, mid) {
  if (!hasBot(S)) return;
  const list = await students(S, gr, 'live');
  return enqueue(
    S,
    list.map(u => msg(u.tg, t(u.lang, 'live', { g: gr, m: mname(mid, u.lang) }), joinKb(S.env, u.lang, room))),
  );
}

// masofaviy guruh (21.10 poll): dars ochilganda guruh chatiga bitta tugma — ro'yxatsiz talaba ham bosib, ismini yozib kiradi; Telegramsiz — oddiy havola
export async function postMasof(S, gr, room, mid) {
  if (!hasBot(S)) return;
  const c = await S.db.prepare('SELECT chat FROM tg_chat WHERE gr = ?').bind(gr).first();
  if (!c) return;
  const web = (S.env?.APP_URL || 'https://doyse.uz') + '/r/' + room,
    bot = S.env?.BOT_USERNAME;
  const text =
    '🎓 <b>' +
    escHtml(gr) +
    ' · ' +
    escHtml(mname(mid, 'uz')) +
    '</b>\nDars boshlandi.\n\n👇 Pastdagi tugmani bosing va familiya-ismingizni yozing. Ro‘yxatdan o‘tish shart emas.\n\nTelegram ochilmasa, shu havolani bosing:\n' +
    web;
  return enqueue(S, [
    msg(
      c.chat,
      text,
      bot
        ? { inline_keyboard: [[{ text: '▶️ Darsga kirish', url: 'https://t.me/' + bot + '?startapp=r_' + room }]] }
        : null,
    ),
  ]);
}

export async function notifyResult(S, rec) {
  if (!hasBot(S)) return;
  const items = [],
    byName = new Map(rec.studs.map(s => [String(s.n).toLowerCase(), s]));
  const all = await students(S, rec.gr, null);
  for (const u of all) {
    const s = byName.get(String(u.name).toLowerCase());
    if (!s || !optOf(u).res) continue;
    const pl = rec.teams.findIndex(x => x.name === s.tm) + 1;
    items.push(
      msg(
        u.tg,
        t(u.lang, 'res', {
          m: mname(rec.mid, u.lang),
          p: s.p,
          k: (s.ok.match(/1/g) || []).length,
          q: (s.ok.match(/[01]/g) || []).length,
          t: s.tm,
          pl: pl || '—',
        }),
      ),
    );
  }
  const absent = all.filter(u => !byName.has(String(u.name).toLowerCase())).map(u => u.name);
  const hard = (rec.qs || []).filter(q => q.w != null).sort((a, b) => b.w - a.w)[0];
  for (const tc of await teachers(S))
    items.push(
      msg(
        tc.tg,
        t(tc.lang, 'tReport', {
          g: rec.gr,
          m: mname(rec.mid, tc.lang),
          r: rec.room,
          n: rec.studs.length,
          a: absent.length
            ? absent.length + ' — ' + absent.slice(0, 15).join(', ') + (absent.length > 15 ? '…' : '')
            : '0',
          w: rec.teams[0] ? rec.teams[0].name + ' (' + rec.teams[0].auto + ')' : '—',
          h: hard ? hard.t.slice(0, 90) + '… — ' + hard.w + '%' : '—',
        }),
      ),
    );
  return enqueue(S, items);
}

export async function notifyMission(S, gr, mids) {
  if (!hasBot(S) || !mids.length) return;
  const list = await students(S, gr, 'mis');
  return enqueue(
    S,
    list.map(u =>
      msg(u.tg, mids.map(mid => t(u.lang, 'mission', { m: mname(mid, u.lang) })).join('\n\n'), menuKb(S.env, u.lang)),
    ),
  ); // v32: bir nechta missiya — bitta xabar
}

function ligaRows(cum) {
  const arr = Object.entries(cum || {}).sort((a, b) => b[1] - a[1]);
  return (
    arr
      .map(([k, v], i) => (['🥇', '🥈', '🥉'][i] || i + 1 + '.') + ' ' + escHtml(k) + ' — <b>' + v + '</b>')
      .join('\n') || '—'
  );
}
export async function weeklyLiga(S, main = false) {
  if (!hasBot(S)) return;
  // haftada bir marta: dushanba 09:00 (asosiy) yoki soatlik cron dushanba 09:00–13:59 (Toshkent) da qayta urinish
  const tk = new Date(now() + 5 * 3600e3),
    dow = tk.getUTCDay(),
    h = tk.getUTCHours();
  if (!main && !(dow === 1 && h >= 9 && h <= 13)) return;
  const wk = 'liga_sent_' + dayTK(),
    r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(wk, String(now())).run();
  if (!r.meta.changes) return;
  const items = [],
    medal = ['🥇', '🥈', '🥉'],
    per = new Map(); // v32: bir nechta fan profili — bitta umumlashgan xabar
  const prow = (x, i) => (medal[i] || i + 1 + '.') + ' ' + escHtml(x.name) + ' — ' + x.p;
  for (const g of GROUPS) {
    const gl = homeFan(g) ? FAN_DEF[homeFan(g)]?.n || g : g; // umumiy kod (MEHMON, DHN…) — fan nomi
    const L = await S.get('lg_' + g),
      team = L && Object.keys(L.cum || {}).length ? ligaRows(L.cum) : '';
    // v11: o'tgan haftaning shaxsiy reytingi (to'g'ri javoblar: quiz, kunlik ish, mashq, imtihon, musobaqa)
    const all = await topWeek(S, g, 500, true),
      top5 = all.slice(0, 5);
    if (!team && !top5.length) continue;
    for (const u of await students(S, g, 'liga')) {
      const me = all.findIndex(x => x.pk === u.pk);
      const pers = top5.length
        ? '\n\n' +
          t(u.lang, 'ligaPers') +
          '\n' +
          top5.map(prow).join('\n') +
          (me >= 5
            ? '\n…\n' + t(u.lang, 'ligaMe', { n: me + 1, p: all[me].p })
            : me < 0
              ? '\n\n' + t(u.lang, 'ligaNone')
              : '')
        : '';
      const p = per.get(u.tg) || { lang: u.lang, parts: [] };
      p.parts.push((team ? t(u.lang, 'liga', { g: gl, rows: team }) : t(u.lang, 'ligaHead', { g: gl })) + pers);
      per.set(u.tg, p);
    }
  }
  for (const [tg, p] of per) items.push(msg(tg, p.parts.join('\n\n— — —\n\n').slice(0, 4000)));
  // guruh chatlariga: umumiy top-10
  const top10 = await topWeek(S, null, 10, true);
  if (top10.length) {
    const { results } = await S.db.prepare('SELECT DISTINCT chat FROM tg_chat').all();
    const kb = {
      inline_keyboard: [
        [
          {
            text: 'Bugungi vazifa',
            url: 'https://t.me/' + (S.env?.BOT_USERNAME || 'doyse_uz_bot') + '?startapp=hub_daily',
          },
        ],
      ],
    }; // guruh chatida web_app tugma ishlamaydi — startapp havolasi
    for (const c of results)
      items.push(
        msg(
          c.chat,
          '🏅 <b>O‘tgan haftaning eng faol talabalari</b>\n\n' +
            top10.map((x, i) => prow(x, i) + (x.gr ? ' <i>(' + escHtml(x.gr) + ')</i>' : '')).join('\n') +
            '\n\nBall — to‘g‘ri javoblar soni. Bu hafta o‘rningizni pastdagi tugma orqali oling.',
          kb,
        ),
      );
  }
  return enqueue(S, items);
}

export async function notifyTeachers(S, key, v, extra, kb) {
  if (!hasBot(S)) return;
  const all = (await teachers(S)).concat(await groupTeachers(S, v?.g)); // v20: guruh xabari — shu guruh ustoziga ham
  const items = all.map(tc => msg(tc.tg, t(tc.lang, key, v), kb));
  if (extra) for (const tc of all) items.push({ ...extra, p: { ...extra.p, chat_id: tc.tg } });
  return enqueue(
    S,
    items.map(it => ({ ...it, p: { ...it.p, _i: 1 } })),
  ); // 18.10: ichki xabar — MUTE da ham ketadi
}

// 16.11: texnik xabarlar (server xatosi, kunlik holat) — faqat sayt adminlariga (SAYT_ADMINS), oddiy ustozga emas
async function notifyAdmins(S, key, v) {
  const all = await adminRows(S, 'tg, lang');
  return enqueue(
    S,
    all.map(a => {
      const x = msg(a.tg, t(a.lang, key, v));
      x.p._i = 1;
      return x;
    }),
  ); // _i — ichki xabar (MUTE da ham ketadi)
}
// Kunlik: hisobot + zaxira fayli adminlarga
export async function dailyTg(S) {
  if (!hasBot(S)) return;
  const y = dayTK(now() - 864e5);
  const st = await S.db.prepare("SELECT n FROM stat WHERE day = ? AND k = 'req'").bind(y).first();
  const c = await S.db
    .prepare(
      "SELECT (SELECT COUNT(*) FROM arch) ar, (SELECT COUNT(*) FROM tg_user WHERE r = 's' AND st = 'ok') tu, (SELECT COUNT(*) FROM tg_user WHERE r = 's' AND st = 'ok' AND ts > ?) nu",
    )
    .bind(now() - 864e5)
    .first();
  await notifyAdmins(S, 'tDaily', { d: dayTK(), req: st?.n || 0, nu: c.nu, tu: c.tu, ar: c.ar });
  // v14: zaxira fayli navbatsiz (har o'qituvchiga bitta so'rov) — katta fayl DO SQLite qatoriga sig'maydi
  const list = await adminRows(S);
  if (!list.length) return; // 10.11: to'liq zaxira faqat SAYT_ADMINS ga
  const f = await backupFile(S);
  for (const tc of list) {
    const r = await sendBackup(S, S.env, tc.tg, 'Doyse zaxira · ' + y, f);
    if (!r.ok) console.error('backup', tc.tg, r.description);
  }
}

// Server xatosi: o'qituvchiga 30 daqiqada ko'pi bilan bitta xabar
export async function tgErr(S, where, m) {
  if (!hasBot(S)) return;
  const last = Number(await S.get('tgerr', 0));
  if (now() - last < 30 * 60e3) return;
  await S.set('tgerr', now());
  return notifyAdmins(S, 'tErr', { w: where, m });
}

export const ADMIN_TG = {
  // v34: DHN guruhiga bot nomidan e'lon/test (kind: text | link | quiz)
  async 'tg.dhnpost'(S, b) {
    const res = await sendDhn({ db: S.db, now: Math.floor(Date.now() / 1000), tgApi: (m, p) => tgApi(S.env, m, p) }, b);
    return res.ok
      ? { ok: 1, message_id: res.result?.message_id }
      : { err: 'tg', description: String(res.description || '').slice(0, 160) };
  },
  // v11: talaba adashib boshqa guruhni tanlagan — ro'yxatni guruh tanlash qadamiga qaytarish (telefon, til saqlanadi).
  // Yangi guruh va ism tanlangach, eski profildagi obuna/faollik/nishonlar yangisiga ko'chadi (finishReg).
  async 'lead.regroup'(S, b) {
    const tg = Number(b.tg);
    const u = tg ? await getUser(S, tg) : null;
    if (!u || u.r !== 's') return { err: 'none' };
    const tmp = tmpOf(u);
    if (u.pk) tmp.prev = u.pk;
    await stokDropFor(S, tg).catch(() => {});
    Object.assign(u, { st: 'group', gr: null, pk: null, name: null, tmp: JSON.stringify(tmp) });
    await saveUser(S, u);
    const L = u.lang || 'uz';
    if (hasBot(S)) enqueue(S, [msg(tg, t(L, 'regroup'), groupKb())]);
    return { ok: 1, prev: tmp.prev || null };
  },
  async 'tg.status'(S) {
    const env = S.env || {};
    const c = await S.db
      .prepare(
        "SELECT (SELECT COUNT(*) FROM tg_user WHERE r = 's' AND st = 'ok') s, (SELECT COUNT(*) FROM tg_user WHERE r = 's' AND st <> 'ok') p, (SELECT COUNT(*) FROM tg_user WHERE r = 't') t, (SELECT COUNT(*) FROM tg_user WHERE blocked = 1) b, (SELECT COUNT(*) FROM tg_user WHERE blocked = 2) ns",
      )
      .first();
    const { results: chats } = await S.db.prepare('SELECT gr, title FROM tg_chat').all();
    const { results: byGr } = await S.db
      .prepare("SELECT gr, COUNT(*) n FROM tgu WHERE r = 's' AND st = 'ok' GROUP BY gr")
      .all();
    let wh = null,
      q = null;
    if (env.BOT_TOKEN) {
      const r = await tgApi(env, 'getWebhookInfo', {});
      wh = r.ok
        ? { url: r.result.url, pending: r.result.pending_update_count, err: r.result.last_error_message || '' }
        : { err: r.description };
    }
    try {
      if (env.OUTBOX)
        q = (await (await env.OUTBOX.get(env.OUTBOX.idFromName('main')).fetch('https://outbox/info')).json()).n;
    } catch {}
    const { results: tl } = await S.db
        .prepare("SELECT tg, phone, lang, ts, opt, blocked FROM tg_user WHERE r = 't' ORDER BY ts")
        .all(),
      gen = await pwGen(S);
    return {
      ok: 1,
      teachers: tl.map(x => ({
        tg: x.tg,
        ph: x.phone ? '…' + String(x.phone).slice(-4) : '',
        ts: x.ts,
        b: x.blocked,
        adm: optOf(x).adm === gen ? 1 : 0,
      })),
      token: env.BOT_TOKEN ? 1 : 0,
      secret: env.TG_SECRET ? 1 : 0,
      bot: env.BOT_USERNAME || '',
      app: env.APP_URL || 'https://doyse.uz',
      users: c,
      byGr: Object.fromEntries(byGr.map(x => [x.gr, x.n])),
      chats,
      wh,
      queue: q,
      req: (await S.get('tgreq', 0)) ? 1 : 0,
    };
  },

  // Webhook, buyruqlar ro'yxati va menyu tugmasi (Mini App)
  async 'tg.setup'(S, b) {
    const env = S.env || {};
    if (!env.BOT_TOKEN || !env.TG_SECRET) return { err: 'notoken' };
    const base = String(b.base || env.API_URL || 'https://doyse.uz').replace(/\/+$/, '');
    const r1 = await tgApi(env, 'setWebhook', {
      url: base + '/api/tg',
      secret_token: env.TG_SECRET,
      allowed_updates: [
        'message',
        'edited_message',
        'callback_query',
        'pre_checkout_query',
        'poll_answer',
        'chat_join_request',
      ],
      drop_pending_updates: false,
    });
    // v32 (poll #17): talabaga faqat «Doyse» menyu tugmasi — buyruqlar ro'yxati olib tashlanadi (ustozlarning chatga bog'langan buyruqlari qoladi)
    for (const lc of ['', 'ru', 'en']) await tgApi(env, 'deleteMyCommands', lc ? { language_code: lc } : {});
    const r3 = await tgApi(env, 'setChatMenuButton', {
      menu_button: { type: 'web_app', text: 'Doyse', web_app: { url: appUrl(env) } },
    });
    // Bot profili (3 tilda): tavsif (botni ochganda) va qisqa matn (profil)
    const DESC = {
      // 16.11 rebrend (8-poll): huquqiy ta'lim platformasi, eski «seminar-tergov o'yini» matni o'rniga
      uz: [
        'Doyse.uz — huquqiy ta’lim platformasi.\n\n• Huquqdan milliy sertifikat imtihoniga tayyorlov (A+)\n• Fanlar bo‘yicha mashq, test va kazuslar\n• Huquqiy o‘yinlar, liga va duel\n• Akademiya: zamonaviy huquqiy kurslar\n\nPastdagi «Doyse» tugmasini bosing va o‘qishni boshlang.',
        'Huquqiy ta’lim platformasi: milliy sertifikatga tayyorlov, fanlar, o‘yinlar va kurslar.',
      ],
      ru: [
        'Doyse.uz — платформа юридического образования.\n\n• Подготовка к национальному сертификату по праву (A+)\n• Практика, тесты и казусы по предметам\n• Правовые игры, лига и дуэли\n• Академия: современные юридические курсы\n\nНажмите кнопку «Doyse» внизу и начните учиться.',
        'Платформа юридического образования: национальный сертификат, предметы, игры и курсы.',
      ],
      en: [
        'Doyse.uz — a legal education platform.\n\n• Preparation for the national certificate exam in law (A+)\n• Practice, tests and case studies by subject\n• Legal games, league and duels\n• Academy: modern legal courses\n\nTap the «Doyse» button below and start learning.',
        'Legal education platform: national certificate prep, subjects, games and courses.',
      ],
    };
    for (const [lc, [d, sd]] of Object.entries(DESC)) {
      const lang = lc === 'uz' ? {} : { language_code: lc };
      await tgApi(env, 'setMyDescription', { description: d, ...lang });
      await tgApi(env, 'setMyShortDescription', { short_description: sd, ...lang });
    }
    return { ok: r1.ok && r3.ok ? 1 : 0, webhook: r1.description || r1.ok, menu: r3.description || r3.ok };
  },

  // O'qituvchini ulash uchun bir martalik kod (10 daqiqa)
  async 'tg.code'(S, b) {
    const code = rnd(8);
    // v20: seminarchi ustoz uchun kod (shtab «Ustozlar» → «Botga ulash») — r = 'w', faqat o'z guruhlari
    const tid = b?.tid && (await S.get('tch', [])).some(x => x.id === b.tid) ? String(b.tid) : '';
    await S.set('tgcode', { h: await sha('tc|' + code), exp: now() + 10 * 60e3, ...(tid ? { tid } : {}) });
    const bot = S.env?.BOT_USERNAME || '';
    return { ok: 1, code, link: bot ? 'https://t.me/' + bot + '?start=t_' + code : '' };
  },

  // Botni majburiy qilish: yoqilsa seminarga faqat Telegram (Mini App) orqali qo'shiladi
  async 'tg.req'(S, b) {
    await S.set('tgreq', Number(b.on) ? 1 : 0);
    return { ok: 1, req: Number(b.on) ? 1 : 0 };
  },

  // Guruh chatiga post: kind = 'liga' | 'text'
  async 'tg.post'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const c = await S.db.prepare('SELECT chat FROM tg_chat WHERE gr = ?').bind(g).first();
    if (!c) return { err: 'nochat' };
    let text;
    if (b.kind === 'liga') {
      const L = await S.get('lg_' + g, { cum: {} });
      text = t('uz', 'liga', { g, rows: ligaRows(L.cum) });
    } else {
      text = escHtml(str(b.text, 3000)).trim();
      if (!text) return { err: 'text' };
    }
    const r = await tgApi(S.env, 'sendMessage', {
      chat_id: c.chat,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    return r.ok ? { ok: 1 } : { err: 'tg', d: r.description };
  },

  // Talabaning Telegram bog'lanishini uzish (boshqa akkauntdan qayta ro'yxatdan o'tishi uchun)
  // v23: ustozga bot orqali xabar (panel: Ustozlar → Xabar). **qalin** → <b>; «📲 Panel» tugmasi bilan
  async 'tch.msg'(S, b) {
    const T = (await S.get('tch', [])).find(x => x.id === String(b.id || ''));
    if (!T) return { err: 'none' };
    const text = escHtml(strML(b.text, 3500))
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .trim();
    if (!text) return { err: 'text' };
    const { results } = await S.db.prepare("SELECT tg, opt FROM tg_user WHERE r = 'w' AND blocked = 0").all();
    const to = results.filter(u => {
      try {
        return JSON.parse(u.opt || '{}').tid === T.id;
      } catch {
        return false;
      }
    });
    if (!to.length) return { err: 'notg' };
    if (!hasBot(S)) return { err: 'bot' };
    enqueue(
      S,
      to.map(u =>
        msg(u.tg, text, { inline_keyboard: [[{ text: '📲 Panel', web_app: { url: panelUrl(S.env || {}) } }]] }),
      ),
    );
    return { ok: 1, n: to.length, name: T.name };
  },
  // v23: ustoz so'rovlari (panel)
  async 'tch.reqs'(S) {
    const { results } = await S.db.prepare("SELECT v FROM kv WHERE k >= 'tq_' AND k < 'tq_\uffff'").all();
    return {
      ok: 1,
      list: results
        .map(x => {
          try {
            return JSON.parse(x.v);
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .sort((a, b) => b.ts - a.ts),
      link: 'https://t.me/' + (S.env?.BOT_USERNAME || 'doyse_uz_bot') + '?start=ustoz',
    };
  },
  async 'tch.approve'(S, b) {
    const r = await S.get('tq_' + Number(b.tg));
    if (!r) return { err: 'none' };
    if (r.src === 'sayt') {
      await ustAdd(S, r.tg, r);
      if (hasBot(S))
        enqueue(S, [msg(r.tg, '✅ Arizangiz tasdiqlandi. doyse.uz → Ustoz bo‘limida sinf ochishingiz mumkin.')]);
      return { ok: 1 };
    }
    return tchAdd(S, S.env || {}, Number(b.tg), b.groups, r.name);
  },
  async 'tch.reject'(S, b) {
    const r = await S.get('tq_' + Number(b.tg));
    if (!r) return { err: 'none' };
    await S.del('tq_' + r.tg);
    if (hasBot(S)) enqueue(S, [msg(r.tg, tchNoText(str(b.sabab, 200)))]);
    return { ok: 1 };
  }, // sabab — panel (ixtiyoriy)
  async 'tg.unlink'(S, b) {
    const g = String(b.gr || ''),
      name = cleanName(b.name, 40);
    if (!isGroup(g) || !name) return { err: 'bad' };
    const u = await S.db
      .prepare("SELECT tg, pk FROM tgu WHERE r = 's' AND gr = ? AND lower(name) = lower(?)")
      .bind(g, name)
      .first();
    if (!u) return { err: 'none' };
    await S.db.batch([
      S.db.prepare("UPDATE tg_user SET st = 'name', pk = NULL, name = NULL, tmp = '{}' WHERE tg = ?").bind(u.tg),
      S.db.prepare('DELETE FROM mem WHERE tg = ? AND pk = ?').bind(u.tg, u.pk),
    ]);
    await stokDropFor(S, u.tg);
    return { ok: 1 };
  },

  // Talabalar ro'yxati uchun: guruhdagi Telegram bog'lanishlari (ism -> bor)
  async 'tg.linked'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const { results } = await S.db
      .prepare("SELECT name, phone, blocked FROM tgu WHERE r = 's' AND st = 'ok' AND gr = ?")
      .bind(g)
      .all();
    return {
      ok: 1,
      list: results.map(x => ({ n: x.name, ph: x.phone ? '…' + String(x.phone).slice(-4) : '', b: x.blocked })),
    };
  },

  // v14: o'qituvchini olib tashlash — to'lov tugmalari, hisobotlar va Telegram shtab kirishi bekor; akkaunt oddiy (ro'yxatdan o'tmagan) holatga qaytadi
  async 'tg.unteach'(S, b) {
    if (isAdminTg(S, b.tg)) return { err: 'owner' }; // 10.11: SAYT_ADMINS akkaunti shtabdan olib tashlanmaydi
    const u = await getUser(S, Number(b.tg));
    if (!u || u.r !== 't') return { err: 'none' };
    Object.assign(u, {
      r: 's',
      st: 'lang',
      gr: null,
      pk: null,
      name: null,
      tmp: '{}',
      opt: JSON.stringify({ ...optOf(u), adm: 0 }),
    });
    await saveUser(S, u);
    if (S.env?.BOT_TOKEN)
      await tgApi(S.env, 'setChatMenuButton', { chat_id: u.tg, menu_button: { type: 'default' } }).catch(() => {});
    if (hasBot(S))
      enqueue(S, [
        msg(
          u.tg,
          'ℹ Doyse shtabi bilan bog‘lanish bekor qilindi. / Доступ к штабу Doyse отключён. / Doyse HQ access removed.\n/start',
          { remove_keyboard: true },
        ),
      ]);
    return { ok: 1 };
  },

  async 'tg.test'(S) {
    // o'qituvchilarga sinov xabari
    await notifyAdmins(S, 'tErr', { w: 'test', m: 'Doyse → Telegram aloqasi ishlayapti ✅' });
    return { ok: 1, n: (await adminRows(S)).length };
  },
};
