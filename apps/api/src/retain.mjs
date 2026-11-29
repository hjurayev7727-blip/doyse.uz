// v16 (05.10.2026, poll #3): sotuv va ushlab qolish — har soatlik cron (retainHourly) chaqiradi.
//  • Dushanba 10:00 (Toshkent) — haftalik sovg'a: o'tgan 7 kunning eng faol 5 bepul talabasiga 3 kun Premium (grantDays src 'gift')
//  • Har kuni 16:00 — guruh chatlarida jamoa mini-jangi: bitta duel savoli (quiz-poll, 60 s); ertasi 16:00 da qaysi jamoa ko'proq to'g'ri javob berganini e'lon qilish
//  • Har oy 1-sanasi 10:00 — diplomlar: o'tgan oyning eng yaxshi jamoasi va talabasi (site/diploma.html?d=<id>, ma'lumot — PUBLIC 'dip.get')
//  • Taklif musobaqasi: oy davomida eng ko'p do'st taklif qilgan (do'st ro'yxatdan o'tib 10 ta javob bergan — ref.done) — 30 kun Premium (1-sana 10:00);
//    shanba 17:00 — guruh chatlarida haftalik holat
// Guruh chatlari xabar limitidan (cap) tashqari; 16.11: shaxsiy sovg'a/g'olib xabarlari — umumiy kunlik me'yorda (xabarcap), mukofot baribir beriladi.
import { now, dayTK, rnd, str, miniUrl } from './util.mjs';
import { tgApi, enqueue } from './outbox.mjs';
import { GAMES } from './games_data.mjs';
import { GROUPS, isGroup } from './game.mjs';
import { groupCfg } from './group.mjs';
import { simKey } from './names.mjs';
import { premiumOf, grantDays, whoAuth, pkName, pkGr } from './premium.mjs';
import { grOfPk, grMems, grSql, memLoad, nameOfS } from './mem.mjs';
import { sendQuiz, topicsOf, weekStart, botName, refCode, capTake } from './engage.mjs';

const HOUR = 3600e3,
  DAY = 864e5;
const GIFT_N = 5,
  GIFT_DAYS = 3,
  GIFT_MIN = 10,
  BATTLE_OPEN = 60,
  REF_DAYS = 30;
const tkDate = (t = now()) => new Date(t + 5 * HOUR);
const appUrl = (env, q = '') => (env.APP_URL || 'https://doyse.uz') + q;
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const first = n => {
  const p = String(n || '')
    .trim()
    .split(/\s+/);
  return p[1] || p[0] || '';
};
const tc = s =>
  String(s || '')
    .split(' ')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
const MON = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: [
    'январь',
    'февраль',
    'март',
    'апрель',
    'май',
    'июнь',
    'июль',
    'август',
    'сентябрь',
    'октябрь',
    'ноябрь',
    'декабрь',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};
export const monName = (mon, L = 'uz') => {
  const [y, m] = String(mon).split('-').map(Number);
  return (MON[L] || MON.uz)[m - 1] + ' ' + y;
};

