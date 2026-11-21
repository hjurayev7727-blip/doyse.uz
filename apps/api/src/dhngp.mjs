// DHN guruhi jadvali. 18.10.2026 (12-poll, 13.10 jadvali o'rniga): dushanba–juma — 08:00 mavzu e'loni + 1 savol, 21:00 10 savollik taymerli quiz-turnir
//   (JH guruhidagidek, series.mjs groupTournament; yakunda faqat TOP-5); yakshanba 20:00 — haftalik TOP-10 (ilovadagi Blits + guruh quizlari).
// Deploydan keyin darhol yoqiq (o'chirish — admin 'dhn.gp.set {on:0}' → kv dhn_gp_off). Postlar 23:00 tozalashga yozilmaydi (keep). Har slot kuniga bir marta (kv dhn_gp_<kun>_<slot>).
// Soatlik cron ('0 * * * *') ichidan chaqiriladi (index.mjs): alohida cron kerak emas — bepul rejada 5 ta limit to'lgan.
import { ARENA } from './arena.mjs';
import { tgApi } from './outbox.mjs';
import { DHN_CHAT_ID, isFullName, sendDhn } from './tgmsg.mjs';
import { openTopics } from './dhn.mjs';
import { weekStart } from './engage.mjs';
import { rng, shuf } from './gameq.mjs';

const D = ARENA.dhn,
  QN = 10;
const NAMES = { 1: 'Dushanba', 2: 'Seshanba', 3: 'Chorshanba', 4: 'Payshanba', 5: 'Juma' },
  SLOT_H = { 8: 'am', 21: 'quiz' },
  SUN_H = { 20: 'top' };
const bot = env => String(env?.BOT_USERNAME || 'doyse_uz_bot');
const link = env => 'https://t.me/' + bot(env) + '?startapp=hub_dhn'; // hamma havola Mini App'ga (QAT'IY qoida)
const deps = S => ({ db: S.db, now: Math.floor(Date.now() / 1000), tgApi: (m, p) => tgApi(S.env, m, p) });
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

// «X.T. Odilqoriyev, Davlat va huquq nazariyasi — Darslik, 2018. I bob. …» → «📚 Odilqoriyev, 2018, I bob» (poll izohi 200 belgiga sig'ishi uchun)
export const shortSrc = s => {
  const m = String(s || '')
    .split(' | ')[0]
    .match(/^([^,]+),.*?(\d{4})\.\s*([^.]+)\./);
  return m ? '📚 ' + m[1].trim().split(/\s+/).pop() + ', ' + m[2] + ', ' + m[3].trim() : '';
};
// sendQuiz shakli: o[0] — to'g'ri javob (aralashtirishni sendQuiz qiladi), manba izohda
export const toQuiz = q => {
  const c = q.c || 0,
    src = shortSrc(q.s),
    e = String(q.ep || q.e || '');
  return {
    id: q.id,
    t: q.t,
    q: q.q,
    o: [q.o[c], ...q.o.filter((_, i) => i !== c)],
    e: (src ? src + '. ' : '') + (e.length + src.length + 2 > 200 ? e.slice(0, 197 - src.length - 2) + '…' : e),
    s: '',
  };
};
const fits = q => q.k !== 'tn' && q.o.length === 4 && q.q.length <= 290 && q.o.every(x => x.length <= 100); // poll: savol ≤ 300 («10/10. » bilan), variant ≤ 100

// Kunning 10 savoli: o'tilgan mavzulardan, avval berilmaganlari (hammasi berilsa — qaytadan). 1-savol — ertalabki e'londagi savol.
async function dayQs(S, day) {
  let rec = await S.get('dhn_gq_' + day);
  if (!rec?.ids) {
    const open = await openTopics(S, D),
      used = new Set((await S.get('dhn_gq_used')) || []),
      pool = D.Q.filter(q => open.includes(q.t) && fits(q));
    let fresh = shuf(
      pool.filter(q => !used.has(q.id)),
      rng('dhgq' + day),
    );
    if (fresh.length < QN)
      fresh = fresh.concat(
        shuf(
          pool.filter(q => used.has(q.id)),
          rng('dhgr' + day),
        ),
      );
    const ids = fresh.slice(0, QN).map(q => q.id);
    if (!ids.length) return null;
    ids.forEach(id => {
      used.add(id);
    });
    await S.set('dhn_gq_used', [...used].slice(-500));
    rec = { ids };
    await S.set('dhn_gq_' + day, rec);
  }
  return rec.ids.map(id => D.BY.get(id)).filter(Boolean);
}

