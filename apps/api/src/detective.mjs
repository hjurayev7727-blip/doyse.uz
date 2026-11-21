// v11: «🕵️ Gumonlanuvchini top» — botdagi mini-detektiv. Haftasiga 1 ta ish bepul, arxiv — Premium.
// Oqim: /detektiv → ish tavsifi va gumonlanuvchilar → «🔍 Dalil» (4 ta, birma-bir) → «Aybdor: …» → natija + huquqiy quiz.
import { now } from './util.mjs';
import { tgApi } from './outbox.mjs';
import { CASES } from './quiz_data.mjs';
import { premiumOf } from './premium.mjs';
import { addAct, award, sendQuiz, DAY, HOUR } from './engage.mjs';

const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const say = (env, chat, text, kb) =>
  tgApi(env, 'sendMessage', {
    chat_id: chat,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(kb ? { reply_markup: kb } : {}),
  });
// v20 (06.10): «Kunning ishi» — bepul ish har kuni 00:00 (Toshkent) da almashadi (Mini App bosh sahifasi va bot bir xil)
export const weekCase = (t = now()) => (CASES.length ? CASES[Math.floor((t + 5 * HOUR) / DAY) % CASES.length] : null);
export const dayCase = weekCase;
const caseById = id => CASES.find(c => c.id === id);
const DX = {
  uz: {
    sus: 'Gumonlanuvchilar:',
    clue: '🔍 {k}-dalil',
    clueH: '🔍 <b>{k}-dalil:</b> ',
    ask: '\n\nAybdorni aniqladingizmi? Tanlang yoki keyingi dalilni oching.',
    ok: '✅ <b>To‘g‘ri! Ish ochildi.</b>',
    bad: '❌ <b>Noto‘g‘ri.</b> Aybdor — {g}.',
    law: '\n\n⚖️ Endi huquqiy savol:',
    arch: '🗂 Arxiv ({n} ta ish)',
    archT: '🗂 <b>Detektiv arxivi</b>',
    lock: '🔒 Arxivdagi ishlar — Premium. Kunning ishi bepul: /detektiv',
    none: 'Hozircha ishlar yo‘q.',
    done: '🗂 Bu ish bo‘yicha javobingiz allaqachon qabul qilingan. Ishlar: /detektiv',
  },
  ru: {
    sus: 'Подозреваемые:',
    clue: '🔍 Улика {k}',
    clueH: '🔍 <b>Улика {k}:</b> ',
    ask: '\n\nОпределили виновного? Выберите или откройте следующую улику.',
    ok: '✅ <b>Верно! Дело раскрыто.</b>',
    bad: '❌ <b>Неверно.</b> Виновный — {g}.',
    law: '\n\n⚖️ Теперь правовой вопрос:',
    arch: '🗂 Архив ({n} дел)',
    archT: '🗂 <b>Архив детективов</b>',
    lock: '🔒 Архивные дела — Premium. Дело дня бесплатно: /detektiv',
    none: 'Пока дел нет.',
    done: '🗂 Ваш ответ по этому делу уже принят. Дела: /detektiv',
  },
  en: {
    sus: 'Suspects:',
    clue: '🔍 Clue {k}',
    clueH: '🔍 <b>Clue {k}:</b> ',
    ask: '\n\nFound the culprit? Choose, or open the next clue.',
    ok: '✅ <b>Correct! Case solved.</b>',
    bad: '❌ <b>Wrong.</b> The culprit is {g}.',
    law: '\n\n⚖️ Now a legal question:',
    arch: '🗂 Archive ({n} cases)',
    archT: '🗂 <b>Detective archive</b>',
    lock: '🔒 Archived cases are Premium. The case of the day is free: /detektiv',
    none: 'No cases yet.',
    done: '🗂 Your answer for this case is already recorded. Cases: /detektiv',
  },
};
const dx = (L, k, v = {}) => ((DX[L] || DX.uz)[k] || DX.uz[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

const lockMsg = (S, u) =>
  say(S.env || {}, u.tg, dx(u.lang, 'lock'), { inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'pc' }]] });
