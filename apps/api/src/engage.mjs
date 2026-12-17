// v11: talabani faol ushlab turish (A+ Huquq kabi).
//  • faollik (act: kunlik javoblar), streak (kuniga 10 savol), unvon (tergov zinasi), nishonlar
//  • Telegram quiz-polllar: ertalab 08:00 shaxsiy (kuniga 3 bepul, Premium — cheksiz), 12:00 guruh chatida
//  • kechki 20:00 «streak xavf ostida», qaytarish (ro'yxat tugatilmagan, 3 va 7 kun faolsiz), A+ Huquq (sesh/juma)
//  • referal (ikkalasiga +3 kun), xabar limiti (kuniga 3 ta; seminar/to'lov/muhim xabarlar bundan tashqari)
import { fmtSrc } from './manba.mjs';
import { cokOf } from './hamyon.mjs';
import { now, dayTK, miniUrl } from './util.mjs';
import { tgApi, enqueue, chatFix, blockVal } from './outbox.mjs';
import { QZ as QZ0 } from './quiz_data.mjs';
import { DQ } from './darslik_data.mjs';
// 13.10 (QARORLAR-QUIZ-NURPAY 15): kunlik savol — eski quiz + darslik banki; darslik manbasi pollda qisqa («📚 Darslik, V bob, 2-§, 53-bet; JK 16-m.»)
const QZ = QZ0.concat(DQ.map(q => ({ ...q, sd: 1 })));
const sdShort = s =>
  String(s).replace(
    /^.*?– 2026\. ([IVX]+) BOB\..*?(\d+-§)\..*?(\d+-bet)(; JK .+)?$/,
    (_, b, p, bt, jk) => '📚 Darslik, ' + b + ' bob, ' + p + ', ' + bt + (jk || ''),
  );
import { groupCfg } from './group.mjs';
import { grSql, legacyGr, legacyName } from './mem.mjs';
import { GROUPS, isMission } from './game.mjs';
import { premiumOf, planOf, grantDays, fmtSum, OFFER_PRICE, OFFER_MS, offerGive } from './premium.mjs';
import { seriesMenu, seriesAnswer, groupTournament } from './series.mjs';
import { DHN_CHAT_ID } from './tgmsg.mjs';
import { capTakeTg } from './xabarcap.mjs';

export const HOUR = 3600e3,
  DAY = 864e5;
export const tkHour = (ts = now()) => new Date(ts + 5 * HOUR).getUTCHours();
export const tkDow = (ts = now()) => new Date(ts + 5 * HOUR).getUTCDay(); // 0 = yakshanba
export const quiet = (ts = now()) => {
  const h = tkHour(ts);
  return h < 8 || h >= 22;
};
export const STREAK_N = 10; // seriya: kuniga 10 javob (mini6 ham shuni oladi)
const appUrl = (env, q = '') => miniUrl(env, q);
export const botName = env => env.BOT_USERNAME || 'doyse_uz_bot';

// ---------- matnlar (uz/ru/en) ----------
const TX = {
  uz: {
    qPrefix: '🎯 Kunlik savol: ',
    more: '➡️ Yana savol',
    daily: '📝 Kunlik ish',
    freeOut: 'Bugungi {n} ta bepul savol tugadi. Ertaga 08:00 da yana ochiladi. Hozir davom etish uchun — Premium.',
    prem: '⭐ Premium',
    evening: '🔥 {n}, {s} kunlik seriyangiz uzilmasin: bugun {d}/10 savol, yana {r} ta qoldi.',
    // 17.12 (Sultan karta 7): eslatma Doysecha tilidan, rasm bilan
    eveningPet:
      '🥺 {n}, men Doysecha. Seriyamiz {s} kun — uzilib qolishidan qo‘rqyapman!\nBugun {d}/10 savol, yana atigi {r} ta. Birga tugatamizmi? 📁',
    evening0: '🔥 {n}, bugun {d}/10 savol. 10 taga yetkazsangiz — seriya boshlanadi.',
    practice: '🎯 Mashq qilish',
    miss: '👋 {n}, sizni sog‘indik! Bugungi savol sizni kutyapti 👇',
    offer7:
      '🎁 {n}, qaytib keling! 24 soat ichida Premium’ning birinchi oyi {p} so‘m (odatda {f} so‘m).\n\nPremium’da: cheksiz mashq, xatolar jildi, shaxsiy tahlil, imtihon rejimi va sertifikat.',
    payCard: '💳 Karta orqali — {p} so‘m',
    regLeft: '⏳ Ro‘yxatdan o‘tish tugamadi — bir qadam qoldi. Davom etamiz:',
    aplus:
      '🎓 <b>Milliy sertifikat (A+)</b> — huquqdan milliy sertifikat imtihoniga tayyorlov: to‘liq variantlar, kunlik reja va reyting.',
    aplusBtn: '🎓 A+ ni ochish',
    badge: '🏅 Yangi nishon: <b>{b}</b>!',
    rankUp: '🎖 Tabriklaymiz! Yangi unvon: <b>{r}</b>',
    refProg: '{bar} <b>{a}/{g}</b> — {g5} {q} ta qoldi',
    refG5: 'elektron kitoblargacha',
    refG10: 'sertifikat va bosma kitobgacha',
    refMile: '🎉 <b>{a} ta faol do‘st!</b> Sovg‘angiz tekshiruvdan so‘ng yuboriladi.',
    refElchi: '🏅 Siz Huquq oilasi elchisisiz!',
    refDone: '🎁 Do‘stingiz {n} faol bo‘ldi — ikkalangizga +3 kun Premium!',
    refGot: '🎁 Taklif bo‘yicha +3 kun Premium berildi!',
  },
  ru: {
    qPrefix: '🎯 Вопрос дня: ',
    more: '➡️ Ещё вопрос',
    daily: '📝 Задание дня',
    freeOut:
      'Бесплатные вопросы на сегодня ({n}) закончились. Завтра в 08:00 они откроются снова. Продолжить сейчас — с Premium.',
    prem: '⭐ Premium',
    evening: '🔥 {n}, не прерывайте серию {s} дн.: сегодня {d}/10 вопросов, осталось {r}.',
    eveningPet:
      '🥺 {n}, это Дойсеча. Нашей серии {s} дн. — боюсь, что она прервётся!\nСегодня {d}/10, осталось всего {r}. Закончим вместе? 📁',
    evening0: '🔥 {n}, сегодня {d}/10 вопросов. Дойдите до 10 — начнётся серия.',
    practice: '🎯 Тренироваться',
    miss: '👋 {n}, мы скучали! Вопрос дня ждёт вас 👇',
    offer7:
      '🎁 {n}, возвращайтесь! В течение 24 часов первый месяц Premium — {p} сум (обычно {f} сум).\n\nВ Premium: безлимитная практика, папка ошибок, личный анализ, режим экзамена и сертификат.',
    payCard: '💳 Картой — {p} сум',
    regLeft: '⏳ Регистрация не завершена — остался один шаг. Продолжим:',
    aplus:
      '🎓 <b>Национальный сертификат (A+)</b> — подготовка к экзамену национального сертификата по праву: полные варианты, план на день и рейтинг.',
    aplusBtn: '🎓 Открыть A+',
    badge: '🏅 Новый значок: <b>{b}</b>!',
    rankUp: '🎖 Поздравляем! Новое звание: <b>{r}</b>',
    refProg: '{bar} <b>{a}/{g}</b> — до {g5} осталось {q}',
    refG5: 'электронных книг',
    refG10: 'сертификата и печатной книги',
    refMile: '🎉 <b>{a} активных друзей!</b> Подарок отправим после проверки.',
    refElchi: '🏅 Вы — посол Huquq oilasi!',
    refDone: '🎁 Ваш друг {n} стал активным — вам обоим +3 дня Premium!',
    refGot: '🎁 По приглашению начислено +3 дня Premium!',
  },
  en: {
    qPrefix: '🎯 Question of the day: ',
    more: '➡️ Another question',
    daily: '📝 Daily set',
    freeOut: 'Today’s {n} free questions are used up. They open again tomorrow at 08:00. To keep going now — Premium.',
    prem: '⭐ Premium',
    evening: '🔥 {n}, keep your {s}-day streak: today {d}/10 questions, {r} to go.',
    eveningPet:
      '🥺 {n}, it’s Doysecha. Our streak is {s} days — I’m scared it will break!\nToday {d}/10, only {r} to go. Shall we finish together? 📁',
    evening0: '🔥 {n}, today {d}/10 questions. Reach 10 to start a streak.',
    practice: '🎯 Practice',
    miss: '👋 {n}, we missed you! Today’s question is waiting 👇',
    offer7:
      '🎁 {n}, come back! For the next 24 hours your first month of Premium is {p} UZS (normally {f} UZS).\n\nPremium: unlimited practice, mistakes folder, personal analysis, exam mode and certificate.',
    payCard: '💳 Pay by card — {p} UZS',
    regLeft: '⏳ Registration isn’t finished — one step left. Let’s continue:',
    aplus:
      '🎓 <b>National certificate (A+)</b> — prep for the national certificate exam in law: full mock variants, daily plan and ranking.',
    aplusBtn: '🎓 Open A+',
    badge: '🏅 New badge: <b>{b}</b>!',
    rankUp: '🎖 Congratulations! New rank: <b>{r}</b>',
    refProg: '{bar} <b>{a}/{g}</b> — {q} more to {g5}',
    refG5: 'the e-books',
    refG10: 'the certificate and printed book',
    refMile: '🎉 <b>{a} active friends!</b> Your gift will be sent after review.',
    refElchi: '🏅 You are a Huquq oilasi ambassador!',
    refDone: '🎁 Your friend {n} is now active — you both get +3 days of Premium!',
    refGot: '🎁 +3 days of Premium for the invitation!',
  },
};
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
export const tx = (L, k, v = {}) =>
  ((TX[L] || TX.uz)[k] ?? TX.uz[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? '' : esc(v[x])));