// ---------- matnlar ----------
const TX = {
  uz: {
    gift: '🎁 {n}, tabriklaymiz! Siz o‘tgan haftaning eng faol {N} talabasidan birisiz ({k}-o‘rin, {a} ta javob).\nSovg‘a — <b>{d} kun Premium</b>: barcha bosqichlar, xatolar jildi, tahlil, imtihon rejimi va cheksiz quiz ochiq. Shu hafta ham faol bo‘ling — keyingi dushanba yana 5 kishi!',
    btnApp: '⭐ Premium’ni ochish',
    dipStud:
      '🏆 {n}, tabriklaymiz! Siz <b>{g}</b> guruhining {m} oyidagi <b>eng yaxshi talabasi</b>siz ({s} ball). Diplomingiz tayyor 👇',
    dipTeam:
      '🏆 Tabriklaymiz! «{t}» jamoasi — <b>{g}</b> guruhining {m} oyidagi <b>eng yaxshi jamoasi</b> ({s} ball). Jamoa diplomi 👇',
    btnDip: '📜 Diplomni ochish',
    refWin:
      '🤝 {n}, tabriklaymiz! Siz {m} oyidagi taklif musobaqasi g‘olibisiz — {k} ta faol do‘st. Sovg‘a: <b>{d} kun Premium</b>!',
  },
  ru: {
    gift: '🎁 {n}, поздравляем! Вы среди {N} самых активных студентов прошлой недели ({k}-е место, {a} ответов).\nПодарок — <b>{d} дня Premium</b>: все этапы, папка ошибок, анализ, режим экзамена и безлимитный квиз. Будьте активны и на этой неделе — в следующий понедельник снова 5 человек!',
    btnApp: '⭐ Открыть Premium',
    dipStud:
      '🏆 {n}, поздравляем! Вы — <b>лучший студент</b> группы <b>{g}</b> за {m} ({s} баллов). Ваш диплом готов 👇',
    dipTeam:
      '🏆 Поздравляем! Команда «{t}» — <b>лучшая команда</b> группы <b>{g}</b> за {m} ({s} баллов). Диплом команды 👇',
    btnDip: '📜 Открыть диплом',
    refWin:
      '🤝 {n}, поздравляем! Вы победили в конкурсе приглашений за {m} — {k} активных друзей. Подарок: <b>{d} дней Premium</b>!',
  },
  en: {
    gift: '🎁 {n}, congratulations! You are one of last week’s {N} most active students (#{k}, {a} answers).\nYour gift: <b>{d} days of Premium</b> — all stages, mistakes folder, analysis, exam mode and unlimited quizzes. Stay active this week — next Monday 5 more students win!',
    btnApp: '⭐ Open Premium',
    dipStud:
      '🏆 {n}, congratulations! You are the <b>best student</b> of group <b>{g}</b> for {m} ({s} points). Your diploma is ready 👇',
    dipTeam:
      '🏆 Congratulations! Team «{t}» is the <b>best team</b> of group <b>{g}</b> for {m} ({s} points). Team diploma 👇',
    btnDip: '📜 Open diploma',
    refWin:
      '🤝 {n}, congratulations! You won the {m} invite contest — {k} active friends. Your prize: <b>{d} days of Premium</b>!',
  },
};
export const rtx = (L, k, v = {}) =>
  ((TX[L] || TX.uz)[k] ?? TX.uz[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? '' : esc(v[x])));
const msg = (chat, text, kb) => ({
  m: 'sendMessage',
  p: { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(kb ? { reply_markup: kb } : {}) },
});
async function markOnce(S, k) {
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, String(now())).run();
  return r.meta.changes > 0;
}
async function chats(S) {
  const { results } = await S.db.prepare('SELECT gr, chat FROM tg_chat ORDER BY gr').all();
  const seen = new Set();
  return results.filter(c => !seen.has(c.chat) && seen.add(c.chat));
}
const sayChat = (env, chat, text, kb) =>
  tgApi(env, 'sendMessage', {
    chat_id: chat,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(kb ? { reply_markup: kb } : {}),
  });
const teamOf = (cfg, pk) => (cfg.roster ? cfg.roster[simKey(pkName(pk))] || '' : '');
// v31: pk → Telegram (a'zolik orqali — talabaning boshqa fandagi profili ham); ism/guruh — a'zolikdan
const userOf = (S, pk) =>
  S.db
    .prepare("SELECT tg, lang, name, pk, sgr FROM tgu WHERE pk = ? AND r = 's' AND st = 'ok' AND blocked = 0")
    .bind(pk)
    .first(); // v31: a'zolik orqali
function monthRange(t = now()) {
  // o'tgan oy (Toshkent): from/to — 'YYYY-MM-DD', a/b — ms
  const d = tkDate(t),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  const from = new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10),
    to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return {
    from,
    to,
    mon: from.slice(0, 7),
    a: Date.parse(from + 'T00:00:00+05:00'),
    b: Date.parse(to + 'T23:59:59.999+05:00'),
  };
}
function curMonth(t = now()) {
  const d = tkDate(t),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  const from = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10),
    next = new Date(Date.UTC(y, m + 1, 1)).toISOString().slice(0, 10);
  return {
    from,
    mon: from.slice(0, 7),
    a: Date.parse(from + 'T00:00:00+05:00'),
    b: Date.parse(next + 'T00:00:00+05:00') - 1,
  };
}

