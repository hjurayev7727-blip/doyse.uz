// v12: QuizBot uslubidagi taymerli test.
//  • Shaxsiy chat: «🎯 Savol» → test turi (aralash / mavzu / xatolarim[Premium]) → uzunlik (5/10/20) → savollar ketma-ket,
//    har biriga 30–45 s (Telegram open_period). Javob berilsa — darhol keyingisi, vaqt tugasa — QuizTimer signali bilan.
//    2 ta ketma-ket javobsiz — pauza («▶ Davom etish»). Bepul — kuniga 3 savol, Premium — cheksiz.
//    Yakunda: natija, vaqt, foiz, streak, kunlik o'rin, xatolar ro'yxati, «Qayta» / «Ulashish» / «Boshqa test».
//  • Guruh chati: 12:00 — 10 savollik turnir (30 s dan), oxirida «eng to'g'ri va tez» top-5.
// Holat: kv 'sr_<chat>'; taymer: QuizTimer Durable Object (alarm) → seriesTick().
// v13: holat versiyali (st.v) — taymer, javob va «Davom etish» bir vaqtda kelsa, faqat bittasi keyingi savolga o'tkazadi (CAS)
import { foReady } from './fo.mjs';
import { DurableObject } from 'cloudflare:workers';
import { now, dayTK, rnd } from './util.mjs';
import { tgApi, enqueue } from './outbox.mjs';
import { QZ } from './quiz_data.mjs';
import { DQ } from './darslik_data.mjs';
import { premiumOf } from './premium.mjs';
import { Store } from './store.mjs';
import { loadGroups, mnomOf } from './game.mjs';
import { topicsOf, pickQ, sendQuiz, streakOf, msgOf, botName, HOUR, amqChunk } from './engage.mjs';

const byId = new Map(QZ.concat(DQ.map(q => ({ ...q, sd: 1 }))).map(q => [q.id, q])); // 13.10: pickQ (engage) darslik bankidan ham tanlaydi
const FREE_Q = 3,
  LENS = [5, 10, 20],
  GROUP_N = 10,
  GROUP_OPEN = 30;