const first = n => {
  const p = String(n || '')
    .trim()
    .split(/\s+/);
  return p[1] || p[0] || '';
};

// ---------- unvonlar va nishonlar ----------
// 06.10: seminar prestiji qo'shilgach yuqori unvonlar tez olinmoqda — mavjudlari o'zgarmaydi (hech kim pasaymaydi), tepasiga 3 ta qo'shildi
// 12.11 28-poll: yagona unvon — Bronza → Olmos (Mini App va sayt bilan bir xil chegaralar; kasbiy «Stajyor → Huquq ustozi» zinasi olib tashlandi)
export const RANKS = [
  [0, 'Bronza'],
  [1500, 'Kumush'],
  [5000, 'Oltin'],
  [12000, 'Olmos'],
];
export const rankOf = sc => {
  let i = 0;
  RANKS.forEach((r, k) => {
    if (sc >= r[0]) i = k;
  });
  return {
    i,
    at: RANKS[i][0],
    name: RANKS[i][1],
    next: RANKS[i + 1] ? { at: RANKS[i + 1][0], name: RANKS[i + 1][1] } : null,
  };
};
export const BADGES = {
  first: '🎯 Birinchi javob',
  q100: '💯 100 ta javob',
  q500: '📚 500 ta javob',
  day10: '🔥 Birinchi streak kuni',
  streak7: '🔥 7 kunlik streak',
  streak30: '🏆 30 kunlik streak',
  exam: '🎓 Imtihonda «a’lo»',
  top3: '🥇 Musobaqa top-3',
  detective: '🕵️ Birinchi ish ochildi',
  duel: '⚔️ Duel g‘olibi',
  ref: '🤝 Do‘st taklif qildi',
  yy2027: '🎄 Yangi yil marafoni 2027',
};
// v13: nishon va unvon nomlari ru/en (BADGES/RANKS — o'zbekcha asl, Mini App uchun o'zgarmaydi)
const BADGES_TR = {
  ru: {
    first: '🎯 Первый ответ',
    q100: '💯 100 ответов',
    q500: '📚 500 ответов',
    day10: '🔥 Первый день серии',
    streak7: '🔥 Серия 7 дней',
    streak30: '🏆 Серия 30 дней',
    exam: '🎓 «Отлично» на экзамене',
    mvp: '⭐ MVP семинара',
    top3: '🥇 Топ-3 конкурса',
    detective: '🕵️ Первое раскрытое дело',
    duel: '⚔️ Победитель дуэли',
    ref: '🤝 Пригласил друга',
    yy2027: '🎄 Новогодний марафон 2027',
  },
  en: {
    first: '🎯 First answer',
    q100: '💯 100 answers',
    q500: '📚 500 answers',
    day10: '🔥 First streak day',
    streak7: '🔥 7-day streak',
    streak30: '🏆 30-day streak',
    exam: '🎓 Top grade in the exam',
    mvp: '⭐ Seminar MVP',
    top3: '🥇 Contest top-3',
    detective: '🕵️ First case solved',
    duel: '⚔️ Duel winner',
    ref: '🤝 Invited a friend',
    yy2027: '🎄 New Year marathon 2027',
  },
};
const RANKS_TR = { ru: ['Бронза', 'Серебро', 'Золото', 'Алмаз'], en: ['Bronze', 'Silver', 'Gold', 'Diamond'] };
export const badgeName = (b, L = 'uz') => BADGES_TR[L]?.[b] || BADGES[b] || b;
export const rankName = (i, L = 'uz') => RANKS_TR[L]?.[i] || RANKS[i]?.[1] || '';