// ================= 4) haftalik bepul Premium =================
// O'tgan 7 kun (bugungi kun kirmaydi) act bo'yicha eng faol (javoblar soni, keyin to'g'rilar) — Premium'i yo'q, hech qachon to'lamagan,
// bepul guruhda bo'lmagan, botda ro'yxatdan o'tgan talabalar. Kamida GIFT_MIN javob.
export async function weeklyGift(S, t = now(), dry = false) {
  const env = S.env || {},
    wk = weekStart(t);
  const { results } = await S.db
    .prepare(`SELECT a.pk, SUM(a.n) n, SUM(a.ok) ok FROM act a
    WHERE a.day >= ? AND a.day < ? GROUP BY a.pk HAVING SUM(a.n) >= ? ORDER BY n DESC, ok DESC LIMIT 200`)
    .bind(dayTK(t - 7 * DAY), dayTK(t), GIFT_MIN)
    .all();
  const win = [];
  for (const r of results) {
    if (win.length >= GIFT_N) break;
    const u = await userOf(S, r.pk);
    if (!u || win.some(w => w.tg === u.tg)) continue; // v32: bir talaba — bitta sovg'a (bir nechta fan profili)
    const gr = await grOfPk(S, r.pk);
    if (!isGroup(gr)) continue;
    const p = await premiumOf(S, gr, r.pk);
    if (p.on) continue; // bepul guruh (free) ham shu yerda: on = 1
    if (
      await S.db
        .prepare(
          "SELECT 1 FROM pay WHERE pk = ? AND status = 'paid' AND amount > 0 AND method NOT IN ('admin', 'gift')",
        )
        .bind(r.pk)
        .first()
    )
      continue;
    win.push({ pk: r.pk, tg: u.tg, lang: u.lang, name: u.name || tc(pkName(r.pk)), gr: u.sgr || gr, n: r.n, ok: r.ok });
  }
  if (dry) return { wk, list: win.map(({ tg, ...x }) => x) };
  const out = [];
  for (const [i, w] of win.entries()) {
    const until = await grantDays(S, w.pk, GIFT_DAYS, 'gift');
    if (await capTake(S, w.tg, 'imp'))
      out.push(
        msg(w.tg, rtx(w.lang, 'gift', { n: first(w.name), N: GIFT_N, k: i + 1, a: w.n, d: GIFT_DAYS }), {
          inline_keyboard: [[{ text: rtx(w.lang, 'btnApp'), web_app: { url: miniUrl(env, '?prem=1') } }]],
        }),
      );
    w.until = until;
  }
  enqueue(S, out);
  // guruh chatlari: shu guruhdan g'oliblar bo'lsa — ommaviy tabrik (FOMO)
  let posted = 0;
  for (const c of await chats(S)) {
    const mine = win.filter(w => w.gr === c.gr);
    if (!mine.length) continue;
    const txt =
      '🎁 <b>Haftaning eng faollari</b> — ' +
      GIFT_DAYS +
      ' kun Premium sovg‘a:\n' +
      mine.map(w => '• ' + esc(w.name) + ' — ' + w.n + ' ta javob').join('\n') +
      '\n\nHar dushanba 10:00 da eng faol 5 talaba (Premium’siz) sovg‘a oladi. Bot’da har kuni savol yeching! 💪';
    enqueue(S, [msg(c.chat, txt)]);
    posted++;
  }
  await S.set('rt_gift_last', { wk, ts: t, list: win.map(({ tg, ...x }) => x) });
  return { wk, n: win.length, posted, list: win.map(w => w.name) };
}