async function weekly(S) {
  const ws = weekStart(),
    t0 = Date.parse(ws + 'T00:00:00Z') - 5 * 3600e3,
    rows = new Map();
  for (const [pk, x] of Object.entries((await S.get(D.wk + ws)) || {}))
    rows.set('p' + pk, { nm: x.nm, b: x.s || 0, q: 0 });
  const { results } = await S.db
    .prepare(`SELECT a.tg, MAX(a.nm) nm, SUM(a.ok) ok, (SELECT name FROM tg_user WHERE tg = a.tg) name, (SELECT pk FROM mem WHERE tg = a.tg AND fan = 'dhn') pk
    FROM qans a JOIN qpoll p ON p.id = a.poll WHERE p.chat = ? AND p.grp = 1 AND p.ts >= ? GROUP BY a.tg`)
    .bind(DHN_CHAT_ID, t0)
    .all();
  for (const r of results) {
    const k = r.pk ? 'p' + r.pk : 't' + r.tg,
      cur = rows.get(k) || { nm: '', b: 0, q: 0 };
    rows.set(k, { ...cur, nm: r.name || cur.nm || r.nm || 'Talaba', q: r.ok || 0 });
  }
  return [...rows.values()]
    .map(x => ({ ...x, s: x.b + x.q }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s || b.q - a.q)
    .slice(0, 10);
}

async function post(S, slot, day, dow) {
  const dp = deps(S);
  if (slot === 'top') {
    const top = await weekly(S);
    if (!top.length) return { skip: 'empty' };
    const text = [
      'Haftalik reyting · Davlat va huquq nazariyasi',
      '',
      'Ball: ilovadagi Blitsning eng yaxshi natijasi va guruh quizlaridagi to‘g‘ri javoblar yig‘indisi.',
      '',
      ...top.map((x, i) => i + 1 + '. ' + x.nm + ' — ' + x.s + ' ball'),
      '',
      'Yangi hafta dushanba kuni boshlanadi. Natijangizni ilovada oshirishingiz mumkin.',
    ].join('\n');
    const r = await sendDhn(dp, {
      kind: 'text',
      keep: 1,
      text,
      kb: { inline_keyboard: [[{ text: '🏛 Ilovada mashq qilish', url: link(S.env) }]] },
    });
    if (!r?.ok) throw new Error(r?.description || 'send');
    return { ok: 1, slot, n: top.length };
  }
  const qs = await dayQs(S, day);
  if (!qs?.length) return { skip: 'empty' };
  const name = NAMES[dow] + ' · Davlat va huquq nazariyasi';
  if (slot === 'am') {
    const q = qs[0],
      o = shuf(q.o.slice(), rng('dhgo' + day)),
      topics = [...new Set(qs.map(x => D.T[x.t]).filter(Boolean))];
    const text = [
      name,
      '',
      'Bugungi mavzu' + (topics.length > 1 ? 'lar' : '') + ': ' + topics.join('; ') + '.',
      '',
      'Bugungi savol:',
      q.q,
      '',
      ...o.map((x, i) => 'ABCD'[i] + ') ' + x),
      '',
      'Bugun 21:00 da shu mavzular bo‘yicha ' +
        qs.length +
        ' savollik quiz-turnir bo‘ladi. Har savolga 30 soniya. Tayyorlanib keling.',
    ].join('\n');
    const r = await sendDhn(dp, {
      kind: 'text',
      keep: 1,
      text: text.slice(0, 4000),
      kb: { inline_keyboard: [[{ text: '📚 Ilovada tayyorlanish', url: link(S.env) }]] },
    });
    if (!r?.ok) throw new Error(r?.description || 'send');
    return { ok: 1, slot };
  }
  if (slot === 'quiz') {
    const tour = S._tour || (await import('./series.mjs')).groupTournament; // _tour — testlar uchun
    const head =
      '<b>' +
      esc(name) +
      ' · quiz-turnir</b>\n\n' +
      qs.length +
      ' ta savol, har biriga 30 soniya. Eng ko‘p to‘g‘ri va eng tez javob bergan beshta talaba oxirida e’lon qilinadi. Boshladik.';
    const foot = '\n\n<a href="' + link(S.env) + '">Ilovada mashq qilishni davom ettiring</a>';
    const none = 'Bugungi quiz-turnir yakunlandi. Bu safar hech kim javob bermadi. Ertaga 21:00 da yana uchrashamiz.';
    const started = await tour(S, DHN_CHAT_ID, 'DHN', { qs: qs.map(toQuiz), head, foot, none });
    return started ? { ok: 1, slot, n: qs.length } : { skip: 'busy' };
  }
  return { skip: 'slot' };
}

// Soatlik: yoqilgan bo'lsa va hozir slot soati (Toshkent) bo'lsa — bir marta yuboradi. force — qo'lda (soat tekshirilmaydi, slot majburiy)
export async function dhnGroupPosts(S, { force = '' } = {}) {
  if ((await S.get('dhn_gp_off')) && !force) return { skip: 'off' };
  const L = new Date(Date.now() + 5 * 3600e3),
    dow = L.getUTCDay(),
    day = L.toISOString().slice(0, 10),
    h = L.getUTCHours();
  const slot = force || (dow === 0 ? SUN_H[h] : NAMES[dow] ? SLOT_H[h] : '');
  if (!slot) return { skip: 'hour' };
  const key = 'dhn_gp_' + day + '_' + slot;
  if (
    !(
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind(key, String(Math.floor(Date.now() / 1000)))
        .run()
    ).meta.changes
  )
    return { skip: 'done' };
  try {
    return await post(S, slot, day, NAMES[dow] ? dow : 1);
  } catch (e) {
    await S.db.prepare('DELETE FROM kv WHERE k = ?').bind(key).run();
    throw e;
  }
}

// 18.10 (8-poll): bir martalik maxsus quiz — e'lon hozir (pin), eslatma va boshlash QuizTimer orqali aniq vaqtda; n savol berilgan mavzulardan teng taqsimlanib, natija TOP-top, quizdan keyin pindan olinadi
const tkAt = (day, hm) => Date.parse(day + 'T' + hm + ':00Z') - 5 * 3600e3; // Toshkent vaqti → ms
export function evQs(ts, n, seed) {
  const per = ts.map(t =>
      shuf(
        D.Q.filter(q => q.t === t && fits(q)),
        rng('dhev' + seed + t),
      ),
    ),
    out = [];
  for (let i = 0; out.length < n && per.some(a => a.length); i++) {
    const a = per[i % per.length];
    if (a.length) out.push(a.shift());
  }
  return shuf(out, rng('dhevo' + seed));
}
export async function dhnEvJob(S, p) {
  const ev = await S.get('dhn_ev_' + p.day);
  if (!ev || ev.off) return;
  if (p.kind === 'remind') {
    await sendDhn(deps(S), { kind: 'text', keep: 1, text: ev.remind_text });
    return;
  }
  if (p.kind === 'start') {
    const qs = ev.ids
      .map(id => D.BY.get(id))
      .filter(Boolean)
      .map(toQuiz);
    const head =
      '<b>Davlat va huquq nazariyasi · quiz</b>\n\n' +
      qs.length +
      ' ta savol, har biriga 30 soniya. Eng ko‘p to‘g‘ri va eng tez javob bergan ' +
      ev.top +
      ' nafar talaba oxirida e’lon qilinadi. Boshladik.';
    const foot = '\n\n<a href="' + link(S.env) + '">Ilovada mashq qilishni davom ettiring</a>';
    const none = 'Quiz yakunlandi. Bu safar hech kim javob bermadi.';
    const tour = S._tour || (await import('./series.mjs')).groupTournament;
    await tour(S, DHN_CHAT_ID, 'DHN', { qs, head, foot, none, top: ev.top, unpin: ev.mid || 0 });
  }
}

// 12.10 da ism sababli chiqarilganlar (kv dhn_kick_v35.list) — 18.10 poll: faqat Telegram ismi endi to'liq bo'lganlarga bot DM taklif (matn tasdiqlangach, aniq buyruq bilan)
export const BACK_TEXT = nm =>
  [
    `Assalomu alaykum, ${nm}.`,
    '',
    '12-oktabr kuni Telegram’dagi ismingiz to‘liq ko‘rsatilmagani sababli «Davlat va huquq nazariyasi» guruhidan chiqarilgan edingiz. Hozir ismingiz to‘g‘ri yozilgan, shu bois guruhga qaytishingiz mumkin.',
    '',
    'Guruhda dushanbadan jumagacha har kuni ertalab mavzu e’lon qilinadi, soat 21:00 da esa 10 savollik quiz-turnir o‘tadi. Yakshanba kuni haftalik reyting e’lon qilinadi.',
    '',
    'Guruhga quyidagi tugma orqali qaytishingiz mumkin.',
  ].join('\n');
async function backList(S) {
  const rep = await S.get('dhn_kick_v35'),
    list = rep?.list || [],
    out = [];
  for (const [id] of list) {
    const cm = await tgApi(S.env, 'getChatMember', { chat_id: DHN_CHAT_ID, user_id: id });
    if (!cm?.ok) continue;
    const st = cm.result.status,
      u = cm.result.user || {},
      nm = [u.first_name, u.last_name].filter(Boolean).join(' ');
    if ((st === 'left' || st === 'kicked') && isFullName(nm)) out.push({ id, nm });
  }
  return { kicked: list.length, list: out };
}

export const ADMIN_DHNGP = {
  // Faqat admin. go:1 siz — faqat ko'rish (savollar soni, vaqtlar). go:1 — e'lonni yuboradi (pin), eslatma va quizni taymerga qo'yadi. Kuniga bir marta
  async 'dhn.ev.set'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10),
      at = String(b.at || '20:00'),
      rm = String(b.remind || ''),
      n = Math.min(30, Math.max(5, Number(b.n) || 20)),
      top = Math.min(10, Math.max(3, Number(b.top) || 10));
    const ts = (b.ts || []).filter(t => D.T[t]);
    if (!ts.length) return { err: 'ts' };
    if (!b.text || (rm && !b.remind_text)) return { err: 'text' };
    const tAt = tkAt(day, at),
      tRm = rm ? tkAt(day, rm) : 0;
    if (!(tAt > Date.now() + 60e3) || (rm && !(tRm > Date.now() && tRm < tAt))) return { err: 'time' };
    const ids = evQs(ts, n, day).map(q => q.id);
    if (ids.length < n) return { err: 'few', n: ids.length };
    if (!b.go) return { ok: 1, dry: 1, day, n: ids.length, at, remind: rm || null, top };
    if (
      !(
        await S.db
          .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
          .bind('dhn_ev_' + day, '{}')
          .run()
      ).meta.changes
    )
      return { err: 'done' };
    const r = await sendDhn(deps(S), {
      kind: 'text',
      keep: 1,
      text: String(b.text).slice(0, 4000),
      kb: { inline_keyboard: [[{ text: '📚 Ilovada tayyorlanish', url: link(S.env) }]] },
    });
    if (!r?.ok) {
      await S.db
        .prepare('DELETE FROM kv WHERE k = ?')
        .bind('dhn_ev_' + day)
        .run();
      return { err: 'send', d: r?.description };
    }
    const mid = r.result?.message_id || 0,
      pin =
        b.pin && mid
          ? await tgApi(S.env, 'pinChatMessage', { chat_id: DHN_CHAT_ID, message_id: mid, disable_notification: false })
          : null;
    await S.set('dhn_ev_' + day, {
      ids,
      top,
      at,
      remind: rm,
      remind_text: b.remind_text || '',
      mid: pin?.ok ? mid : 0,
      ts: Date.now(),
    });
    await S.db
      .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
      .bind('dhn_gp_' + day + '_top', 'ev')
      .run(); // shu kuni haftalik TOP-10 quiz bilan ustma-ust tushmasin
    const { armTimer } = await import('./series.mjs');
    if (rm) await armTimer(S, 'dhnev_' + day + '_r', tRm, { job: 'dhnev', kind: 'remind', day });
    await armTimer(S, 'dhnev_' + day + '_s', tAt, { job: 'dhnev', kind: 'start', day });
    return {
      ok: 1,
      day,
      mid,
      pin: pin?.ok ? 1 : 0,
      pinErr: pin && !pin.ok ? pin.description : undefined,
      n: ids.length,
      at,
      remind: rm || null,
    };
  },
  async 'dhn.ev.off'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10),
      ev = await S.get('dhn_ev_' + day);
    if (!ev) return { err: 'none' };
    await S.set('dhn_ev_' + day, { ...ev, off: 1 });
    return { ok: 1 };
  },
  // Faqat admin: kimga taklif ketishini va matnni ko'rish (hech narsa yuborilmaydi)
  async 'dhn.back.list'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const r = await backList(S);
    return { ok: 1, ...r, text: BACK_TEXT('{ism}'), sent: (await S.get('dhn_back_v1')) || null };
  },
  // Faqat admin, aniq buyruq bilan (go:1): taklifni yuboradi. Bir marta (kv dhn_back_v1); botni bloklagan/ochmaganlar — xato ro'yxatida
  async 'dhn.back.send'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    if (!b.go) return { err: 'go' };
    if (
      !(await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('dhn_back_v1', '{}').run()).meta
        .changes
    )
      return { err: 'done', sent: await S.get('dhn_back_v1') };
    const { list } = await backList(S),
      inv = await tgApi(S.env, 'createChatInviteLink', { chat_id: DHN_CHAT_ID, name: 'Qaytish 18.10' });
    if (!inv?.ok) {
      await S.db.prepare("DELETE FROM kv WHERE k = 'dhn_back_v1'").run();
      return { err: 'invite', d: inv?.description };
    }
    const ok = [],
      fail = [];
    for (const x of list) {
      const r = await tgApi(S.env, 'sendMessage', {
        chat_id: x.id,
        text: BACK_TEXT(x.nm),
        reply_markup: { inline_keyboard: [[{ text: 'Guruhga qaytish', url: inv.result.invite_link }]] },
      });
      (r?.ok ? ok : fail).push(x.id);
    }
    await S.set('dhn_back_v1', { t: Date.now(), ok, fail });
    return { ok: 1, sent: ok.length, fail: fail.length };
  },
  // Faqat admin: jadvalni yoqish/o'chirish. Standart — yoqiq (13.10 poll)
  async 'dhn.gp.set'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    if (b.on) await S.db.prepare("DELETE FROM kv WHERE k = 'dhn_gp_off'").run();
    else await S.set('dhn_gp_off', 1);
    return { ok: 1, on: b.on ? 1 : 0 };
  },
  // Faqat admin: sinov/qo'lda — tanlangan slotni HOZIR guruhga yuboradi ('am' | 'quiz' | 'top'); jadval o'chiq bo'lsa ham ishlaydi. Har slot kuniga bir marta
  async 'dhn.gp.run'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const slot = String(b.slot || '');
    if (!['am', 'quiz', 'top'].includes(slot)) return { err: 'slot' };
    return dhnGroupPosts(S, { force: slot });
  },
  async 'dhn.gp.status'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    return { ok: 1, on: (await S.get('dhn_gp_off')) ? 0 : 1 };
  },
};