// ---------- faollik ----------
export async function addAct(S, pk, n, ok) {
  if (!pk || !(n > 0) || String(pk).startsWith('ko_')) return; // v22: «Talaba ko'zi» — faollik yozilmaydi
  n = Math.min(Math.round(n), 200);
  ok = Math.max(0, Math.min(Math.round(ok || 0), n));
  const day = dayTK();
  const prev = await S.db.prepare('SELECT n FROM act WHERE pk = ? AND day = ?').bind(pk, day).first();
  if ((prev?.n || 0) >= 400) return; // kunlik chegara (suiiste'mol)
  await S.db
    .prepare(
      'INSERT INTO act (pk, day, n, ok) VALUES (?, ?, ?, ?) ON CONFLICT(pk, day) DO UPDATE SET n = n + excluded.n, ok = ok + excluded.ok',
    )
    .bind(pk, day, n, ok)
    .run();
  try {
    await afterAct(S, pk, prev?.n || 0, (prev?.n || 0) + n);
  } catch (e) {
    console.error('afterAct', e?.stack || e);
  }
}
// tezlik-v6: me.stats bu so'rovlarni bitta db.batch() da yuboradi va tayyor qatorlarni beradi (rows / pre)
// 12.11 28-poll: bitta umumiy hisob — XP, seriya va unvon odamga (bir Telegram akkauntning hamma fan profillari yig'iladi); fan bo'yicha faqat mavzu progressi
export const PKS = '(SELECT ?1 AS pk UNION SELECT m2.pk FROM mem m1 JOIN mem m2 ON m2.tg = m1.tg WHERE m1.pk = ?1)';
export const streakSql = (S, pk) =>
  S.db
    .prepare(`SELECT day, SUM(n) n FROM act WHERE pk IN ${PKS} AND day >= ?2 GROUP BY day ORDER BY day DESC`)
    .bind(pk, dayTK(now() - 400 * DAY));
export async function streakOf(S, pk, rows) {
  let results = rows || (await streakSql(S, pk).all()).results;
  // v33: do'kondagi «Seriyani muzlatish» — muzlatilgan kun (kv fzd_<pk>, v33.mjs) seriyani uzmaydi
  const fz = (await S.get('fzd_' + pk)) || [];
  if (fz.length) {
    const mm = new Map(results.map(r => [r.day, r.n]));
    for (const d of fz) if ((mm.get(d) || 0) < STREAK_N) mm.set(d, STREAK_N);
    results = [...mm].map(([day, n]) => ({ day, n })).sort((a, b) => b.day.localeCompare(a.day));
  }
  const m = new Map(results.map(r => [r.day, r.n]));
  const today = dayTK(),
    td = m.get(today) || 0;
  let s = 0,
    t = now() - (td >= STREAK_N ? 0 : DAY);
  while ((m.get(dayTK(t)) || 0) >= STREAK_N) {
    s++;
    t -= DAY;
  }
  let best = 0,
    cur = 0,
    prevDay = null;
  for (const r of [...results].reverse()) {
    if (r.n < STREAK_N) {
      cur = 0;
      prevDay = null;
      continue;
    }
    cur = prevDay && dayTK(Date.parse(prevDay + 'T12:00:00Z') + DAY) === r.day ? cur + 1 : 1;
    prevDay = r.day;
    best = Math.max(best, cur);
  }
  return { streak: s, today: td, best, alive: td >= STREAK_N };
}
// cok — coin beradigan javoblar (hamyon.mjs COIN_RULE), ok — XP/unvon uchun o'zgarmagan
const COK_SQL = cokOf(PKS);
export const scoreSql = (S, pk) => [
  S.db
    .prepare(`SELECT json_object('xp', COALESCE(SUM(json_extract(json, '$.xp')), 0)) json FROM prog WHERE k IN ${PKS}`)
    .bind(pk),
  S.db
    .prepare(`SELECT COALESCE(SUM(n),0) n, COALESCE(SUM(ok),0) ok, ${COK_SQL} cok FROM act WHERE pk IN ${PKS}`)
    .bind(pk),
  S.db
    .prepare(
      `SELECT json_object('xp', COALESCE(SUM(json_extract(v, '$.xp')), 0)) v FROM kv WHERE k IN (SELECT 'sx_' || pk FROM ${PKS})`,
    )
    .bind(pk),
];
export async function scoreOf(S, pk, pre) {
  const [qp, qa, qs] = pre ? [] : scoreSql(S, pk);
  const p = pre ? pre[0] : await qp.first();
  let xp = 0;
  try {
    xp = JSON.parse(p?.json || '{}').xp || 0;
  } catch {}
  const a = pre ? pre[1] : await qa.first();
  // v19 (06.10): jonli seminar prestiji (results.mjs applySemXp, sx_<pk>) ham unvonga qo'shiladi
  const sxr = pre ? pre[2] : await qs.first();
  let sx = 0;
  try {
    sx = Number(JSON.parse(sxr?.v || '{}').xp) || 0;
  } catch {}
  return { xp, n: a.n, ok: a.ok, cok: a.cok || 0, sx, score: xp + 2 * a.ok + sx };
}

// faollikdan keyin: nishonlar, unvon, referal
async function afterAct(S, pk, before, after) {
  const u = await S.db.prepare('SELECT tg, lang, name FROM tgu WHERE pk = ? AND blocked = 0').bind(pk).first();
  const sc = await scoreOf(S, pk),
    got = [];
  if (sc.n >= 1) got.push('first');
  if (sc.n >= 100) got.push('q100');
  if (sc.n >= 500) got.push('q500');
  if (before < STREAK_N && after >= STREAK_N) {
    got.push('day10');
    const st = await streakOf(S, pk);
    if (st.streak >= 7) got.push('streak7');
    if (st.streak >= 30) got.push('streak30');
  }
  await award(S, pk, got, u);
  // unvon o'zgardimi? (kv 'rk_<pk>')
  // 12.11 28-poll: yangi zina (Bronza–Olmos) — yangi kalit rk2_; birinchi tekshiruvda faqat yoziladi (eski rk_ 0–8 indeksi bilan to'qnashmasin, hammaga birdan xabar ketmasin)
  const r = rankOf(sc.score),
    was = await S.get('rk2_' + pk, null);
  if (was === null) await S.set('rk2_' + pk, r.i);
  else if (r.i > was) {
    await S.set('rk2_' + pk, r.i);
    if (u) capSend(S, u.tg, [msgOf(u.tg, tx(u.lang, 'rankUp', { r: rankName(r.i, u.lang) }))], 'imp');
  }
  // referal: taklif qilingan do'st 10 ta javobga yetdi
  if (sc.n >= 10) await refComplete(S, pk, u);
}
// 12.11 (qaror 27): nishonlar odamga — bir Telegram akkauntning hamma fan profillari yig'iladi (eng erta olingan sana)
export const badgeSql = (S, pk) =>
  S.db.prepare(`SELECT b, MIN(ts) ts FROM badge WHERE pk IN ${PKS} GROUP BY b ORDER BY ts`).bind(pk);