// ================= 5) jamoa mini-jangi (guruh chatlari) =================
// Mavzu — guruhda ochilgan missiyalar (oxirgisi 60%); GAMES[mid].duel savollari; takrorlanmasin (rt_btu_<gr>, oxirgi 80 ta).
export function battleQ(topics, used = new Set(), seed = Math.random()) {
  const ok = m => (GAMES[m]?.duel || []).length;
  const tp = topics.filter(ok),
    all = tp.length ? tp : Object.keys(GAMES).filter(ok);
  const cur = all[all.length - 1],
    mid = seed < 0.6 || all.length === 1 ? cur : all[Math.floor(seed * 7919) % all.length];
  const pool = (GAMES[mid].duel || [])
    .map((d, i) => ({ d, i, id: 'bt:' + mid + ':' + i }))
    .filter(x => Array.isArray(x.d.o) && x.d.o.length === 4 && x.d.o[x.d.c] != null);
  const fresh = pool.filter(x => !used.has(x.id)),
    base = fresh.length ? fresh : pool;
  const x = base[Math.floor(seed * 104729) % base.length];
  if (!x) return null;
  const c = x.d.c,
    o = [x.d.o[c], ...x.d.o.filter((_, j) => j !== c)]; // sendQuiz: birinchi variant — to'g'ri
  return { id: x.id, t: mid, q: x.d.q, o, e: x.d.e || '', s: x.d.s || '' };
}
// Javoblar → jamoalar (ro'yxat bo'yicha). Shu guruhdan bo'lmagan yoki jamoasiz — «boshqalar» (faqat soni)
export async function battleTally(S, b) {
  const cfg = await groupCfg(S, b.gr);
  // v31: jamoa — a'zolikdan (shu guruhdagi mem.team); a'zolikda yo'q eski profil — ro'yxat bo'yicha
  const { results } = await S.db
    .prepare(
      "SELECT a.tg, a.ok, a.nm, u.pk, COALESCE(m.name, u.name) name, m.team mt, m.pk mpk FROM qans a LEFT JOIN tg_user u ON u.tg = a.tg AND u.st = 'ok' LEFT JOIN mem m ON m.tg = a.tg AND m.gr = ?2 WHERE a.poll = ?1",
    )
    .bind(String(b.pid), String(b.gr))
    .all();
  const T = {},
    best = [];
  let other = 0;
  for (const r of results) {
    const tm = r.mpk
      ? r.mt || (cfg.roster ? cfg.roster[simKey(r.name || '')] || '' : '')
      : r.pk && pkGr(r.pk) === b.gr
        ? teamOf(cfg, r.pk)
        : '';
    if (!tm) {
      other++;
      continue;
    }
    const x = T[tm] || (T[tm] = { team: tm, ok: 0, n: 0 });
    x.n++;
    x.ok += r.ok ? 1 : 0;
    if (r.ok) best.push(r.name || r.nm || '');
  }
  const teams = Object.values(T).sort((a, b) => b.ok - a.ok || b.ok / b.n - a.ok / a.n || b.n - a.n);
  return { teams, n: results.length, other, okNames: best.filter(Boolean).slice(0, 10) };
}
function battleResText(b, r, next = true) {
  const medal = ['🥇', '🥈', '🥉'];
  if (!r.n)
    return (
      '⚔️ <b>Kechagi jamoa jangi</b>: hech kim javob bermadi.' +
      (next ? ' Bugun jamoangizni yutuqqa olib chiqing! 👇' : '')
    );
  if (!r.teams.length)
    return (
      '⚔️ <b>Kechagi jamoa jangi</b>: ' + r.n + ' kishi javob berdi, lekin jamoa ro‘yxati yo‘q (shtab → «RO‘YXAT»).'
    );
  const w = r.teams[0],
    tie = r.teams[1] && r.teams[1].ok === w.ok && r.teams[1].n === w.n;
  return (
    '⚔️ <b>Kechagi jamoa jangi natijasi</b>\n\n' +
    r.teams
      .slice(0, 6)
      .map(
        (x, i) => (medal[i] || i + 1 + '.') + ' ' + esc(x.team) + ' — ' + x.ok + ' ta to‘g‘ri (' + x.n + ' javobdan)',
      )
      .join('\n') +
    '\n\n' +
    (tie ? '🤝 Durang!' : '🏆 G‘olib: <b>' + esc(w.team) + '</b>') +
    (r.okNames.length ? '\n✅ To‘g‘ri topganlar: ' + r.okNames.map(esc).join(', ') : '') +
    (next ? '\n\nBugungi savol hozir 👇' : '')
  );
}
export async function dailyBattle(S, t = now(), opt = {}) {
  const env = S.env || {},
    prev = await S.get('rt_bt');
  const out = { ann: 0, posted: 0 };
  const annText = new Map();
  if (prev && !prev.ann) {
    const res = [];
    for (const b of prev.list || []) {
      const r = await battleTally(S, b);
      annText.set(b.chat, battleResText(b, r, !opt.annOnly));
      res.push({ gr: b.gr, teams: r.teams, n: r.n });
    }
    prev.ann = t;
    prev.res = res;
    await S.set('rt_bt', prev);
    await S.set('rt_bt_hist', [{ day: prev.day, res }, ...((await S.get('rt_bt_hist', [])) || [])].slice(0, 30));
  }
  if (opt.annOnly) {
    for (const [chat, txt] of annText) {
      await sayChat(env, chat, txt);
      out.ann++;
    }
    return out;
  }
  const list = [];
  for (const c of await chats(S)) {
    if (annText.has(c.chat)) {
      await sayChat(env, c.chat, annText.get(c.chat));
      out.ann++;
    }
    const used = new Set(await S.get('rt_btu_' + c.gr, []));
    const q = battleQ(await topicsOf(S, c.gr), used);
    if (!q) continue;
    const cfg = await groupCfg(S, c.gr),
      teams = (cfg.teams || []).filter(Boolean);
    await sayChat(
      env,
      c.chat,
      '⚔️ <b>Jamoa jangi</b> — 1 savol, ' +
        BATTLE_OPEN +
        ' soniya!\n' +
        (teams.length > 1 ? 'Jamoalar: ' + teams.map(esc).join(' · ') + '\n' : '') +
        'Qaysi jamoa ko‘proq to‘g‘ri javob beradi? Natija ertaga 16:00 da. Boshladik! 🚀',
    );
    const pid = await sendQuiz(S, c.chat, null, q, { grp: 1, pre: false, open: BATTLE_OPEN, L: 'uz' });
    if (!pid || pid === true) continue;
    list.push({ chat: c.chat, gr: c.gr, pid: String(pid), qid: q.id });
    used.add(q.id);
    await S.set('rt_btu_' + c.gr, [...used].slice(-80));
    out.posted++;
  }
  await S.set('rt_bt', { day: dayTK(t), ts: t, list, ann: 0 });
  out.list = list.map(x => ({ gr: x.gr, qid: x.qid }));
  return out;
}