const MIDS = Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0')); // mavzu nomlari — mnomOf (uz/ru/en)
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const T = {
  uz: {
    goFree: '🚀 Boshladik! {n} ta savol — bugungi bepul limit (kuniga {f} ta). Premium bilan — cheksiz test.',
    pick: '🎯 <b>Test</b> — qaysi savollardan?',
    mix: '🎯 Aralash (o‘tilgan mavzular)',
    topic: '📚 Mavzu tanlash',
    mis: '🔁 Xatolarim',
    len: 'Nechta savol? Har savolga 30–45 soniya.',
    go: '🚀 Boshladik! {n} ta savol.',
    pause: '⏸ Test to‘xtatildi — 2 ta savolga javob berilmadi.',
    cont: '▶ Davom etish',
    stop: '⏹ To‘xtatish',
    freeOut: 'Bugungi {n} ta bepul savol tugadi. Ertaga 08:00 da yana ochiladi. Hozir davom etish uchun — Premium.',
    prem: '⭐ Premium',
    noMis: '✅ Hozircha quizda xato qilgan savolingiz yo‘q.',
    misPrem: '🔁 «Xatolarim» — Premium imkoniyat.',
    res: '🏁 <b>Test yakunlandi</b>\n\n✅ {s} / {n} ({p}%) · ⏱ {t}\n{st}\n📊 Bugungi testlar orasida: <b>#{r}</b> ({m} ta)',
    again: '🔁 Qayta',
    share: '📤 Ulashish',
    other: '🎯 Boshqa test',
    wrong: '\n\n<b>Xatolar:</b>\n',
    streakOn: '🔥 Streak: {s} kun — bugun saqlandi',
    streakLeft: '🔥 Streak uchun bugun yana {r} ta savol',
    stopped: '⏹ Test to‘xtatildi.',
    shareTx: 'DOYSE testida {s}/{n} natija oldim ({t}). Sen-chi? ⚖️',
  },
  ru: {
    goFree: '🚀 Начали! Вопросов: {n} — бесплатный лимит на сегодня ({f} в день). С Premium — без ограничений.',
    pick: '🎯 <b>Тест</b> — какие вопросы?',
    mix: '🎯 Смешанный (пройденные темы)',
    topic: '📚 Выбрать тему',
    mis: '🔁 Мои ошибки',
    len: 'Сколько вопросов? На каждый 30–45 секунд.',
    go: '🚀 Начали! {n} вопросов.',
    pause: '⏸ Тест остановлен — 2 вопроса без ответа.',
    cont: '▶ Продолжить',
    stop: '⏹ Остановить',
    freeOut:
      'Бесплатные вопросы на сегодня ({n}) закончились. Завтра в 08:00 они откроются снова. Продолжить сейчас — с Premium.',
    prem: '⭐ Premium',
    noMis: '✅ Пока нет вопросов с ошибками.',
    misPrem: '🔁 «Мои ошибки» — функция Premium.',
    res: '🏁 <b>Тест завершён</b>\n\n✅ {s} / {n} ({p}%) · ⏱ {t}\n{st}\n📊 Среди сегодняшних тестов: <b>#{r}</b> (из {m})',
    again: '🔁 Ещё раз',
    share: '📤 Поделиться',
    other: '🎯 Другой тест',
    wrong: '\n\n<b>Ошибки:</b>\n',
    streakOn: '🔥 Серия: {s} дн. — сегодня сохранена',
    streakLeft: '🔥 Для серии сегодня ещё {r} вопр.',
    stopped: '⏹ Тест остановлен.',
    shareTx: 'Мой результат в тесте DOYSE — {s}/{n} ({t}). А у тебя? ⚖️',
  },
  en: {
    goFree: '🚀 Let’s go! {n} questions — today’s free limit ({f} a day). Premium: unlimited tests.',
    pick: '🎯 <b>Test</b> — which questions?',
    mix: '🎯 Mixed (covered topics)',
    topic: '📚 Pick a topic',
    mis: '🔁 My mistakes',
    len: 'How many questions? 30–45 seconds each.',
    go: '🚀 Let’s go! {n} questions.',
    pause: '⏸ Test paused — 2 questions left unanswered.',
    cont: '▶ Continue',
    stop: '⏹ Stop',
    freeOut: 'Today’s {n} free questions are used up. They open again tomorrow at 08:00. To keep going now — Premium.',
    prem: '⭐ Premium',
    noMis: '✅ No quiz mistakes yet.',
    misPrem: '🔁 “My mistakes” is a Premium feature.',
    res: '🏁 <b>Test finished</b>\n\n✅ {s} / {n} ({p}%) · ⏱ {t}\n{st}\n📊 Among today’s tests: <b>#{r}</b> (of {m})',
    again: '🔁 Again',
    share: '📤 Share',
    other: '🎯 Another test',
    wrong: '\n\n<b>Mistakes:</b>\n',
    streakOn: '🔥 Streak: {s} days — kept today',
    streakLeft: '🔥 {r} more questions today for your streak',
    stopped: '⏹ Test stopped.',
    shareTx: 'I scored {s}/{n} on the DOYSE test ({t}). Can you beat it? ⚖️',
  },
};
const tt = (L, k, v = {}) => ((T[L] || T.uz)[k] ?? T.uz[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const fmtT = ms => {
  const s = Math.round(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const openOf = q => (q.q.length + q.o.join('').length > 170 ? 45 : 30);
const say = (env, chat, text, kb) =>
  tgApi(env, 'sendMessage', {
    chat_id: chat,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(kb ? { reply_markup: kb } : {}),
  });

// ---------- taymer (Durable Object) ----------
export class QuizTimer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      await foReady(env);
      ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS t (k TEXT PRIMARY KEY, at INTEGER NOT NULL, p TEXT NOT NULL)');
    });
  }
  async fetch(req) {
    const { k, at, p } = await req.json();
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO t (k, at, p) VALUES (?, ?, ?)',
      String(k),
      Number(at),
      JSON.stringify(p || {}),
    );
    const cur = await this.ctx.storage.getAlarm();
    if (!cur || cur > at) await this.ctx.storage.setAlarm(at);
    return Response.json({ ok: 1 });
  }
  async alarm() {
    // bitta alarm ≤ 50 tashqi so'rov: ko'pi bilan 15 ta tick yoki bitta «amq» bo'lagi (30 ta poll); qolgani keyingi alarmda
    // v13: qator kalit VA vaqt (at) bo'yicha o'chiriladi — tick paytida qo'yilgan yangi taymer (shu kalit, yangi at) o'chib ketmaydi;
    //      tick xato bersa — 10/20 s dan keyin qayta (ko'pi bilan 3 marta), seriya osilib qolmaydi
    const sql = this.ctx.storage.sql,
      rows = sql.exec('SELECT k, at, p FROM t WHERE at <= ? ORDER BY at LIMIT 15', Date.now() + 200).toArray();
    const pend = [],
      S = new Store(this.env.DB, this.env, { waitUntil: p => pend.push(p) });
    try {
      await loadGroups(S);
    } catch (e) {
      console.error('groups', e?.stack || e);
    } // DO izolyatida GROUPS standart bo'lib qolmasin (topicsOf)
    const del = r => sql.exec('DELETE FROM t WHERE k = ? AND at = ?', r.k, r.at);
    let i = 0;
    for (const r of rows) {
      const p = JSON.parse(r.p);
      if (p.job === 'dhnev') {
        del(r);
        try {
          await (await import('./dhngp.mjs')).dhnEvJob(S, p);
        } catch (e) {
          console.error('dhnev', e?.stack || e);
        }
        continue;
      } // 18.10: DHN maxsus quiz (eslatma / boshlash)
      if (p.job === 'amq') {
        if (i > 0) break;
        del(r); // poll qayta yuborilmasin (dublikat) — oldin o'chiriladi
        try {
          await amqChunk(S, p.tgs || [], p.cap !== false, p.pre || null);
        } catch (e) {
          console.error('amq', e?.stack || e);
        }
        break;
      }
      i++;
      try {
        await seriesTick(S, p);
        del(r);
      } catch (e) {
        console.error('tick', e?.stack || e);
        const n = (p.r || 0) + 1;
        if (n >= 3) del(r);
        else
          sql.exec(
            'UPDATE t SET at = ?, p = ? WHERE k = ? AND at = ?',
            Date.now() + 10000 * n,
            JSON.stringify({ ...p, r: n }),
            r.k,
            r.at,
          );
      }
    }
    await Promise.allSettled(pend);
    const next = sql.exec('SELECT MIN(at) a FROM t').one().a;
    if (next != null) await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 100));
  }
}
async function timer(S, key, at, p) {
  const env = S.env || {};
  if (!env.QTIMER) return;
  const stub = env.QTIMER.get(env.QTIMER.idFromName('main'));
  const r = await stub.fetch('https://timer/set', { method: 'POST', body: JSON.stringify({ k: key, at, p }) });
  if (!r.ok) throw new Error('timer ' + r.status);
}
// taymer qo'yilmasa seriya osilib qoladi — bir marta qayta urinish
export async function armTimer(S, key, at, p) {
  try {
    await timer(S, key, at, p);
  } catch {
    try {
      await timer(S, key, at, p);
    } catch (e) {
      console.error('timer', e?.stack || e);
    }
  }
}