// 26.11 (DOY-0027, 3d): A+ nishonlari shu bazada (user_badges) — odamning nishonlariga qo'shiladi. Bir xil yutuq Doyse kodiga
// (takrorsiz, eng erta sana), faqat A+ dagisi — A+ nomi bilan 'ap_<code>'. A+ jadvallari yo'q baza — o'zgarishsiz.
export const AP_BADGE = {
  first_test: 'first',
  q_100: 'q100',
  q_500: 'q500',
  streak_7: 'streak7',
  streak_30: 'streak30',
  contest_top3: 'top3',
};
export async function withAplusBadges(S, tg, bs) {
  if (!tg) return bs;
  let rows = [];
  try {
    rows = (
      await S.db
        .prepare(
          'SELECT ub.badge_code c, b.title t, b.icon i, MIN(ub.earned_at) e FROM user_badges ub JOIN badges b ON b.code = ub.badge_code JOIN profiles p ON p.id = ub.user_id WHERE p.telegram_id = ? GROUP BY 1',
        )
        .bind(Number(tg))
        .all()
    ).results;
  } catch {
    return bs;
  }
  const by = new Map(bs.map(x => [x.b, x]));
  for (const r of rows) {
    const b = AP_BADGE[r.c] || 'ap_' + r.c,
      ts = Date.parse(r.e || '') || now(),
      cur = by.get(b);
    if (cur) cur.ts = Math.min(Number(cur.ts) || ts, ts);
    else by.set(b, { b, ts, ...(AP_BADGE[r.c] ? {} : { name: (r.i ? r.i + ' ' : '') + r.t }) });
  }
  return [...by.values()].sort((a, b) => a.ts - b.ts);
}
// hisobdan kelib chiqadigan nishonlar (javoblar soni, seriya) yetishmasa — beriladi: afterAct faqat chegaradan o'tgan paytda beradi,
// boshqa fan profilida yig'ilgan yoki eski kunlardagi seriya ham hisobga olinsin. Xabarsiz (eski yutuq).
export async function badgeSync(S, pk, have, sc, st) {
  const want = [
    [sc.n >= 1, 'first'],
    [sc.n >= 100, 'q100'],
    [sc.n >= 500, 'q500'],
    [st.best >= 1, 'day10'],
    [st.best >= 7, 'streak7'],
    [st.best >= 30, 'streak30'],
  ];
  const miss = want.filter(([c, b]) => c && !have.has(b)).map(x => x[1]);
  if (miss.length) await award(S, pk, miss, null);
  return miss;
}
export async function award(S, pk, list, u) {
  if (String(pk || '').startsWith('ko_')) return; // v22: «Talaba ko'zi» — nishon berilmaydi
  for (const b of list) {
    if (!BADGES[b]) continue;
    const r = await S.db.prepare('INSERT OR IGNORE INTO badge (pk, b, ts) VALUES (?, ?, ?)').bind(pk, b, now()).run();
    if (r.meta.changes && u && b !== 'first')
      await capSend(
        S,
        u.tg,
        [
          msgOf(u.tg, tx(u.lang, 'badge', { b: badgeName(b, u.lang) }), {
            inline_keyboard: [[{ text: '🏅', web_app: { url: appUrl(S.env || {}, '?hub=badges') } }]],
          }),
        ],
        'imp',
      );
  }
}

// 17.12: Doysecha rasmi bilan eslatma (sayt public/rasm/doysecha/eslatma.png); rasm yuborilmasa ham matn bilan bir xil
export const PET_RASM = 'https://doyse.uz/rasm/doysecha/eslatma.png';
export const petEslatma = (chat, caption, kb) => ({
  m: 'sendPhoto',
  p: { chat_id: chat, photo: PET_RASM, caption, parse_mode: 'HTML', ...(kb ? { reply_markup: kb } : {}) },
});

// ---------- xabar limiti ----------
export const msgOf = (chat, text, kb) => ({
  m: 'sendMessage',
  p: { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(kb ? { reply_markup: kb } : {}) },
});
// 16.11 (egasi qarori 6): hamma kind bitta umumiy me'yorda — xabarcap.capTakeTg (Doyse + A+ birga kuniga 3, tunda jim).
// 'must' — jonli tadbir (seminar hisoboti, musobaqa boshlanishi) → 'seminar' istisnosi; 'promo' — faqat bugun xabar olmaganga; qolgani ('norm', 'imp', 'core') — umumiy 3 ta
export const capTake = (S, tg, kind = 'norm') => capTakeTg(S, tg, kind === 'must' ? 'seminar' : kind);
export async function capSend(S, tg, items, kind = 'norm') {
  if (!(await capTake(S, tg, kind))) return false;
  enqueue(S, items);
  return true;
}