// ================= 6) oylik diplomlar =================
async function bestOf(S, gr, R) {
  let teamLiga = {},
    rows = [],
    src = 'act';
  try {
    const { groupActivity } = await import('./activity.mjs');
    const A = await groupActivity(S, gr, { from: R.from, to: R.to });
    teamLiga = A.teamLiga || {};
    rows = (A.rows || [])
      .filter(r => !r.guest && r.lp > 0)
      .map(r => ({ name: r.name, team: r.team, lp: r.lp, pks: [...(r._p?.pks || [])], tgs: [...(r._p?.tgs || [])] }));
    src = 'activity';
  } catch (e) {
    console.error('dip activity', e?.stack || e);
    // zaxira: arxiv yozuvlari (jamoa avtomatik ballari + tuzatish) va mustaqil ish (act.ok)
    const { results } = await S.db
      .prepare('SELECT json FROM arch WHERE gr = ? AND ts BETWEEN ? AND ?')
      .bind(gr, R.a, R.b)
      .all();
    for (const x of results) {
      let rec;
      try {
        rec = JSON.parse(x.json);
      } catch {
        continue;
      }
      if (!rec.liga) continue;
      for (const tm of rec.teams || [])
        teamLiga[tm.name] = (teamLiga[tm.name] || 0) + (Number(tm.auto) || 0) + (Number(rec.adj?.[tm.name]) || 0);
    }
    const [gs, ...gb] = grSql('pk', gr);
    const { results: a } = await S.db
      .prepare(
        `SELECT pk, SUM(ok) ok FROM act WHERE ${gs} AND day BETWEEN ? AND ? GROUP BY pk ORDER BY ok DESC LIMIT 5`,
      )
      .bind(...gb, R.from, R.to)
      .all();
    await memLoad(
      S,
      a.map(r => r.pk),
    );
    rows = a.filter(r => r.ok > 0).map(r => ({ name: tc(nameOfS(S, r.pk)), team: '', lp: r.ok, pks: [r.pk], tgs: [] }));
    src = 'arch';
  }
  const tl = Object.entries(teamLiga)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  return {
    team: tl.length ? { name: tl[0][0], score: Math.round(tl[0][1] * 10) / 10 } : null,
    stud: rows.length ? rows.sort((a, b) => b.lp - a.lp)[0] : null,
    rows,
    src,
  };
}
export async function monthlyDiplomas(S, t = now(), opt = {}) {
  const env = S.env || {},
    R = monthRange(t),
    out = { mon: R.mon, groups: [] },
    items = [];
  const chatOf = new Map((await chats(S)).map(c => [c.gr, c.chat]));
  for (const gr of opt.gr ? [opt.gr] : GROUPS) {
    if (!opt.force && !(await markOnce(S, 'rt_dip_' + R.mon + '_' + gr))) continue;
    const B = await bestOf(S, gr, R),
      cfg = await groupCfg(S, gr),
      g = { gr, src: B.src, dips: [] };
    const link = id => 'https://t.me/' + botName(env) + '?startapp=dip_' + id; // v21: Mini App ichida
    if (B.team) {
      const mm = (await grMems(S, gr)).filter(m => m.team === B.team.name); // v31: jamoa a'zolari — a'zolikdan (bo'lmasa ro'yxatdan)
      const members = mm.length
        ? mm.map(m => m.name)
        : (cfg.rosterList || []).filter(x => x.team === B.team.name).map(x => x.name);
      const d = {
        id: rnd(10),
        kind: 'team',
        gr,
        mon: R.mon,
        name: B.team.name,
        score: B.team.score,
        members: members.length ? members : B.rows.filter(r => r.team === B.team.name).map(r => r.name),
        ts: t,
      };
      await S.set('dip_' + d.id, d);
      g.dips.push(d);
      // jamoa a'zolariga
      const pks = new Set(mm.map(m => m.pk));
      if (!mm.length) for (const m of d.members) pks.add('a:' + gr + ':' + String(m).toLowerCase());
      for (const r of B.rows)
        if (r.team === d.name)
          r.pks.forEach(p => {
            pks.add(p);
          });
      const sent = new Set();
      for (const pk of pks) {
        const u = await userOf(S, pk);
        if (!u || sent.has(u.tg)) continue;
        sent.add(u.tg);
        items.push(
          msg(u.tg, rtx(u.lang, 'dipTeam', { t: d.name, g: gr, m: monName(R.mon, u.lang), s: d.score }), {
            inline_keyboard: [[{ text: rtx(u.lang, 'btnDip'), url: link(d.id) }]],
          }),
        );
      }
    }
    if (B.stud) {
      const d = {
        id: rnd(10),
        kind: 'stud',
        gr,
        mon: R.mon,
        name: B.stud.name,
        team: B.stud.team || '',
        score: Math.round(B.stud.lp * 10) / 10,
        ts: t,
      };
      await S.set('dip_' + d.id, d);
      g.dips.push(d);
      const sent = new Set();
      for (const pk of B.stud.pks) {
        const u = await userOf(S, pk);
        if (!u || sent.has(u.tg)) continue;
        sent.add(u.tg);
        items.push(
          msg(u.tg, rtx(u.lang, 'dipStud', { n: first(d.name), g: gr, m: monName(R.mon, u.lang), s: d.score }), {
            inline_keyboard: [[{ text: rtx(u.lang, 'btnDip'), url: link(d.id) }]],
          }),
        );
      }
      for (const tg of B.stud.tgs)
        if (!sent.has(tg)) {
          const u = await S.db.prepare('SELECT tg, lang FROM tg_user WHERE tg = ? AND blocked = 0').bind(tg).first();
          if (u) {
            sent.add(tg);
            items.push(
              msg(u.tg, rtx(u.lang, 'dipStud', { n: first(d.name), g: gr, m: monName(R.mon, u.lang), s: d.score }), {
                inline_keyboard: [[{ text: rtx(u.lang, 'btnDip'), url: link(d.id) }]],
              }),
            );
          }
        }
    }
    if (g.dips.length) {
      const idx = await S.get('dip_idx', []);
      await S.set(
        'dip_idx',
        [...g.dips.map(d => ({ id: d.id, kind: d.kind, gr, mon: d.mon, name: d.name, score: d.score })), ...idx].slice(
          0,
          300,
        ),
      );
      const chat = chatOf.get(gr);
      if (chat) {
        const tD = g.dips.find(d => d.kind === 'team'),
          sD = g.dips.find(d => d.kind === 'stud');
        const txt =
          '🏆 <b>' +
          esc(monName(R.mon)) +
          ' yakunlari — ' +
          esc(gr) +
          '</b>\n\n' +
          (tD ? '👥 Eng yaxshi jamoa: <b>' + esc(tD.name) + '</b> (' + tD.score + ' ball)\n' : '') +
          (sD ? '👤 Eng yaxshi talaba: <b>' + esc(sD.name) + '</b> (' + sD.score + ' ball)\n' : '') +
          '\nTabriklaymiz! Diplomlar 👇 Yangi oyda g‘olib — siz bo‘lishingiz mumkin! 💪';
        const kb = {
          inline_keyboard: g.dips.map(d => [
            { text: d.kind === 'team' ? '📜 Jamoa diplomi' : '📜 Talaba diplomi', url: link(d.id) },
          ]),
        };
        items.push(msg(chat, txt, kb));
      }
    }
    out.groups.push({
      gr,
      src: g.src,
      dips: g.dips.map(d => ({ id: d.id, kind: d.kind, name: d.name, score: d.score })),
    });
  }
  enqueue(S, items);
  return out;
}