// ---------- holat ----------
const KEY = chat => 'sr_' + chat;
const getSt = S => chat =>
  S.db
    .prepare('SELECT v FROM kv WHERE k = ?')
    .bind(KEY(chat))
    .first()
    .then(r => (r ? JSON.parse(r.v) : null));
const putSt = (S, st) => {
  st.v = st.v || 0;
  return S.db
    .prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
    .bind(KEY(st.chat), JSON.stringify(st))
    .run();
};
// compare-and-set: holat o'qilgandan beri o'zgarmagan bo'lsagina yoziladi (v + 1); false — boshqa jarayon ulgurdi, o'tish bekor
async function casSt(S, st) {
  const pv = st.v || 0;
  st.v = pv + 1;
  const r = await S.db
    .prepare("UPDATE kv SET v = ? WHERE k = ? AND COALESCE(json_extract(v, '$.v'), 0) = ?")
    .bind(JSON.stringify(st), KEY(st.chat), pv)
    .run();
  return r.meta.changes > 0;
}
const delSt = (S, chat) => S.db.prepare('DELETE FROM kv WHERE k = ?').bind(KEY(chat)).run();
async function todayPrivate(S, tg) {
  const d0 = Date.parse(dayTK() + 'T00:00:00Z') - 5 * HOUR;
  return (await S.db.prepare('SELECT COUNT(*) n FROM qpoll WHERE tg = ? AND grp = 0 AND ts >= ?').bind(tg, d0).first())
    .n;
}
// Quizda xato qilingan va keyin to'g'ri javob berilmagan savollar
export async function quizMistakes(S, tg, limit = 50) {
  const { results } = await S.db
    .prepare(`SELECT p.qid, MAX(a.ts) t, MAX(CASE WHEN a.ok = 1 THEN a.ts ELSE 0 END) okt, MAX(CASE WHEN a.ok = 0 THEN a.ts ELSE 0 END) badt
    FROM qans a JOIN qpoll p ON p.id = a.poll WHERE a.tg = ? GROUP BY p.qid HAVING badt > okt ORDER BY badt DESC LIMIT ?`)
    .bind(tg, limit)
    .all();
  return results.map(r => r.qid).filter(id => byId.has(id));
}