// ---------- quiz ----------
// Ochiq mavzular (darslar ketma-ketligi): guruhda ochilgan missiyalar; MEHMON va bo'sh guruh — asosiy guruhlar bo'yicha
export async function topicsOf(S, gr) {
  const pick = async g => ((await groupCfg(S, g)).open || []).filter(isMission);
  let t = gr ? await pick(gr) : [];
  if (!t.length) {
    const all = new Set();
    for (const g of GROUPS)
      if (g !== gr)
        (await pick(g)).forEach(m => {
          all.add(m);
        });
    t = [...all];
  }
  t.sort();
  return t;
}
export function pickQ(topics, avoid = new Set(), seed = Math.random()) {
  const cur = topics[topics.length - 1];
  const pool = QZ.filter(q => !topics.length || topics.includes(q.t)),
    fresh = pool.filter(q => !avoid.has(q.id));
  if (!fresh.length && pool.length && avoid instanceof Map)
    return pool.reduce((b, q) => ((avoid.get(q.id) ?? 1e9) > (avoid.get(b.id) ?? 1e9) ? q : b)); // v32: hammasi berilgan — eng uzoq vaqt oldingisi
  const base = fresh.length ? fresh : pool.length ? pool : QZ;
  const curP = base.filter(q => q.t === cur);
  const from = curP.length && seed < 0.6 ? curP : base;
  return from[Math.floor((((seed * 9301 + 49297) % 233280) / 233280) * from.length) % from.length] || QZ[0];
}
const shuffle4 = (q, r = Math.random) => {
  const idx = [0, 1, 2, 3].sort(() => r() - 0.5);
  return { o: idx.map(i => q.o[i]), c: idx.indexOf(0) };
};
// Bitta quiz-poll yuborish (sinxron — poll id kerak). grp: guruh chatimi
export async function sendQuiz(S, chat, tg, q, { grp = 0, kb = null, L = 'uz', pre = true, open = 0 } = {}) {
  const env = S.env || {},
    sh = shuffle4(q);
  const body = (pre ? tx(L, 'qPrefix') : '') + q.q,
    src = q.sd ? sdShort(q.s) : fmtSrc(q.s, 'uz'); // quiz banki o'zbekcha — manba ham o'zbekcha
  const question = (src && body.length + src.length + 2 <= 300 ? body + '\n\n' + src : body).slice(0, 300);
  const r = await tgApi(env, 'sendPoll', {
    chat_id: chat,
    question,
    options: sh.o.map(text => ({ text: text.slice(0, 100) })),
    type: 'quiz',
    correct_option_id: sh.c,
    explanation: (q.e || '').slice(0, 200),
    is_anonymous: false,
    ...(open ? { open_period: open } : {}),
    ...(kb ? { reply_markup: kb } : {}),
  });
  if (!r.ok) {
    if (r.error_code === 403 && tg)
      await S.db.prepare('UPDATE tg_user SET blocked = ? WHERE tg = ?').bind(blockVal(r), tg).run();
    if (Number(chat) < 0) await chatFix(S.db, chat, r); // guruh: supergroupga o'tgan yoki bot chiqarilgan
    return null;
  }
  const pid = r.result?.poll?.id;
  if (pid)
    await S.db
      .prepare('INSERT OR REPLACE INTO qpoll (id, chat, tg, qid, c, grp, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(String(pid), chat, tg || null, q.id, sh.c, grp ? 1 : 0, now())
      .run();
  return pid || true;
}
export async function onPollAnswer(S, pa) {
  const p = await S.db.prepare('SELECT * FROM qpoll WHERE id = ?').bind(String(pa.poll_id)).first();
  if (!p) return;
  const tg = pa.user?.id;
  if (!tg || !(pa.option_ids || []).length) return;
  const ok = pa.option_ids[0] === p.c ? 1 : 0;
  const nm = [pa.user?.first_name, pa.user?.last_name].filter(Boolean).join(' ').slice(0, 60) || null;
  const r = await S.db
    .prepare('INSERT OR IGNORE INTO qans (poll, tg, ok, ts, nm) VALUES (?, ?, ?, ?, ?)')
    .bind(p.id, tg, ok, now(), nm)
    .run();
  if (!r.meta.changes) return;
  // v13: avval faollik — test yakunidagi streak qatori shu javobni ham hisoblaydi
  // 11.10: savol qaysi fanniki bo'lsa — o'sha fan profiliga (joriy fani DHN bo'lsa ham JH quizi JH reytingiga); a'zolik yo'q bo'lsa — eski tg_user.pk
  const qf = (await import('./arena.mjs')).ARENAS.find(A => A.BY.has(p.qid))?.id || 'jh';
  const u =
    (await S.db.prepare('SELECT pk FROM mem WHERE tg = ? AND fan = ?').bind(tg, qf).first()) ||
    ((await S.db.prepare('SELECT 1 FROM mem WHERE tg = ?').bind(tg).first())
      ? null
      : await S.db.prepare("SELECT pk FROM tg_user WHERE tg = ? AND st = 'ok' AND pk IS NOT NULL").bind(tg).first());
  if (u) await addAct(S, u.pk, 1, ok);
  if (u)
    try {
      await (await import('./v33.mjs')).xkRecord(S, u.pk, [{ id: p.qid, ok }]);
    } catch (e) {
      console.error('xk', e?.stack || e);
    } // v33: «Xato kitobi»
  try {
    await seriesAnswer(S, p, tg, ok);
  } catch (e) {
    console.error('series', e?.stack || e);
  }
}
async function recentQids(S, tg) {
  const { results } = await S.db
    .prepare('SELECT qid FROM qpoll WHERE tg = ? ORDER BY ts DESC LIMIT 400')
    .bind(tg)
    .all();
  const m = new Map();
  results.forEach((r, i) => {
    if (!m.has(r.qid)) m.set(r.qid, i);
  });
  return m; // v32: qid → yaqinlik (0 — eng yangi)
}
const quizKb = (env, L) => ({
  inline_keyboard: [[{ text: tx(L, 'daily'), web_app: { url: appUrl(env, '?hub=daily') } }]],
}); // 16.11: bitta asosiy tugma
// Talaba «Yana savol» / /quiz bosdi: bepul — kuniga 3 ta, Premium — cheksiz
// «🎯 Savol» / «Yana» / /quiz — QuizBot uslubidagi test menyusi (v12; bepul limit seriesStart'da)
export async function quizMore(S, u) {
  if (u.st !== 'ok' || !u.pk) return;
  return seriesMenu(S, u);
}
export const optOn = (u, k) => {
  try {
    const o = JSON.parse(u.opt || '{}');
    return o[k] !== 0;
  } catch {
    return true;
  }
}; // learn.mjs ham shuni oladi

// ---------- referal ----------
export const refCode = tg => Number(tg).toString(36);
export const REF_COIN = { taklif: 100, oy: 10, yangi: 100, xarid: 0.1 }; // 28.11: ro'yxat bonusi va do'st xarididan ulush
export async function refRegister(S, pk, byCode) {
  const by = parseInt(String(byCode || ''), 36);
  if (!by || !pk) return;
  const inv = await S.db.prepare("SELECT tg, pk FROM tg_user WHERE tg = ? AND st = 'ok'").bind(by).first();
  if (!inv || inv.pk === pk) return;
  const r = await S.db.prepare('INSERT OR IGNORE INTO ref (pk, by_tg, ts) VALUES (?, ?, ?)').bind(pk, by, now()).run();
  if (r.meta?.changes)
    try {
      await offerGive(S, pk, 30, 7 * 864e5, 'ref30');
    } catch (e) {
      console.error('ref30 new', e?.stack || e);
    } // v30: kelgan do'stga darhol −30% (7 kun)
}
async function refComplete(S, pk, u) {
  const r = await S.db.prepare('SELECT * FROM ref WHERE pk = ? AND done = 0').bind(pk).first();
  if (!r) return;
  const ch = await S.db.prepare('UPDATE ref SET done = 1 WHERE pk = ? AND done = 0').bind(pk).run();
  if (!ch.meta.changes) return;
  const inv = await S.db.prepare('SELECT tg, pk, lang FROM tg_user WHERE tg = ?').bind(r.by_tg).first();
  await grantDays(S, pk, 3, 'ref');
  const { earnCoins } = await import('./v33.mjs'); // 28.11 (egasi 20-poll): referal — coin ham (statik import aylanma)
  await earnCoins(S, pk, REF_COIN.yangi);
  if (u) enqueue(S, [msgOf(u.tg, tx(u.lang, 'refGot'))]);
  if (inv?.pk) {
    await grantDays(S, inv.pk, 3, 'ref');
    // coin — oyiga REF_COIN.oy ta do'stgacha (Premium kunlari har do'st uchun)
    const c = await S.db
      .prepare(
        "INSERT INTO kv (k, v) VALUES (?1, '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 WHERE CAST(v AS INTEGER) < ?2 RETURNING v",
      )
      .bind('refm_' + dayTK().slice(0, 7) + '_' + r.by_tg, REF_COIN.oy)
      .first();
    if (c) await earnCoins(S, inv.pk, REF_COIN.taklif);
    // 25.10 Huquq oilasi: taraqqiyot (5 — elektron kitoblar, 10 — sertifikat + bosma kitob); sovg'a — xodim tekshiruvidan keyin
    const a = Number(
      (await S.db.prepare('SELECT COUNT(*) c FROM ref WHERE by_tg = ? AND done = 1').bind(r.by_tg).first())?.c || 0,
    );
    const g = a < 5 ? 5 : a < 10 ? 10 : 0,
      L = inv.lang;
    const prog = g
      ? tx(L, 'refProg', {
          bar: '🟩'.repeat(a - (g === 10 ? 5 : 0)) + '⬜'.repeat(g - a),
          a,
          g,
          q: g - a,
          g5: tx(L, g === 5 ? 'refG5' : 'refG10'),
        })
      : tx(L, 'refElchi');
    const mile = (a === 5 || a === 10) && !(await S.get('rms_' + r.by_tg + '_' + a));
    enqueue(S, [
      msgOf(
        inv.tg,
        tx(L, 'refDone', { n: u?.name || '' }) + (mile ? '\n\n' + tx(L, 'refMile', { a }) : '') + '\n\n' + prog,
      ),
    ]);
    if (mile) {
      await S.set('rms_' + r.by_tg + '_' + a, { t: now(), st: 'review' });
      const day = Number(
        (
          await S.db
            .prepare('SELECT COUNT(*) c FROM ref WHERE by_tg = ? AND done = 1 AND ts > ?')
            .bind(r.by_tg, now() - 864e5)
            .first()
        )?.c || 0,
      );
      const { results: staff } = await S.db.prepare("SELECT tg FROM tg_user WHERE r = 't' AND blocked = 0").all();
      enqueue(
        S,
        staff.map(t =>
          msgOf(
            t.tg,
            `🎁 Huquq oilasi: <b>${a} ta faol do‘st</b> — ${inv.pk} (tg ${inv.tg}).\nOxirgi 24 soatda faollashgan: ${day}${day >= 4 ? ' ⚠️ tekshiring' : ''}.\nSovg‘a: ${a === 5 ? 'elektron kitoblar' : 'sertifikat + bosma kitob'} — tekshirib, qo‘lda yuboring.`,
          ),
        ),
      );
    }
    await award(S, inv.pk, ['ref'], null);
  }
}

// ---------- reyting (haftalik) ----------
export const weekStart = (t = now()) => {
  const d = new Date(t + 5 * HOUR);
  const dow = (d.getUTCDay() + 6) % 7;
  return dayTK(t - dow * DAY);
};
// v31: gr — guruh (yoki fanning umumiy kodi); fan — umumiy reyting shu fan bo'yicha (poll #6). Ism/guruh — a'zolikdan
// person — 12.11 28-poll: bir odam — bir qator (Telegram akkaunt bo'yicha, hamma fan profillari yig'iladi); fan/guruh — filtr
export async function topWeek(S, gr, limit = 10, prev = false, fan = '', person = false) {
  const w = prev ? weekStart(now() - 7 * DAY) : weekStart(),
    w2 = prev ? weekStart() : '9999';
  const [gs, ...gb] = gr ? grSql('a.pk', gr) : [''];
  const key = person ? 'COALESCE(CAST(m.tg AS TEXT), a.pk)' : 'a.pk';
  const { results } = await S.db
    .prepare(`SELECT ${key} k, MIN(a.pk) pk, SUM(a.ok) p, SUM(a.n) n, MAX(m.name) name, ${person ? "''" : 'm.gr'} gr, ${person ? "''" : 'm.fan'} fan, MAX(m.tg) tg FROM act a LEFT JOIN mem m ON m.pk = a.pk
    WHERE a.day >= ? AND a.day < ? AND (m.tg IS NULL OR m.tg NOT IN (SELECT tg FROM tg_user WHERE r IN ('t', 'w'))) ${gr ? 'AND ' + gs : ''} ${fan ? 'AND m.fan = ?' : ''} GROUP BY ${key} ORDER BY p DESC, n DESC LIMIT ?`)
    .bind(w, w2, ...gb, ...(fan ? [fan] : []), limit)
    .all();
  const tc = s =>
    s
      .split(' ')
      .map(w => (w ? w[0].toUpperCase() + w.slice(1) : w))
      .join(' ');
  const L = results.map(r => ({
    name: r.name || tc(legacyName(r.pk)),
    gr: person ? '' : r.fan ? r.gr || '' : legacyGr(r.pk),
    fan: r.fan || '',
    p: r.p,
    n: r.n,
    pk: r.pk,
    k: r.k,
    tg: r.tg,
  }));
  // v31 (poll #23): bir xil ism — farqlovchi belgi (guruh yoki Telegram ID ning oxirgi 3 raqami); tg mijozga chiqmaydi
  const cnt = {};
  for (const x of L) cnt[x.name] = (cnt[x.name] || 0) + 1;
  for (const x of L) {
    if (cnt[x.name] > 1) x.name += x.gr ? ' · ' + x.gr : x.tg ? ' · #' + String(x.tg).slice(-3) : '';
    delete x.tg;
  }
  return L;
}

// ---------- har soatlik reja ----------
async function students(S, extra = '') {
  const { results } = await S.db
    .prepare(
      `SELECT tg, lang, gr, name, pk, opt, seen FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND fan = 'jh' ${extra} GROUP BY tg`,
    )
    .all(); // v31: JH profili bo'lgan hamma (joriy fani DHN bo'lsa ham); JH xabarlari JH profili bo'yicha
  return results;
}
async function markOnce(S, k) {
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, String(now())).run();
  return r.meta.changes > 0;
}