// ================= 7) taklif musobaqasi =================
export async function refBoard(S, a, b, limit = 10) {
  const { results } = await S.db
    .prepare(`SELECT r.by_tg tg, COUNT(*) k, MIN(r.ts) f FROM ref r JOIN tgu f ON f.pk = r.pk AND f.st = 'ok'
    WHERE r.done = 1 AND r.ts BETWEEN ? AND ? GROUP BY r.by_tg ORDER BY k DESC, f ASC LIMIT ?`)
    .bind(a, b, limit)
    .all();
  const out = [];
  for (const r of results) {
    const u = await S.db.prepare('SELECT tg, pk, name, gr, lang, blocked FROM tg_user WHERE tg = ?').bind(r.tg).first();
    out.push({
      tg: r.tg,
      k: r.k,
      name: u?.name || 'Talaba',
      gr: u?.gr || '',
      pk: u?.pk || '',
      lang: u?.lang || 'uz',
      blocked: u?.blocked || 0,
    });
  }
  return out;
}
export async function refWinner(S, t = now(), opt = {}) {
  const env = S.env || {},
    R = monthRange(t);
  if (!opt.force && !(await markOnce(S, 'rt_refw_' + R.mon))) return { skip: 'done' };
  const top = await refBoard(S, R.a, R.b, 3),
    w = top.find(x => x.pk);
  if (!w) {
    await S.set('rt_refw_' + R.mon + '_res', { mon: R.mon, none: 1 });
    return { mon: R.mon, none: 1 };
  }
  const until = await grantDays(S, w.pk, REF_DAYS, 'refwin');
  const items = [];
  if (!w.blocked && (await capTake(S, w.tg, 'imp')))
    items.push(msg(w.tg, rtx(w.lang, 'refWin', { n: first(w.name), m: monName(R.mon, w.lang), k: w.k, d: REF_DAYS })));
  const txt =
    '🤝 <b>Taklif musobaqasi — ' +
    esc(monName(R.mon)) +
    ' g‘olibi</b>: ' +
    esc(w.name) +
    (w.gr ? ' (' + esc(w.gr) + ')' : '') +
    ' — ' +
    w.k +
    ' ta faol do‘st. Sovg‘a: ' +
    REF_DAYS +
    ' kun Premium! 🎉\n\nYangi oy boshlandi — do‘stlaringizni taklif qiling, keyingi g‘olib siz bo‘lishingiz mumkin.';
  for (const c of await chats(S)) items.push(msg(c.chat, txt, refKb(env)));
  enqueue(S, items);
  const res = {
    mon: R.mon,
    winner: { name: w.name, gr: w.gr, k: w.k },
    until,
    top: top.map(x => ({ name: x.name, gr: x.gr, k: x.k })),
  };
  await S.set('rt_refw_' + R.mon + '_res', res);
  return res;
}
const refKb = env => ({
  inline_keyboard: [[{ text: '🤝 Taklif havolam', url: 'https://t.me/' + botName(env) + '?startapp=hub_badges' }]],
});
export async function refProgress(S, t = now()) {
  const env = S.env || {},
    C = curMonth(t),
    top = await refBoard(S, C.a, C.b, 5);
  const medal = ['🥇', '🥈', '🥉', '4.', '5.'];
  const txt =
    '🤝 <b>Taklif musobaqasi — ' +
    esc(monName(C.mon)) +
    '</b>\n' +
    (top.length
      ? '\n' +
        top
          .map(
            (x, i) => medal[i] + ' ' + esc(x.name) + (x.gr ? ' (' + esc(x.gr) + ')' : '') + ' — ' + x.k + ' ta do‘st',
          )
          .join('\n') +
        '\n'
      : '\nHali hech kim yo‘q — birinchi bo‘ling!\n') +
    '\nQoidasi: shaxsiy havolangizni do‘stingizga yuboring (Mini App → profil → «Ulashish»). Do‘st ro‘yxatdan o‘tib 10 ta savolga javob bersa — hisoblanadi (ikkalangizga +3 kun Premium). Oy g‘olibiga — <b>' +
    REF_DAYS +
    ' kun Premium</b>! 🎁';
  let n = 0;
  for (const c of await chats(S)) {
    enqueue(S, [msg(c.chat, txt, refKb(env))]);
    n++;
  }
  return { n, top: top.map(x => ({ name: x.name, k: x.k })) };
}