async function canPlay(S, u, c) {
  if (!c) return false;
  if (weekCase()?.id === c.id) return true;
  return !!(await premiumOf(S, u.gr, u.pk)).on;
}
export async function detStart(S, u, id) {
  const env = S.env || {},
    chat = u.tg;
  if (!CASES.length) return say(env, chat, dx(u.lang, 'none'));
  const c = id ? caseById(id) : weekCase();
  if (!(await canPlay(S, u, c))) return lockMsg(S, u);
  const sus = c.suspects.map((s, i) => '<b>' + (i + 1) + '. ' + esc(s.n) + '</b>\n«' + esc(s.alibi) + '»').join('\n\n');
  const solved = await S.get('dts_' + u.pk, []);
  const txt =
    '🕵️ <b>' +
    esc(c.title) +
    '</b>' +
    (solved.includes(c.id) ? ' ✅' : '') +
    '\n\n' +
    esc(c.intro) +
    '\n\n<b>' +
    dx(u.lang, 'sus') +
    '</b>\n\n' +
    sus;
  const kb = [[{ text: dx(u.lang, 'clue', { k: 1 }), callback_data: 'dc_' + c.id + '_0' }]];
  if ((await premiumOf(S, u.gr, u.pk)).on)
    kb.push([{ text: dx(u.lang, 'arch', { n: CASES.length }), callback_data: 'dl' }]);
  return say(env, chat, txt, { inline_keyboard: kb });
}
export async function detList(S, u) {
  if (!(await premiumOf(S, u.gr, u.pk)).on) return detStart(S, u);
  const solved = await S.get('dts_' + u.pk, []);
  return say(S.env || {}, u.tg, dx(u.lang, 'archT'), {
    inline_keyboard: CASES.map(c => [
      { text: (solved.includes(c.id) ? '✅ ' : '🕵️ ') + c.title, callback_data: 'ds_' + c.id },
    ]),
  });
}
export async function detClue(S, u, id, k) {
  const c = caseById(id);
  if (!(await canPlay(S, u, c))) return lockMsg(S, u); // hafta almashgan — eski tugma jim qolmasin
  k = Math.max(0, Math.min(c.clues.length - 1, Number.isFinite(k) ? k : 0));
  const kb = [];
  if (k + 1 < c.clues.length)
    kb.push([{ text: dx(u.lang, 'clue', { k: k + 2 }), callback_data: 'dc_' + id + '_' + (k + 1) }]);
  if (k >= 1)
    kb.push(
      c.suspects.map((s, i) => ({
        text: '👉 ' + s.n.split(' (')[0].split(' ')[0],
        callback_data: 'da_' + id + '_' + i,
      })),
    );
  return say(
    S.env || {},
    u.tg,
    dx(u.lang, 'clueH', { k: k + 1 }) + esc(c.clues[k]) + (k >= 1 ? dx(u.lang, 'ask') : ''),
    { inline_keyboard: kb },
  );
}
export async function detAccuse(S, u, id, i) {
  const env = S.env || {},
    c = caseById(id);
  if (!(await canPlay(S, u, c))) return lockMsg(S, u);
  if (!(i >= 0 && i < c.suspects.length)) return;
  // v13: bitta ish — bitta ayblov (atomik belgi). Eski «👉» tugmalari qayta bosilsa — faollik va huquqiy quiz berilmaydi
  const mark = await S.db
    .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
    .bind('dta_' + u.pk + '_' + c.id, String(i))
    .run();
  if (!mark.meta.changes) return say(env, u.tg, dx(u.lang, 'done'));
  const ok = i === c.answer,
    g = c.suspects[c.answer];
  const solved = await S.get('dts_' + u.pk, []);
  const txt = (ok ? dx(u.lang, 'ok') : dx(u.lang, 'bad', { g: esc(g.n) })) + '\n\n' + esc(c.why);
  if (!solved.includes(c.id)) {
    if (ok) {
      solved.push(c.id);
      await S.set('dts_' + u.pk, solved.slice(-50));
      await award(S, u.pk, ['detective'], u);
    }
    await addAct(S, u.pk, 1, ok ? 1 : 0);
  }
  await say(env, u.tg, txt + (c.law?.q ? dx(u.lang, 'law') : ''));
  if (c.law?.q)
    await sendQuiz(
      S,
      u.tg,
      u.tg,
      { id: 'det_' + c.id, q: c.law.q, o: c.law.o, e: c.law.e || '' },
      { L: u.lang, pre: false },
    );
}

// v20 (06.10): Mini App ichidagi «Kunning ishi» (botga chiqmasdan). Bitta ish — bitta ayblov (bot bilan umumiy belgi dta_).
// w — tasdiqlangan talaba ({ pk, gr }); id bo'lmasa — kunning ishi. Javob (aybdor) faqat ayblovdan keyin qaytariladi.
export async function detApp(S, w, b) {
  const c = b.id ? caseById(String(b.id)) : weekCase();
  if (!c) return { err: 'none' };
  const u = { pk: w.pk, gr: w.gr };
  if (!(await canPlay(S, u, c))) return { err: 'premium' };
  const mk = 'dta_' + w.pk + '_' + c.id,
    was = await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(mk).first();
  const base = {
    ok: 1,
    id: c.id,
    title: c.title,
    intro: c.intro,
    suspects: c.suspects.map(x => ({ n: x.n, alibi: x.alibi })),
    nc: c.clues.length,
    day: c.id === weekCase()?.id ? 1 : 0,
  };
  if (b.op === 'clue') {
    const k = Math.max(0, Math.min(c.clues.length - 1, Number(b.k) || 0));
    return { ok: 1, k, clue: c.clues[k] };
  }
  const res = i => ({
    acc: i,
    right: i === c.answer ? 1 : 0,
    answer: c.answer,
    why: c.why,
    law: c.law?.q ? { q: c.law.q, o: c.law.o, c: Number(c.law.c) || 0, e: c.law.e || '' } : null,
    clues: c.clues,
  });
  if (b.op === 'acc') {
    const i = Number(b.i);
    if (!(i >= 0 && i < c.suspects.length)) return { err: 'i' };
    const mark = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(mk, String(i)).run();
    if (!mark.meta.changes)
      return {
        ...base,
        done: 1,
        ...res(Number(was?.v ?? (await S.db.prepare('SELECT v FROM kv WHERE k = ?').bind(mk).first())?.v)),
      };
    const ok = i === c.answer,
      solved = await S.get('dts_' + w.pk, []);
    if (!solved.includes(c.id)) {
      if (ok) {
        solved.push(c.id);
        await S.set('dts_' + w.pk, solved.slice(-50));
        await award(S, w.pk, ['detective'], null);
      }
      await addAct(S, w.pk, 1, ok ? 1 : 0);
    }
    return { ...base, done: 1, ...res(i) };
  }
  return was ? { ...base, done: 1, ...res(Number(was.v)) } : base;
}