const AMQ_CHUNK = 30,
  AMQ_DIRECT = 8; // cron ichida ko'pi bilan 8 ta poll to'g'ridan-to'g'ri, qolgani DO orqali
// Ko'p talabaga quiz: ≤ 8 — shu yerda; ko'p bo'lsa — QuizTimer DO alarmlarida 30 tadan (har alarm o'z so'rov chegarasi bilan)
// pre — poll oldidan shu tartibda yuboriladigan matn kaliti (tx; masalan 'miss' «… 👇»): har talabaga 2 so'rov → bo'lak 20 ta, doim DO orqali
export async function fanQuiz(S, list, key, cap, pre = null) {
  const env = S.env || {},
    t = now(),
    size = pre ? 20 : AMQ_CHUNK;
  if (!env.QTIMER || (!pre && list.length <= AMQ_DIRECT)) return amqChunk(S, list, cap, pre);
  const stub = env.QTIMER.get(env.QTIMER.idFromName('main'));
  for (let i = 0; i * size < list.length; i++)
    await stub.fetch('https://timer/set', {
      method: 'POST',
      body: JSON.stringify({
        k: key + '_' + i,
        at: t + i * 3000,
        p: { job: 'amq', cap, pre, tgs: list.slice(i * size, (i + 1) * size) },
      }),
    });
  return 'navbat: ' + list.length;
}
// Ertalabki savol — berilgan talabalarga (QuizTimer DO bo'lagi yoki to'g'ridan-to'g'ri)
export async function amqChunk(S, tgs, cap = true, pre = null) {
  const env = S.env || {};
  let n = 0;
  for (const tg of tgs) {
    const u = await S.db
      .prepare(
        "SELECT tg, lang, gr, name, pk, opt FROM tg_user WHERE tg = ? AND r = 's' AND st = 'ok' AND blocked = 0 AND pk IS NOT NULL",
      )
      .bind(tg)
      .first();
    if (!u || !optOn(u, 'quiz') || (cap && !(await capTake(S, u.tg, 'core')))) continue; // «quiz» o'chirilgan bo'lsa — cap=false da ham yuborilmaydi
    if (pre)
      await tgApi(env, 'sendMessage', {
        chat_id: u.tg,
        text: tx(u.lang, pre, { n: first(u.name) }),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });
    const q = pickQ(await topicsOf(S, u.gr), await recentQids(S, u.tg));
    if (await sendQuiz(S, u.tg, u.tg, q, { kb: quizKb(env, u.lang), L: u.lang })) n++;
  }
  return n;
}
// 25.10: MUTE o'chgach birinchi hafta — 7 kunlik qaytarish (9 900 taklif) va A+ reklamasi yuborilmaydi; PROMO_PAUSE_UNTIL (YYYY-MM-DD, shu kundan boshlab yana yoqiladi)
const promoPaused = (env, t) => (env.PROMO_PAUSE_UNTIL || '') > dayTK(t);