// ================= cron =================
// force: { job: 'gift'|'battle'|'battleRes'|'dip'|'refWin'|'refProg', gr? } — faqat shu ish, vaqtdan qat'i nazar (shtab/sinov)
export async function retainHourly(S, force = null) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return { skip: 'bot' };
  const t = now(),
    d = tkDate(t),
    h = d.getUTCHours(),
    dow = d.getUTCDay(),
    dom = d.getUTCDate(),
    day = dayTK(t),
    out = {};
  const run = async (k, f) => {
    try {
      out[k] = await f();
    } catch (e) {
      console.error('retain ' + k, e?.stack || e);
      out[k] = { err: String(e?.message || e) };
    }
  };
  if (force?.job) {
    const j = force.job;
    if (j === 'gift') await run('gift', () => weeklyGift(S, t, !!force.dry));
    else if (j === 'battle') await run('battle', () => dailyBattle(S, t));
    else if (j === 'battleRes') await run('battle', () => dailyBattle(S, t, { annOnly: 1 }));
    else if (j === 'dip')
      await run('dip', () => monthlyDiplomas(S, t, { force: 1, gr: isGroup(force.gr) ? force.gr : null }));
    else if (j === 'refWin') await run('refWin', () => refWinner(S, t, { force: 1 }));
    else if (j === 'refProg') await run('refProg', () => refProgress(S, t));
    else return { err: 'job' };
    return out;
  }
  if (h < 8 || h >= 22) return { skip: 'quiet' };
  if (h === 10 && dow === 1 && (await markOnce(S, 'rt_gift_' + weekStart(t))))
    await run('gift', () => weeklyGift(S, t));
  if (h === 16 && (await markOnce(S, 'rt_btd_' + day))) await run('battle', () => dailyBattle(S, t));
  if (h === 10 && dom === 1) {
    await run('dip', () => monthlyDiplomas(S, t));
    await run('refWin', () => refWinner(S, t));
  }
  if (h === 17 && dow === 6 && (await markOnce(S, 'rt_refp_' + day))) await run('refProg', () => refProgress(S, t));
  return out;
}