// ---------- shaxsiy test: menyu ----------
export async function seriesMenu(S, u) {
  const L = u.lang || 'uz';
  return say(S.env || {}, u.tg, tt(L, 'pick'), {
    inline_keyboard: [
      [{ text: tt(L, 'mix'), callback_data: 'sm_mix' }],
      [{ text: tt(L, 'topic'), callback_data: 'sm_top' }],
      [{ text: tt(L, 'mis'), callback_data: 'sm_mis' }],
    ],
  });
}
export async function seriesCb(S, u, d) {
  const env = S.env || {},
    L = u.lang || 'uz';
  if (d === 'sm_top')
    return say(env, u.tg, tt(L, 'topic'), {
      inline_keyboard: MIDS.map(m => ({ text: m.slice(1) + ' · ' + mnomOf(m, L), callback_data: 'sm_' + m })).reduce(
        (a, b, i) => (i % 2 ? a[a.length - 1].push(b) : a.push([b]), a),
        [],
      ),
    });
  if (d === 'sm_mis' && !(await premiumOf(S, u.gr, u.pk)).on)
    return say(env, u.tg, tt(L, 'misPrem'), { inline_keyboard: [[{ text: tt(L, 'prem'), callback_data: 'pc' }]] });
  const mode = d.slice(3); // mix | mis | m01..m15
  if (d.startsWith('sm_'))
    return say(env, u.tg, tt(L, 'len'), {
      inline_keyboard: [LENS.map(n => ({ text: String(n), callback_data: 'sl_' + mode + '_' + n }))],
    });
  if (d.startsWith('sl_')) {
    const [, m, n] = d.split('_');
    return seriesStart(S, u, m, Number(n));
  }
  if (d === 'sc') return seriesResume(S, u);
  if (d === 'sx') {
    await delSt(S, u.tg);
    return say(env, u.tg, tt(L, 'stopped'));
  }
  if (d === 'sr') {
    const last = await S.get('srl_' + u.tg);
    return last ? seriesStart(S, u, last.mode, last.n) : seriesMenu(S, u);
  }
}
export async function seriesStart(S, u, mode, n) {
  const env = S.env || {},
    L = u.lang || 'uz';
  n = LENS.includes(n) ? n : 10;
  const p = await premiumOf(S, u.gr, u.pk);
  if (mode === 'mis' && !p.on)
    return say(env, u.tg, tt(L, 'misPrem'), { inline_keyboard: [[{ text: tt(L, 'prem'), callback_data: 'pc' }]] }); // eski/soxta sl_mis_ tugmasi
  // v14: bepul foydalanuvchiga — tanlangan uzunlik bugungi qolgan bepul savollar bilan cheklanadi («20 ta savol» deb va'da qilinmaydi)
  const used = p.on ? 0 : await todayPrivate(S, u.tg),
    want = n;
  if (!p.on && used >= FREE_Q)
    return say(env, u.tg, tt(L, 'freeOut', { n: FREE_Q }), {
      inline_keyboard: [[{ text: tt(L, 'prem'), callback_data: 'pc' }]],
    });
  if (!p.on) n = Math.min(n, FREE_Q - used);
  let pool;
  if (mode === 'mis') {
    pool = (await quizMistakes(S, u.tg, n)).map(id => byId.get(id));
    if (!pool.length) return say(env, u.tg, tt(L, 'noMis'));
  } else {
    const topics = /^m\d\d$/.test(mode) ? [mode] : await topicsOf(S, u.gr);
    // avval berilgan savollar (oxirgi 400 ta) takrorlanmasin; mavzu tugasa — pickQ o'zi qaytadan aylanadi
    const { results: seen } = await S.db
      .prepare('SELECT qid FROM qpoll WHERE tg = ? ORDER BY ts DESC LIMIT 400')
      .bind(u.tg)
      .all();
    const avoid = new Map(),
      mine = new Set(),
      list = [];
    seen.forEach((r, i) => {
      if (!avoid.has(r.qid)) avoid.set(r.qid, i);
    }); // v32: eng eski berilgan avval qaytadi
    for (let i = 0; i < n; i++) {
      const q = pickQ(topics, avoid);
      if (mine.has(q.id)) break;
      avoid.set(q.id, -1 - i);
      mine.add(q.id);
      list.push(q);
    }
    pool = list;
  }
  const st = {
    id: rnd(6),
    chat: u.tg,
    tg: u.tg,
    grp: 0,
    L,
    pk: u.pk,
    mode,
    qids: pool.map(q => q.id),
    n: pool.length,
    i: 0,
    score: 0,
    wrong: [],
    t0: now(),
    misses: 0,
    poll: null,
    prem: p.on ? 1 : 0,
  };
  await S.set('srl_' + u.tg, { mode, n: want });
  await putSt(S, st);
  await say(env, u.tg, tt(L, !p.on && st.n < want ? 'goFree' : 'go', { n: st.n, f: FREE_Q }));
  return sendNext(S, st);
}
// «▶ Davom etish» — faqat pauzadagi testni davom ettiradi (eski tugma ochiq savolni qayta yubormaydi)
async function seriesResume(S, u) {
  const st = await getSt(S)(u.tg);
  if (!st) return seriesMenu(S, u);
  if (!st.paused) return;
  st.paused = 0;
  st.misses = 0;
  if (!(await casSt(S, st))) return;
  return sendNext(S, st);
}