export async function engageHourly(S, force = null) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return { skip: 'bot' };
  const t = now(),
    h = force?.h ?? tkHour(t),
    dow = force?.dow ?? tkDow(t),
    day = dayTK(t),
    out = {};
  // v13: osilib qolgan/pauzadagi testlar (sr_<chat>) — oxirgi savoldan 24 soat o'tgach o'chiriladi (har soat, jim soatlarda ham)
  try {
    await S.db
      .prepare(
        "DELETE FROM kv WHERE k >= 'sr_' AND k < 'sr`' AND COALESCE(json_extract(v, '$.sent'), json_extract(v, '$.t0'), 0) < ?",
      )
      .bind(t - DAY)
      .run();
  } catch (e) {
    console.error('srclean', e?.stack || e);
  }
  if (!force && quiet(t)) return { skip: 'quiet' };
  // 08:00 — ertalabki savol (har talabaga 1 ta quiz-poll + «Yana» / «Kunlik ish»)
  if (h === 8 && (force || (await markOnce(S, 'en_am_' + day)))) {
    // Cloudflare: bitta ishga tushirishda ≤ 50 tashqi so'rov — 30 dan ko'p bo'lsa QuizTimer DO orqali 30 tadan bo'laklab yuboriladi (2026-10-04: 76 dan 50 tasiga yetgan)
    const a3 = t - 3 * DAY,
      act3 = `AND (COALESCE(seen, 0) >= ${a3} OR COALESCE(ts, 0) >= ${a3} OR EXISTS (SELECT 1 FROM act a WHERE a.pk = tgu.pk AND a.day >= '${dayTK(a3)}'))`; // v32: 3+ kun faolsiz — 18:00 da «sog'indik» savoli (bir kunda ikki savol emas)
    out.am = await fanQuiz(
      S,
      (await students(S, act3)).filter(u => optOn(u, 'quiz')).map(u => u.tg),
      'amq_' + day,
      true,
    );
  }
  // 09:00 — ertalabki savol kimgadir yetmagan bo'lsa (tarmoq/limit xatosi), bugun bitta ham shaxsiy quiz olmaganlarga qayta urinish
  if (h === 9 && (force || (await markOnce(S, 'en_am2_' + day)))) {
    const d0 = Date.parse(day + 'T00:00:00Z') - 5 * HOUR;
    const list = (
      await students(S, `AND tg NOT IN (SELECT tg FROM qpoll WHERE grp = 0 AND tg IS NOT NULL AND ts >= ${d0})`)
    )
      .filter(u => optOn(u, 'quiz'))
      .map(u => u.tg);
    out.am2 = list.length ? await fanQuiz(S, list, 'amq2_' + day, true) : 0;
  }
  // 12:00 — guruh chatlarida viktorina (har chatga bitta)
  if (h === 12 && (force || (await markOnce(S, 'en_gq_' + day)))) {
    const { results } = await S.db.prepare('SELECT DISTINCT chat, gr FROM tg_chat').all();
    const done = new Set();
    let n = 0;
    for (const c of results) {
      if (done.has(c.chat) || Number(c.chat) === DHN_CHAT_ID) continue;
      done.add(c.chat);
      if (await groupTournament(S, c.chat, c.gr)) n++;
    } // 18.10: DHN guruhiga JH turniri emas — o'z jadvali (dhngp.mjs)
    out.grp = n;
  }
  // 18:00 — qaytarish (3 va 7 kun faolsiz) + seshanba/juma A+ Huquq
  if (h === 18 && (force || (await markOnce(S, 'en_pm_' + day)))) out.back = await winBack(S, t);
  if (h === 18 && (dow === 2 || dow === 5) && !promoPaused(env, t) && (force || (await markOnce(S, 'en_ap_' + day)))) {
    let n = 0;
    for (const u of await students(S)) {
      if (!optOn(u, 'promo')) continue;
      if (
        await capSend(
          S,
          u.tg,
          [
            msgOf(u.tg, tx(u.lang, 'aplus'), {
              inline_keyboard: [
                [{ text: tx(u.lang, 'aplusBtn'), url: 'https://t.me/aplushuquq_bot?startapp=src_doyse' }],
              ],
            }),
          ],
          'promo',
        )
      )
        n++;
    }
    out.aplus = n;
  }
  // 20:00 — streak eslatmasi (bugun < 10 savol, oxirgi 7 kunda faol). Yakshanba — musobaqa kuni, o'tkazib yuboriladi
  if (h === 20 && dow !== 0 && (force || (await markOnce(S, 'en_ev_' + day)))) {
    // 16.11: bitta guruhlangan so'rov — akkauntning HAMMA fan profillari bo'yicha kunlik javoblar (seriya ham shunday sanaladi); sikl ichida faqat muzlatilgan kunlar (kv, bitta load)
    const { results } = await S.db
      .prepare(`SELECT u.tg, u.lang, u.name, u.pk, u.opt, group_concat(d.day || ':' || d.n) days FROM tg_user u
      JOIN (SELECT p.tg, a.day, SUM(a.n) n FROM act a JOIN (SELECT tg, pk FROM mem UNION SELECT tg, pk FROM tg_user WHERE pk IS NOT NULL) p ON p.pk = a.pk WHERE a.day >= ?1 GROUP BY p.tg, a.day) d ON d.tg = u.tg
      WHERE u.r = 's' AND u.st = 'ok' AND u.blocked = 0 AND u.pk IS NOT NULL GROUP BY u.tg HAVING MAX(d.day) >= ?2`)
      .bind(dayTK(t - 120 * DAY), dayTK(t - 7 * DAY))
      .all(); // shortcut: seriya 120 kungacha sanaladi; uzunroq seriya bo'lsa — oraliqni kengaytirish
    const due = results
      .map(u => ({
        ...u,
        rows: String(u.days || '')
          .split(',')
          .map(x => {
            const [dd, nn] = x.split(':');
            return { day: dd, n: Number(nn) || 0 };
          })
          .sort((a, b) => b.day.localeCompare(a.day)),
      }))
      .map(u => ({ ...u, d: u.rows.find(r => r.day === day)?.n || 0 }))
      .filter(u => u.d < STREAK_N && optOn(u, 'rem'));
    await S.load(due.map(u => 'fzd_' + u.pk));
    let n = 0;
    for (const u of due) {
      const s = (await streakOf(S, u.pk, u.rows)).streak;
      // 17.12 (Sultan karta 7): faqat seriya uzilay desa (s > 0), kuniga ko'pi bilan 1 marta (en_ev_ belgisi), Doysecha rasmi bilan
      if (s <= 0) continue;
      const text = tx(u.lang, 'eveningPet', { n: first(u.name), s, d: u.d, r: STREAK_N - u.d });
      if (
        await capSend(
          S,
          u.tg,
          [
            petEslatma(u.tg, text, {
              inline_keyboard: [[{ text: tx(u.lang, 'practice'), web_app: { url: appUrl(env, '?hub=daily') } }]],
            }),
          ],
          'core',
        )
      )
        n++;
    }
    out.eve = n;
  }
  // har soat: ro'yxatni tugatmaganlar (1 soat va 24 soatdan keyin)
  out.reg = await regReminders(S, t);
  return out;
}