// ================= API =================
const DIP_RE = /^[A-Za-z0-9]{6,16}$/;
export const PUBLIC_RETAIN = {
  // Diplom sahifasi (site/diploma.html?d=<id>) uchun
  async 'dip.get'(S, b) {
    const id = String(b.d || '');
    if (!DIP_RE.test(id)) return { err: 'id' };
    const d = await S.get('dip_' + id);
    if (!d) return { err: 'none' };
    return {
      ok: 1,
      dip: {
        id: d.id,
        kind: d.kind,
        gr: d.gr,
        mon: d.mon,
        monName: { uz: monName(d.mon, 'uz'), ru: monName(d.mon, 'ru'), en: monName(d.mon, 'en') },
        name: d.name,
        team: d.team || '',
        score: d.score,
        members: d.members || [],
        ts: d.ts,
        fan: d.fan || '',
        rank: d.rank || '',
      },
    }; // fan, rank — «Doyse sertifikati» (v33.mjs shop.cert)
  },
  // Mini App: joriy oy taklif musobaqasi — top-10, o'z natijasi, havola (stok yoki PIN)
  async 'ref.contest'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const C = curMonth(),
      top = await refBoard(S, C.a, C.b, 50);
    const tg =
      w.tg || (await S.db.prepare("SELECT tg FROM tgu WHERE pk = ? AND st = 'ok'").bind(w.pk).first())?.tg || 0;
    const i = top.findIndex(x => x.tg === tg);
    const mine = tg
      ? await S.db
          .prepare('SELECT COUNT(*) n, COALESCE(SUM(done), 0) d FROM ref WHERE by_tg = ? AND ts BETWEEN ? AND ?')
          .bind(tg, C.a, C.b)
          .first()
      : null;
    return {
      ok: 1,
      mon: C.mon,
      ends: C.b,
      prize: REF_DAYS,
      top: top.slice(0, 10).map(x => ({ name: x.name, gr: x.gr, k: x.k })),
      me: { k: i >= 0 ? top[i].k : 0, rank: i >= 0 ? i + 1 : 0, invited: mine?.n || 0, done: mine?.d || 0 },
      link: tg ? 'https://t.me/' + botName(S.env || {}) + '?startapp=ref_' + refCode(tg) : '',
    };
  },
};
export const ADMIN_RETAIN = {
  // Qo'lda ishga tushirish: job = gift | battle | battleRes | dip | refWin | refProg; gift uchun dry: 1 — faqat ro'yxat
  async 'retain.run'(S, b) {
    return { ok: 1, ...(await retainHourly(S, { job: str(b.job, 20), dry: !!b.dry, gr: str(b.gr, 12) })) };
  },
  async 'retain.status'(S) {
    return {
      ok: 1,
      gift: await S.get('rt_gift_last'),
      battle: await S.get('rt_bt'),
      battleHist: await S.get('rt_bt_hist', []),
      dips: (await S.get('dip_idx', [])).slice(0, 30),
      ref: {
        cur: (await refBoard(S, curMonth().a, curMonth().b, 10)).map(x => ({ name: x.name, gr: x.gr, k: x.k })),
        last: await S.get('rt_refw_' + monthRange().mon + '_res'),
      },
    };
  },
};