// navbatdagi savol (yoki yakun)
async function sendNext(S, st) {
  const env = S.env || {};
  if (st.i >= st.n) return finish(S, st);
  if (!st.grp && !st.prem && (await todayPrivate(S, st.tg)) >= FREE_Q) {
    await delSt(S, st.chat);
    await say(env, st.chat, tt(st.L, 'freeOut', { n: FREE_Q }), {
      inline_keyboard: [[{ text: tt(st.L, 'prem'), callback_data: 'pc' }]],
    });
    return st.i ? finish(S, st, true) : null;
  }
  const q = st.qx ? st.qx[st.i] : byId.get(st.qids[st.i]);
  if (!q) {
    st.i++;
    return sendNext(S, st);
  } // 18.10: qx — tayyor savollar (DHN guruhi turniri)
  const open = st.grp ? GROUP_OPEN : openOf(q);
  const num = st.i + 1 + '/' + st.n + '. ';
  const pid = await sendQuiz(
    S,
    st.chat,
    st.grp ? null : st.tg,
    { ...q, q: num + q.q },
    {
      grp: st.grp,
      L: st.L,
      pre: false,
      open,
      kb: st.grp ? null : { inline_keyboard: [[{ text: tt(st.L, 'stop'), callback_data: 'sx' }]] },
    },
  );
  if (!pid) {
    await delSt(S, st.chat);
    return;
  }
  st.poll = String(pid);
  st.sent = now();
  if (!(await casSt(S, st))) return; // test to'xtatildi yoki yangisi boshlandi
  await armTimer(S, KEY(st.chat), st.sent + (open + 2) * 1000, { chat: st.chat, sid: st.id, i: st.i });
}
// Vaqt tugadi (QuizTimer)
export async function seriesTick(S, p) {
  const st = await getSt(S)(p.chat);
  if (!st || st.id !== p.sid || st.i !== p.i || st.paused) return;
  st.i++;
  if (!st.grp) {
    st.misses = (st.misses || 0) + 1;
    const q = byId.get(st.qids[st.i - 1]);
    if (q) st.wrong.push(q.id); // javobsiz savol — xato (pauzadan oldingisi ham)
    if (st.misses >= 2 && st.i < st.n) {
      st.paused = 1;
      if (!(await casSt(S, st))) return;
      return say(S.env || {}, st.chat, tt(st.L, 'pause'), {
        inline_keyboard: [
          [
            { text: tt(st.L, 'cont'), callback_data: 'sc' },
            { text: tt(st.L, 'stop'), callback_data: 'sx' },
          ],
        ],
      });
    }
  }
  if (!(await casSt(S, st))) return;
  return sendNext(S, st);
}
// Javob keldi (onPollAnswer'dan): shaxsiy testda — darhol keyingisi
export async function seriesAnswer(S, poll, tg, ok) {
  const st = await getSt(S)(poll.chat);
  if (!st || st.poll !== String(poll.id)) return;
  if (st.grp) return; // turnir — faqat taymer bilan
  if (st.tg !== tg) return;
  st.misses = 0;
  if (ok) st.score++;
  else st.wrong.push(poll.qid);
  st.i++;
  if (!(await casSt(S, st))) return; // taymer ulgurgan bo'lsa — bu javob o'tishni takrorlamaydi
  return sendNext(S, st);
}
async function finish(S, st, partial) {
  const env = S.env || {};
  await delSt(S, st.chat);
  if (st.grp) return groupFinish(S, st);
  const done = Math.min(st.i, st.n),
    ms = now() - st.t0,
    pct = done ? Math.round((st.score * 100) / done) : 0;
  const day = dayTK(),
    k = 'srd_' + day;
  const list = (await S.get(k, [])).filter(x => x.id !== st.id);
  list.push({ id: st.id, tg: st.tg, p: pct, ms });
  list.sort((a, b) => b.p - a.p || a.ms - b.ms);
  await S.set(k, list.slice(0, 1000));
  const rank = list.findIndex(x => x.id === st.id) + 1;
  const sk = await streakOf(S, st.pk);
  const stx = sk.alive ? tt(st.L, 'streakOn', { s: sk.streak }) : tt(st.L, 'streakLeft', { r: 10 - sk.today });
  let txt = tt(st.L, 'res', { s: st.score, n: done, p: pct, t: fmtT(ms), st: stx, r: rank, m: list.length });
  const wr = [...new Set(st.wrong)]
    .map(id => byId.get(id))
    .filter(Boolean)
    .slice(0, 10);
  if (wr.length)
    txt +=
      tt(st.L, 'wrong') +
      wr
        .map(q => '❌ ' + esc(q.q.length > 90 ? q.q.slice(0, 88) + '…' : q.q) + '\n   ✅ <i>' + esc(q.o[0]) + '</i>')
        .join('\n');
  const shareUrl =
    'https://t.me/share/url?url=' +
    encodeURIComponent('https://t.me/' + botName(env) + '?startapp=hub_blitz') +
    '&text=' +
    encodeURIComponent(tt(st.L, 'shareTx', { s: st.score, n: done, t: fmtT(ms) }));
  return say(env, st.chat, txt.slice(0, 4000), {
    inline_keyboard: [[{ text: tt(st.L, 'again'), callback_data: 'sr' }], [{ text: tt(st.L, 'share'), url: shareUrl }]],
  }); // ulashish — Telegram share oynasi (t.me/share), Mini App tugmasi bo'la olmaydi
}