async function winBack(S, t) {
  const env = S.env || {},
    plan = await planOf(S),
    out = { d3: 0, d7: 0 };
  // v13: «birinchi oy» taklifi — hech qachon to'lamaganlarga; avval xabar limiti (cap), keyin belgi va taklif (limit to'lsa — taklif yaratilmaydi, keyingi kun qayta urinadi)
  const { results } = await S.db
    .prepare(`SELECT u.tg, u.lang, u.name, u.pk, u.gr, u.opt, u.seen, (SELECT MAX(day) FROM act WHERE pk = u.pk) last,
    EXISTS (SELECT 1 FROM pay WHERE pk = u.pk AND status = 'paid') paid
    FROM tg_user u WHERE u.r = 's' AND u.st = 'ok' AND u.blocked = 0 AND u.pk IS NOT NULL`)
    .all();
  const w7 = 'wb7_' + Math.floor(t / (30 * DAY)) + '_',
    w3 = 'wb3_' + Math.floor(t / (7 * DAY)) + '_';
  await S.load(results.flatMap(u => [w7 + u.pk, w3 + u.pk])); // 16.11: belgilar bitta (90 talik) so'rovda — sikl ichida kv o'qilmaydi
  const d3 = [],
    has = async k => (await S.get(k)) != null;
  for (const u of results) {
    const lastT = Math.max(u.seen || 0, u.last ? Date.parse(u.last + 'T12:00:00Z') : 0),
      idle = t - lastT;
    if (!optOn(u, 'rem')) continue;
    if (idle >= 7 * DAY) {
      if (u.paid || promoPaused(env, t)) continue;
      const k = w7 + u.pk;
      if (await has(k)) continue;
      const p = await premiumOf(S, u.gr, u.pk);
      if (p.on) continue;
      if (!(await capTake(S, u.tg)) || !(await markOnce(S, k))) continue;
      if (OFFER_PRICE < plan.price) await S.set('of_' + u.pk, { price: OFFER_PRICE, until: t + OFFER_MS, k: 'back7' });
      enqueue(S, [
        msgOf(u.tg, tx(u.lang, 'offer7', { n: first(u.name), p: fmtSum(OFFER_PRICE), f: fmtSum(plan.price) }), {
          inline_keyboard: [[{ text: tx(u.lang, 'payCard', { p: fmtSum(OFFER_PRICE) }), callback_data: 'pc' }]],
        }),
      ]);
      out.d7++;
    } else if (idle >= 3 * DAY) {
      if (!optOn(u, 'quiz')) continue; // «👇» matni quiz bilan birga — quiz o'chirilgan bo'lsa yubormaymiz
      const k = w3 + u.pk;
      if (await has(k)) continue;
      if (!(await capTake(S, u.tg)) || !(await markOnce(S, k))) continue;
      d3.push(u.tg);
      out.d3++;
    }
  }
  // «sog'indik… 👇» matni va savol bitta oqimda, ketma-ket (QuizTimer DO): avval matn, keyin poll; cap allaqachon olingan
  if (d3.length) await fanQuiz(S, d3, 'wb3q_' + dayTK(t), false, 'miss');
  return out;
}

// Ro'yxatdan o'tishni tugatmaganlar: qayerda to'xtagan bo'lsa, shu qadamdan davom
let resumeFn = null;
export const setResume = fn => {
  resumeFn = fn;
};
async function regReminders(S, t) {
  if (!resumeFn) return 0;
  const { results } = await S.db
    .prepare(
      "SELECT tg, lang, st, seen FROM tg_user WHERE r = 's' AND (st IS NULL OR st <> 'ok') AND blocked = 0 AND seen < ? AND seen > ?",
    )
    .bind(t - HOUR, t - 26 * HOUR)
    .all(); // resumeMsg faqat lang va st ni o'qiydi
  let n = 0;
  for (const u of results) {
    const k = t - u.seen >= 24 * HOUR ? 'r24' : 'r1';
    if (!(await markOnce(S, 'rg_' + k + '_' + u.tg))) continue;
    const r = resumeFn(S.env || {}, u);
    if (!r) continue;
    if (await capSend(S, u.tg, [msgOf(u.tg, tx(u.lang, 'regLeft')), msgOf(u.tg, r.text, r.kb)])) n++;
  }
  return n;
}