// ---------- guruh turniri ----------
// o (18.10, DHN guruhi): qs — tayyor savollar {id, q, o (0 — to'g'ri), e}, head — boshlanish matni, foot / none — yakun matnlari (HTML)
export async function groupTournament(S, chat, gr, o = {}) {
  const env = S.env || {},
    cur = await getSt(S)(chat);
  if (cur && now() - cur.t0 < 30 * 60e3) return false; // turnir davom etmoqda
  let list = o.qs || [];
  if (!o.qs) {
    const topics = await topicsOf(S, gr),
      avoid = new Set();
    for (let i = 0; i < GROUP_N; i++) {
      const q = pickQ(topics, avoid);
      if (avoid.has(q.id)) break;
      avoid.add(q.id);
      list.push(q);
    }
  }
  if (!list.length) return false;
  const st = {
    id: rnd(6),
    chat,
    tg: null,
    grp: 1,
    L: 'uz',
    qids: list.map(q => q.id),
    n: list.length,
    i: 0,
    t0: now(),
    polls: [],
    ...(o.qs ? { qx: list, foot: o.foot, none: o.none, top: o.top, unpin: o.unpin } : {}),
  };
  await putSt(S, st);
  await say(
    env,
    chat,
    o.head ||
      '🏆 <b>Kunlik turnir</b> — ' +
        st.n +
        ' ta savol, har biriga ' +
        GROUP_OPEN +
        ' soniya. Eng ko‘p to‘g‘ri va eng tez javob berganlar oxirida e’lon qilinadi. Boshladik! 🚀',
  );
  await sendNext(S, st);
  return true;
}
async function groupFinish(S, st) {
  const { results } = await S.db
    .prepare(`SELECT a.tg, MAX(a.nm) nm, SUM(a.ok) ok, SUM(a.ts - p.ts) ms, COUNT(*) n, (SELECT name FROM tg_user WHERE tg = a.tg) name
    FROM qans a JOIN qpoll p ON p.id = a.poll WHERE p.chat = ? AND p.grp = 1 AND p.ts >= ? GROUP BY a.tg ORDER BY ok DESC, ms ASC LIMIT ?`)
    .bind(st.chat, st.t0 - 5000, st.top || 5)
    .all();
  if (st.unpin) await tgApi(S.env || {}, 'unpinChatMessage', { chat_id: st.chat, message_id: st.unpin }); // 18.10: e'lon quizdan keyin pindan olinadi
  const medal = ['🥇', '🥈', '🥉'].concat(Array.from({ length: 7 }, (_, i) => i + 4 + '.'));
  const txt = results.length
    ? '🏁 <b>Turnir yakunlandi!</b>\n\n' +
      results
        .map(
          (r, i) =>
            medal[i] +
            ' ' +
            esc(r.name || r.nm || 'Ishtirokchi') +
            ' — ' +
            r.ok +
            '/' +
            st.n +
            ' <i>(' +
            fmtT(r.ms) +
            ')</i>',
        )
        .join('\n') +
      (st.foot ?? '\n\nO‘zingiz mashq qiling: @' + botName(S.env || {}) + ' → 🎯 Savol')
    : st.none || '🏁 Turnir yakunlandi — bu safar hech kim javob bermadi. Ertaga 12:00 da yana! 🎯';
  return say(S.env || {}, st.chat, txt);
}
