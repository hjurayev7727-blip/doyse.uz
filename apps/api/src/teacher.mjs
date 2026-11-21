// v16 (05.10.2026, Poll #3): o'qituvchi asboblari.
//   1) Kunlik hisobot (bot, har kuni 21:00 Toshkent; 00:00 kunlik cron — zaxira yo'li): har guruh — bugun faol talabalar,
//      seminar bo'ldimi, uy vazifasi (kv hwdone_*), to'lovlar, halollik (seminardan chiqishlar + imtihon/musobaqa/kunlik ish
//      anti-cheat yozuvlari), yangi ro'yxatdan o'tganlar, server xatolari. Kuniga bir marta (kv tday_<kun>).
//   2) Davomat jurnali (shtab, 'att.journal'): sana × talaba (ro'yxat tartibida), ✓/— va seminar balli (100 ballik, activity.mjs).
//   3) Talaba kartasi (shtab, 'stud.find' + 'stud.card'): profil, seminarlar, mashq, bot quiz, musobaqa, uy vazifasi, xatolar.
//   4) Botdan seminar boshqarish (o'qituvchi, tg_user r='t'): /seminar → guruh → mavzu → xona (ADMIN_ROOM['ses.open'], shtab bilan
//      bir xil server funksiyasi), keyin «▶ Keyingi», «⏸», «🔄», «🏁 Yakunlash» tugmalari (ADMIN_ROOM['ses.push'] / ['ses.end']).
//      Cheklov: shtab (proyektor) shu xonani bir vaqtda boshqarsa, shtab o'z holatini yuboradi — ikkalasidan bittasi boshqarsin.
//      Bot: SOYA/sotib olish/majburan ochish/chetlatish yo'q (shtabda); vaqt server tomonida (muddat o'tsa javob o'zi ochiladi).
import { now, dayTK, cleanName } from './util.mjs';
import { GROUPS, isGroup, isMission, STAGES, MNOM, QA as Q } from './game.mjs';
import { groupCfg, progKeyOf } from './group.mjs';
import { roomGroups, groupActivity, nameMatch, nameWords, inactiveOf } from './activity.mjs';
import { ADMIN_DHN } from './dhn.mjs'; // v30: haftalik hisobotda arena fanlari zaif mavzulari
import { isArenaGr } from './arena.mjs';
import { simKey, canonName, translit } from './names.mjs';
import { memLoad, grOfS, nameOfS, contentGr, pkByName } from './mem.mjs';
import { premiumOf } from './premium.mjs';
import { enqueue, tgApi } from './outbox.mjs';
import { ADMIN_ROOM, openRoomOf, revealed } from './room.mjs';
import { groupTeachers } from './tg.mjs';
import { adminRows, siteAdmin } from './auth.mjs';
import { kvRange } from './sayt3.mjs';

const DAY = 864e5,
  TK = 5 * 3600e3;
const r1 = x => Math.round(x * 10) / 10;
const iso = s => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? String(s) : '');
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const dayStart = d => Date.parse(d + 'T00:00:00+05:00');
const hourTK = (t = now()) => new Date(t + TK).getUTCHours();
const fmtSum = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const dmy = d => d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4);
const J = s => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};
// v31: guruh/ism — a'zolikdan (oldin memLoad bilan yuklanadi); eski pk lar uchun — pk ichidan
const grOfPk = (S, pk) => grOfS(S, pk);
const nameOfPk = (S, pk) => canonName(nameOfS(S, pk));
const PK_RE = /((?:a|u):[^_]+:.+)$/;
async function chunked(S, sql, list, size = 80) {
  const out = [];
  for (let i = 0; i < list.length; i += size) {
    const part = list.slice(i, i + size);
    const { results } = await S.db
      .prepare(sql.replace('(?)', '(' + part.map(() => '?').join(',') + ')'))
      .bind(...part)
      .all();
    out.push(...results);
  }
  return out;
}
const teacherRows = S => adminRows(S, 'tg, lang'); // 10.11: to'liq hisobot (to'lov summalari) faqat SAYT_ADMINS ga

// ---------- uy vazifasi (boshqa modul yozadi: kv hwdone_*) — shakli noma'lum bo'lsa ham chidamli o'qish ----------
async function hwRows(S) {
  let rows = [];
  try {
    rows = (await S.db.prepare("SELECT k, v FROM kv WHERE (k >= 'hwdone_' AND k < 'hwdone_\uffff') LIMIT 20000").all())
      .results;
  } catch {
    return [];
  }
  await memLoad(
    S,
    rows.map(r => (PK_RE.exec(r.k) || [])[1]),
  );
  return rows.map(r => {
    const v = J(r.v),
      o = v && typeof v === 'object' ? v : {};
    const ts = Number(typeof v === 'number' ? v : (o.ts ?? o.t ?? o.at ?? o.done ?? o.d)) || 0;
    const pk = String(o.pk || (PK_RE.exec(r.k) || [])[1] || '');
    const gr = String(o.gr || grOfPk(S, pk) || GROUPS.find(g => r.k.includes('_' + g + '_')) || '');
    const kd = (/(\d{4}-\d{2}-\d{2})/.exec(r.k) || [])[1] || '';
    return { k: r.k, ts, pk, gr, day: ts > 1e12 ? dayTK(ts) : kd, name: String(o.name || nameOfPk(S, pk) || ''), v: o };
  });
}

// ---------- 1) kunlik hisobot ----------
const SRC = { exam: 'imtihon', contest: 'musobaqa', kun: 'kunlik ish', sem: 'seminar' };
export async function dayFacts(S, day) {
  const t0 = dayStart(day),
    t1 = t0 + DAY;
  const rooms = await roomGroups(S);
  const G = Object.fromEntries(
    GROUPS.map(g => [
      g,
      { gr: g, roster: 0, active: 0, people: 0, ses: [], hw: 0, pay: 0, sum: 0, newReg: 0, cheat: new Map() },
    ]),
  );
  const cheat = (g, name, src, n) => {
    if (!G[g] || !name) return;
    const k = name + '|' + src,
      x = G[g].cheat.get(k);
    if (!x || x.n < n) G[g].cheat.set(k, { name, src, n });
  };
  for (const g of GROUPS) {
    const R = await groupActivity(S, g, { from: day, to: day, rooms }),
      x = G[g],
      ros = (R.cfg.rosterList || []).length;
    const base = ros ? R.rows.filter(r => r.inRoster) : R.rows.filter(r => !r.one);
    x.roster = ros;
    x.people = base.length;
    x.active = base.filter(r => r.last === day).length;
    for (const s of R.sessions) {
      const sc = base
        .map(r => (r.sem || []).find(z => z.d === s.d))
        .filter(z => z && z.score != null)
        .map(z => z.score);
      const mid = s.rooms.map(r => r.mid).find(Boolean) || '';
      x.ses.push({
        mid,
        mnom: MNOM[mid] || '',
        n: s.n,
        live: s.rooms.some(r => r.live) ? 1 : 0,
        avg: sc.length ? r1(sc.reduce((a, b) => a + b, 0) / sc.length) : null,
        absent: ros ? base.filter(r => !(r.sem || []).some(z => z.d === s.d)).map(r => r.name) : [],
      });
    }
  }
  // seminardan chiqishlar (jurnal)
  const { results: ex } = await S.db
    .prepare("SELECT room, name, COUNT(*) n FROM log WHERE kind = 'exit' AND ts >= ? AND ts < ? GROUP BY room, sid")
    .bind(t0, t1)
    .all();
  for (const e of ex) {
    const g = rooms.get(e.room)?.gr;
    if (g) cheat(g, canonName(e.name || '?'), 'sem', e.n);
  }
  // markaz anti-cheat: kunlik ish (kx_<kun>_<pk>), imtihon (ex_*), musobaqa (cres.ans.n)
  try {
    const { results: kx } = await S.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
      .bind('kx_' + day + '_', 'kx_' + day + '_\uffff')
      .all();
    const { results: cr } = await S.db
      .prepare('SELECT pk, name, gr, ans FROM cres WHERE ts >= ? AND ts < ?')
      .bind(t0, t1)
      .all();
    await memLoad(S, [...kx.map(r => r.k.slice(('kx_' + day + '_').length)), ...cr.map(r => r.pk)]);
    for (const r of kx) {
      const pk = r.k.slice(('kx_' + day + '_').length),
        n = Number(J(r.v)?.n) || 0;
      if (n > 0) cheat(grOfPk(S, pk), nameOfPk(S, pk), 'kun', n);
    }
    const { results: xm } = await S.db
      .prepare(
        "SELECT v FROM kv WHERE (k >= 'ex_' AND k < 'ex_\uffff') AND json_extract(v, '$.t0') >= ? AND json_extract(v, '$.t0') < ? AND json_extract(v, '$.xn') > 0",
      )
      .bind(t0, t1)
      .all();
    await memLoad(
      S,
      xm.map(r => J(r.v)?.pk),
    );
    for (const r of xm) {
      const v = J(r.v) || {};
      cheat(String(v.gr || grOfPk(S, v.pk)), String(v.name || nameOfPk(S, v.pk)), 'exam', Number(v.xn) || 0);
    }
    for (const r of cr) {
      const a = J(r.ans),
        n = a && !Array.isArray(a) ? Number(a.n) || 0 : 0;
      if (n > 0) cheat(String(r.gr || grOfPk(S, r.pk)), String(r.name || nameOfPk(S, r.pk)), 'contest', n);
    }
  } catch (e) {
    console.error('teacher cheat', e?.stack || e);
  }
  // to'lovlar, yangi ro'yxat
  const { results: pays } = await S.db
    .prepare("SELECT gr, pk, amount FROM pay WHERE status = 'paid' AND done >= ? AND done < ?")
    .bind(t0, t1)
    .all();
  await memLoad(
    S,
    pays.map(p => p.pk),
  );
  for (const p of pays) {
    const g = p.gr || grOfPk(S, p.pk);
    if (G[g]) {
      G[g].pay++;
      G[g].sum += Number(p.amount) || 0;
    }
  }
  const { results: nr } = await S.db
    .prepare("SELECT gr, COUNT(*) n FROM tgu WHERE r = 's' AND st = 'ok' AND ts >= ? AND ts < ? GROUP BY gr")
    .bind(t0, t1)
    .all();
  for (const r of nr) if (G[r.gr]) G[r.gr].newReg = r.n;
  // uy vazifasi
  const hw = await hwRows(S),
    hwOn = hw.length > 0;
  for (const h of hw) if (h.day === day && G[h.gr]) G[h.gr].hw++;
  // server xatolari
  const errs = ((await S.get('errs', [])) || []).filter(e => e.t >= t0 && e.t < t1);
  // v30: baza o'qish limiti (5 mln/kun) va tasdiq kutayotgan cheklar — admin hisobotida
  const rr = (await S.db.prepare("SELECT n FROM stat WHERE day = ? AND k = 'rr'").bind(day).first())?.n || 0;
  const pw = (await S.db.prepare("SELECT COUNT(*) n FROM pay WHERE status = 'pending'").first())?.n || 0;
  return {
    day,
    rr,
    pw,
    groups: GROUPS.map(g => ({ ...G[g], cheat: [...G[g].cheat.values()].sort((a, b) => b.n - a.n) })),
    hwOn,
    errs: { n: errs.length, w: [...new Set(errs.map(e => e.w))].slice(0, 4) },
  };
}

export function reportText(F) {
  const parts = ['🧑‍🏫 <b>Kunlik hisobot</b> · ' + dmy(F.day)];
  for (const x of F.groups) {
    const L = ['<b>' + esc(x.gr) + '</b> · faol: <b>' + x.active + '</b>' + (x.people ? '/' + x.people : '')];
    if (x.ses.length)
      for (const s of x.ses)
        L.push(
          '📚 Seminar: ' +
            esc(s.mnom || s.mid || '—') +
            ' — ' +
            s.n +
            ' qatnashdi' +
            (s.avg != null ? ', o‘rtacha ' + s.avg + ' ball' : '') +
            (s.live ? ' (davom etmoqda)' : '') +
            (s.absent.length
              ? '\n   Kelmadi (' +
                s.absent.length +
                '): ' +
                esc(s.absent.slice(0, 12).join(', ')) +
                (s.absent.length > 12 ? '…' : '')
              : ''),
        );
    else L.push('📚 Seminar: bo‘lmadi');
    if (F.hwOn) L.push('📝 Uy vazifasi: ' + x.hw + ' bajardi');
    if (x.pay) L.push('💳 To‘lov: ' + x.pay + ' ta · ' + fmtSum(x.sum) + ' so‘m');
    if (x.newReg) L.push('🆕 Yangi ro‘yxat: ' + x.newReg);
    if (x.cheat.length)
      L.push(
        '⚠ Halollik: ' +
          x.cheat
            .slice(0, 8)
            .map(c => esc(c.name) + ' (' + SRC[c.src] + ', ' + c.n + '×' + (c.n >= 3 ? ' ⛔' : '') + ')')
            .join(', ') +
          (x.cheat.length > 8 ? ' …' : ''),
      );
    parts.push(L.join('\n'));
  }
  if (F.rr != null)
    parts.push(
      '🛠 Baza: kunlik limitning ' +
        Math.round(F.rr / 5e4) +
        '%' +
        (F.pw ? ' · ⏳ tasdiq kutayotgan chek: ' + F.pw : ''),
    );
  parts.push(
    F.errs.n ? '🛠 Server xatolari: ' + F.errs.n + ' (' + esc(F.errs.w.join(', ')) + ')' : '🛠 Server: xatosiz ✅',
  );
  parts.push('<i>Batafsil: shtab → «📊 Faollik», «📅 Davomat».</i>');
  return parts;
}
// Telegram 4096 belgi: guruh bloklari bo'yicha bo'linadi
function pack(parts, max = 3900) {
  const out = [];
  let cur = '';
  for (const p of parts) {
    if (cur && (cur + '\n\n' + p).length > max) {
      out.push(cur);
      cur = '';
    }
    cur = cur ? cur + '\n\n' + p : p.slice(0, max);
  }
  if (cur) out.push(cur);
  return out;
}
export async function teacherReport(S, day = dayTK()) {
  return pack(reportText(await dayFacts(S, day)));
}

// Cron: soatlik (21:00–23:59 Toshkent) yoki kunlik 00:00 (00:00–02:59 — kechagi kun uchun). Kuniga bir marta.
export async function teacherDaily(S, { force = false, day = null } = {}) {
  if (!S.env?.BOT_TOKEN || !S.env?.OUTBOX) return { ok: 0, err: 'nobot' };
  const h = hourTK();
  if (!force && !day && h >= 3 && h < 21) return { ok: 1, skip: 'time' };
  const d = iso(day) || (h < 3 ? dayTK(now() - DAY) : dayTK()),
    key = 'tday_' + d;
  if (!force && (await S.db.prepare('SELECT 1 FROM kv WHERE k = ?').bind(key).first()))
    return { ok: 1, dup: 1, day: d };
  const list = await teacherRows(S);
  if (!list.length && !(await S.get('tch', [])).length) return { ok: 1, n: 0, day: d };
  const msgs = await teacherReport(S, d);
  if (
    !force &&
    !(await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(key, String(now())).run()).meta.changes
  )
    return { ok: 1, dup: 1, day: d };
  const items = list.flatMap(tc =>
    msgs.map(text => ({
      m: 'sendMessage',
      p: { chat_id: tc.tg, text, parse_mode: 'HTML', disable_web_page_preview: true },
    })),
  );
  // v20: seminarchi ustozlar — faqat o'z guruhlari bloki (server xatolari, to'lovlar qatori yo'q)
  const T = (await S.get('tch', [])).filter(x => x.on !== 0);
  if (T.length) {
    const F = await dayFacts(S, d);
    for (const tc of T) {
      const G = F.groups
        .filter(x => (tc.groups || []).map(String).includes(String(x.gr)))
        .map(x => ({ ...x, pay: 0, sum: 0 }));
      if (!G.length) continue;
      const tmsgs = pack(reportText({ ...F, groups: G, errs: { n: 0, w: [] } }).filter(p => !p.startsWith('🛠')));
      for (const u of await groupTeachers(S, G[0].gr))
        if (JSON.parse(u.opt || '{}').tid === tc.id)
          items.push(
            ...tmsgs.map(text => ({
              m: 'sendMessage',
              p: { chat_id: u.tg, text, parse_mode: 'HTML', disable_web_page_preview: true },
            })),
          );
    }
  }
  enqueue(S, items);
  return { ok: 1, day: d, sent: items.length };
}

// ---------- 2) davomat jurnali ----------
// 12.11 28-poll: jonli o'yinlar (lvj_<gr>_<ts>) jurnalda alohida ustun — 100 ballik baho (b); b siz eski yozuvlar kirmaydi
async function liveCols(S, g, from, to) {
  return (await kvRange(S, 'lvj_' + g + '_'))
    .map(x => {
      try {
        return JSON.parse(x.v);
      } catch {
        return null;
      }
    })
    .filter(x => x?.rows?.some(r => r.b != null))
    .map(x => ({ ...x, d: x.d || dayTK(x.ts) }))
    .filter(x => (!from || x.d >= from) && (!to || x.d <= to));
}
// 12.11 28-poll: ma'ruza (bir nechta guruh bitta xonada) — har guruh jurnalida davomat ustuni; ball ma'ruza hisobotida qoladi
async function lecCols(S, g, from, to) {
  const { results } = await S.db
    .prepare("SELECT json FROM arch WHERE gr LIKE ? AND json_extract(json, '$.lec') IS NOT NULL")
    .bind('%' + g + '%')
    .all();
  return results
    .map(r => {
      try {
        return JSON.parse(r.json);
      } catch {
        return null;
      }
    })
    .filter(x => x?.lec?.map(String).includes(g) && (!from || x.d >= from) && (!to || x.d <= to));
}
// 12.11 28-poll: vazifalar jurnalda alohida ustun (topshiriq, darslik quizi, seminar vazifasi) — 100 ballik; davomat foizi va o'rtachaga kirmaydi (dars emas)
async function taskCols(S, g, from, to) {
  const J = x => {
      try {
        return JSON.parse(x.v);
      } catch {
        return null;
      }
    },
    pct = (a, n) => (n > 0 ? Math.round((100 * a) / n) : 0),
    out = [];
  for (const t of (await kvRange(S, 'gt_' + g + '_')).map(J).filter(Boolean))
    out.push({
      ts: t.c,
      kind: 'topshiriq',
      title: t.title,
      rows: (await kvRange(S, 'gtr_' + t.id + '_'))
        .map(J)
        .filter(Boolean)
        .map(p => ({ n: p.name, s: pct(p.best, p.n) })),
    });
  for (const t of (await kvRange(S, 'qvz_' + g + '_')).map(J).filter(Boolean)) {
    const R = (await kvRange(S, 'qvr_' + t.id + '_')).map(x => ({ pk: x.k.slice(5 + t.id.length), ...J(x) }));
    await memLoad(
      S,
      R.map(x => x.pk),
    );
    out.push({
      ts: t.c,
      kind: 'quiz',
      title: 'Darslik quizi',
      rows: R.map(p => ({ n: nameOfS(S, p.pk) || String(p.pk).split(':').slice(2).join(':'), s: pct(p.best, p.n) })),
    });
  }
  const done = (await kvRange(S, 'hwdone_' + g + '_')).map(J).filter(Boolean);
  for (const h of (await kvRange(S, 'hwg_' + g + '_')).map(J).filter(Boolean))
    out.push({
      ts: h.ts,
      kind: 'vazifa',
      title: h.mnom || 'Seminar vazifasi',
      rows: (h.studs || [])
        .map(s => {
          const d = done.find(x => x.id === h.id && x.pk === s.pk);
          return d ? { n: s.n, s: pct(d.ok, d.n) } : null;
        })
        .filter(Boolean),
    });
  return out
    .filter(x => x.ts)
    .map(x => ({ ...x, d: dayTK(x.ts) }))
    .filter(x => (!from || x.d >= from) && (!to || x.d <= to));
}
// Ustoz studiyasi (dars.mjs) sinf xonasi uchun — shtab jurnali bilan bitta hisob
export const grJournal = (S, g, from, to) => journal(S, g, iso(from), iso(to));
async function journal(S, g, from, to) {
  const R = await groupActivity(S, g, { from, to }),
    ros = (R.cfg.rosterList || []).length;
  const ses = R.sessions.filter(s => s.counted);
  const base = ros
    ? R.rows.filter(r => r.inRoster).sort((a, b) => a._p.id - b._p.id)
    : R.rows.filter(r => !r.one).sort((a, b) => a.name.localeCompare(b.name, 'uz'));
  const lv = await liveCols(S, g, from, to);
  // ro'yxatsiz guruh: faqat jonli o'yinda qatnashgan talaba ham jadvalda (ro'yxatli guruhda — faqat ro'yxatdagilar)
  if (!ros)
    for (const q of lv.flatMap(x => x.rows))
      if (!base.some(r => nameMatch(r.name, q.n))) base.push({ name: q.n, sem: [] });
  // ustun: seminar kuni yoki jonli o'yin — sana bo'yicha, bir kunda seminar oldin
  const cols = [
    ...ses.map(s => {
      const mid = s.rooms.map(r => r.mid).find(Boolean) || '';
      return {
        d: s.d,
        t: 0,
        head: { d: s.d, mid, mnom: MNOM[mid] || '', n: s.n, live: s.rooms.some(r => r.live) ? 1 : 0 },
        cell: r => {
          const z = (r.sem || []).find(x => x.d === s.d);
          return z ? { p: 1, s: z.score } : { p: 0 };
        },
      };
    }),
    ...lv.map(x => ({
      d: x.d,
      t: x.ts,
      head: { d: x.d, mid: '', mnom: x.title, n: x.rows.length, live: 0, lv: x.mode || 'quiz' },
      cell: r => {
        const w = nameWords(r.name),
          z = x.rows.find(q => nameMatch(nameWords(q.n), w));
        return z ? { p: 1, s: z.b } : { p: 0 };
      },
    })),
  ]
    .concat(
      (await lecCols(S, g, from, to)).map(x => ({
        d: x.d,
        t: x.ts,
        head: {
          d: x.d,
          mid: x.mid || '',
          mnom: x.mnom || '',
          n: (x.studs || []).filter(q => q.tm === g).length,
          live: 0,
          lec: 1,
        },
        cell: r => ((x.studs || []).some(q => q.tm === g && nameMatch(q.n, r.name)) ? { p: 1 } : { p: 0 }),
      })),
    )
    .concat(
      (await taskCols(S, g, from, to)).map(x => ({
        d: x.d,
        t: x.ts,
        task: 1,
        head: { d: x.d, mid: '', mnom: x.title, n: x.rows.length, live: 0, task: x.kind },
        cell: r => {
          const z = x.rows.find(q => nameMatch(q.n, r.name));
          return z ? { p: 1, s: z.s } : { p: 0 };
        },
      })),
    )
    .sort((a, b) => a.d.localeCompare(b.d) || a.t - b.t);
  const dates = cols.map(c => c.head);
  const rows = base.map((r, i) => {
    const cells = cols.map(c => c.cell(r));
    const core = cells.filter((_, j) => !cols[j].task),
      att = core.filter(c => c.p).length,
      sc = core.filter(c => c.s != null).map(c => c.s); // davomat va o'rtacha — faqat darslar (vazifa ustunlarisiz)
    return {
      i: i + 1,
      name: r.name,
      team: r.team || '',
      tg: r.tg,
      cells,
      att,
      total: core.length,
      rate: core.length ? Math.round((att / core.length) * 100) : null,
      avg: sc.length ? r1(sc.reduce((a, b) => a + b, 0) / sc.length) : null,
      ex: r.ex || 0,
    };
  });
  const extra = ros
    ? R.rows
        .filter(r => !r.inRoster && (r.sem || []).some(z => ses.some(s => s.d === z.d)))
        .map(r => ({ name: r.name, dates: r.sem.map(z => z.d) }))
    : [];
  return { ok: 1, gr: g, from, to, roster: ros, dates, rows, extra, guests: R.guests };
}

// ---------- 3) talaba kartasi ----------
const low = s =>
  translit(String(s || ''))
    .toLowerCase()
    .replace(/[ʻʼ'‘’`]/g, '');
async function findStudents(S, q, gr) {
  const need = low(q).trim();
  if (need.length < 2) return [];
  const groups = gr && isGroup(gr) ? [gr] : GROUPS,
    seen = new Map();
  const add = (g, name, src, pk) => {
    const n = canonName(name || '');
    if (!n || !low(n).includes(need)) return;
    const k = g + '|' + simKey(n);
    const x = seen.get(k) || { gr: g, name: n, src: [], pk: '' };
    if (!x.src.includes(src)) x.src.push(src);
    if (pk && !x.pk) x.pk = pk;
    seen.set(k, x);
  };
  for (const g of groups) for (const r of (await groupCfg(S, g)).rosterList || []) add(g, r.name, 'ro‘yxat');
  const { results: tu } = await S.db.prepare('SELECT pk, fan, gr, name FROM mem').all(); // v31: a'zolik (guruhsizlar — fanning umumiy kodida)
  for (const u of tu) {
    const g = contentGr(u);
    if (groups.includes(g)) add(g, u.name, 'bot', u.pk);
  }
  for (const g of groups) {
    const { results: pr } = await S.db
      .prepare('SELECT k FROM prog WHERE k >= ? AND k < ? AND k NOT IN (SELECT pk FROM mem)')
      .bind('a:' + g + ':', 'a:' + g + ';')
      .all();
    for (const p of pr) add(g, nameOfPk(S, p.k), 'ilova', p.k);
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'uz')).slice(0, 40);
}

async function card(S, g, name, pk) {
  const R = await groupActivity(S, g);
  await memLoad(S, [pk]);
  const key = simKey(name || nameOfPk(S, pk));
  let row = R.rows.find(r => (pk && r._p.pks.has(pk)) || (key && r._p.keys.has(key)));
  if (!row && name) {
    const w = nameWords(name);
    const hit = w.length >= 2 ? R.rows.filter(r => nameMatch(w, r._p.words)) : [];
    if (hit.length === 1) row = hit[0];
  }
  if (!row) return { err: 'none' };
  // profil kalitlari: ko'rilganlar + ism (va variantlari) bo'yicha hisoblangan a:<gr>:<ism> (ilovada hali profil bo'lmasa ham to'lov/anti-cheat topilsin)
  const p = row._p,
    tgs = [...p.tgs];
  const byName = await pkByName(S, g, row.name, null); // v31: a'zolikdagi abadiy pk
  const pks = [
    ...new Set([
      ...p.pks,
      ...(byName ? [byName] : []),
      ...[row.name, ...(row.variants || [])].map(n => progKeyOf(g, n)).filter(Boolean),
    ]),
  ];
  // Telegram, Premium, to'lovlar
  const tg = tgs.length
    ? await chunked(S, 'SELECT tg, name, phone, lang, blocked, ts, seen, pk FROM tg_user WHERE tg IN (?)', tgs)
    : [];
  let prem = { on: 0 };
  for (const k of pks.length ? pks : ['']) {
    const x = await premiumOf(S, g, k || null);
    if (x.on && (!prem.on || (x.until || 0) > (prem.until || 0))) prem = x;
    else if (!prem.on && x.until > (prem.until || 0)) prem = x;
  }
  const pays = pks.length
    ? await chunked(
        S,
        'SELECT id, method, amount, days, status, ts, done FROM pay WHERE pk IN (?) ORDER BY ts DESC',
        pks,
      )
    : [];
  // seminarlar + chiqishlar (jurnal)
  const ses = R.sessions.filter(s => s.counted || (row.sem || []).some(z => z.d === s.d));
  const roomsAll = ses.flatMap(s => s.rooms.map(r => r.room));
  const exits = roomsAll.length
    ? await chunked(
        S,
        "SELECT room, name, COUNT(*) n FROM log WHERE kind = 'exit' AND room IN (?) GROUP BY room, name",
        roomsAll,
      )
    : [];
  const exOf = new Map();
  for (const e of exits) if (p.keys.has(simKey(e.name))) exOf.set(e.room, (exOf.get(e.room) || 0) + e.n);
  const seminars = ses.map(s => {
    const z = (row.sem || []).find(x => x.d === s.d),
      mid = s.rooms.map(r => r.mid).find(Boolean) || '';
    return {
      d: s.d,
      mid,
      mnom: MNOM[mid] || '',
      p: z ? 1 : 0,
      score: z ? z.score : null,
      team: z ? z.team : '',
      est: z?.est || 0,
      ex: s.rooms.reduce((a, r) => a + (exOf.get(r.room) || 0), 0),
      counted: s.counted,
    };
  });
  // mustaqil mashq: kunlar (oxirgi 60), XP, xatolar
  const act = pks.length
    ? await chunked(S, 'SELECT day, SUM(n) n, SUM(ok) ok FROM act WHERE pk IN (?) GROUP BY day ORDER BY day DESC', pks)
    : [];
  let xp = 0,
    mist = 0,
    due = 0;
  for (const r of pks.length ? await chunked(S, 'SELECT json FROM prog WHERE k IN (?)', pks) : []) {
    const b = J(r.json) || {};
    xp = Math.max(xp, Number(b.xp) || 0);
    for (const m of Object.values(b.mist6 || {})) {
      if ((m.wrong || 0) > 0) mist++;
      if ((m.step || 0) < 3) due++;
    }
  }
  const contests = pks.length
    ? await chunked(S, 'SELECT cid, score, ms, done, ts, ans FROM cres WHERE pk IN (?) ORDER BY ts DESC', pks)
    : [];
  const hw = (await hwRows(S)).filter(
    h => (h.pk && pks.includes(h.pk)) || (!h.pk && h.gr === g && h.name && p.keys.has(simKey(h.name))),
  );
  // markaz anti-cheat (imtihon, kunlik ish)
  const cheats = [];
  for (const k of pks) {
    const { results: kx } = await S.db
      .prepare("SELECT k, v FROM kv WHERE (k >= 'kx_' AND k < 'kx_\uffff') AND substr(k, 15) = ?")
      .bind(k)
      .all(); // kx_<YYYY-MM-DD>_<pk>
    for (const r of kx) {
      const n = Number(J(r.v)?.n) || 0;
      if (n) cheats.push({ src: 'kunlik ish', d: r.k.slice(3, 13), n });
    }
    const { results: xm } = await S.db
      .prepare(
        "SELECT v FROM kv WHERE (k >= 'ex_' AND k < 'ex_\uffff') AND json_extract(v, '$.pk') = ? AND json_extract(v, '$.xn') > 0",
      )
      .bind(k)
      .all();
    for (const r of xm) {
      const v = J(r.v) || {};
      cheats.push({ src: 'imtihon', d: v.t0 ? dayTK(v.t0) : '', n: Number(v.xn) || 0 });
    }
  }
  for (const c of contests) {
    const a = J(c.ans);
    if (a && !Array.isArray(a) && Number(a.n) > 0) cheats.push({ src: 'musobaqa', d: c.cid.slice(1), n: Number(a.n) });
  }
  const { _p, ...pub } = row;
  return {
    ok: 1,
    gr: g,
    name: row.name,
    pks,
    mpk: byName || '', // 14.10: a'zolik pk — «ko'zi bilan» / «nomidan» uchun
    profile: {
      team: row.team,
      inRoster: row.inRoster,
      variants: row.variants,
      status: row.status,
      why: row.why,
      last: row.last,
      idle: row.idle,
      alsoIn: row.alsoIn,
      tg: tg.map(u => ({
        tg: u.tg,
        name: u.name,
        ph: u.phone ? '…' + String(u.phone).slice(-4) : '',
        lang: u.lang,
        b: u.blocked,
        ts: u.ts,
        seen: u.seen,
      })),
      premium: prem,
      pays: pays.map(x => ({
        id: x.id,
        method: x.method,
        amount: x.amount,
        days: x.days,
        status: x.status,
        ts: x.ts,
        done: x.done,
      })),
    },
    sum: {
      att: row.att,
      total: row.total,
      rate: row.rate,
      semAvg: row.semAvg,
      semSum: row.semSum,
      mvp: row.mvp,
      lp: row.lp,
      ex: row.ex,
    },
    seminars,
    practice: {
      days: act.length,
      n: act.reduce((a, r) => a + (r.n || 0), 0),
      ok: act.reduce((a, r) => a + (r.ok || 0), 0),
      xp,
      recent: act.slice(0, 30),
    },
    quiz: { n: row.quizN, ok: row.quizOk },
    contests: contests.map(c => ({ cid: c.cid, d: c.cid.slice(1), score: c.score, done: c.done, ts: c.ts })),
    duels: row.duels,
    hw: {
      on: (await S.db.prepare("SELECT 1 FROM kv WHERE (k >= 'hwdone_' AND k < 'hwdone_\uffff') LIMIT 1").first())
        ? 1
        : 0,
      n: hw.length,
      list: hw.slice(0, 30).map(h => ({ k: h.k, d: h.day, ts: h.ts })),
    },
    mistakes: {
      practice: mist,
      due,
      quiz: Math.max(0, (row.quizN || 0) - (row.quizOk || 0)),
      act: Math.max(
        0,
        act.reduce((a, r) => a + (r.n || 0) - (r.ok || 0), 0),
      ),
    },
    cheats,
    row: pub,
  };
}

// ---------- shtab amallari ----------
export const ADMIN_TEACHER = {
  // Kunlik hisobot: ko'rish (standart) yoki send: 1 — o'qituvchilarga hozir yuborish (kuniga bir martalik qulfdan qat'i nazar)
  async 'teacher.daily'(S, b) {
    const day = iso(b.day) || dayTK();
    if (Number(b.send)) return teacherDaily(S, { force: true, day });
    const F = await dayFacts(S, day);
    return { ok: 1, day, msgs: pack(reportText(F)), facts: { ...F, groups: F.groups.map(x => ({ ...x })) } };
  },
  async 'att.journal'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    return journal(S, g, iso(b.from), iso(b.to));
  },
  async 'stud.find'(S, b) {
    const q = cleanName(b.q, 40);
    if (q.length < 2) return { err: 'q' };
    return { ok: 1, list: await findStudents(S, q, String(b.gr || '')) };
  },
  async 'stud.card'(S, b) {
    const pk = String(b.pk || '').slice(0, 120);
    await memLoad(S, [pk]);
    const g = String(b.gr || grOfPk(S, pk));
    if (!isGroup(g)) return { err: 'gr' };
    const name = cleanName(b.name, 60) || nameOfPk(S, pk);
    if (!name && !pk) return { err: 'name' };
    return card(S, g, name, pk);
  },
};

// ---------- 4) botdan seminar boshqarish ----------
const KIND = {
  a: '⚡ BLITS',
  b: '📋 BRIFING',
  c: '🔬 EKSPERTIZA',
  d: '🗃 KARTOTEKA',
  z: '⚖️ VERDIKT',
  T: '🧩 TASNIF',
  J: '🔗 JUFTLASH',
  D: '⚔️ DUEL',
  Q: '🎯 QUIZ',
  M: '🧩 MOSLASHTIRISH',
  N: '🕵️ NURPAY',
};
const kindOf = (r, s) => (r.plan && r.plan[s]) || s;
const PH = {
  lobby: '🚪 Lobbi — talabalar qo‘shilmoqda',
  se: '📊 Bosqich yakuni',
  vote: '🗳 «SOYA kim?» ovozi ochiq',
  ve: '🗳 Ovoz yopildi',
  end: '🏁 Seminar yakunlandi',
};
const say = (env, chat, text, kb) =>
  tgApi(env, 'sendMessage', {
    chat_id: chat,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(kb ? { reply_markup: kb } : {}),
  });
const edit = (env, chat, mid, text, kb) =>
  mid
    ? tgApi(env, 'editMessageText', {
        chat_id: chat,
        message_id: mid,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        ...(kb ? { reply_markup: kb } : {}),
      })
    : say(env, chat, text, kb);
const rows3 = a => {
  const o = [];
  for (let i = 0; i < a.length; i += 3) o.push(a.slice(i, i + 3));
  return o;
};
const stageList = r => STAGES.filter(s => (r.stages[s] || []).length);
const firstFrom = (r, i) => {
  for (let j = i; j < STAGES.length; j++) if ((r.stages[STAGES[j]] || []).length) return j;
  return -1;
};

// 06.10: seminarchi ustoz (r = 'w') — botda ham faqat o'z guruhlari; admin o'qituvchi (r = 't') — hammasi
export async function myGroups(S, u) {
  if (u?.r === 't') return GROUPS.slice();
  let tid = '';
  try {
    tid = JSON.parse(u?.opt || '{}').tid || '';
  } catch {}
  const T = (await S.get('tch', [])).find(x => x.id === tid && x.on !== 0);
  return T ? (T.groups || []).map(String).filter(g => isGroup(g)) : [];
}
async function groupsKb(S, u) {
  const live = [],
    G = await myGroups(S, u);
  for (const g of G) {
    const c = await openRoomOf(S, g);
    if (c) live.push([{ text: '🔴 ' + g + ' · ' + c + ' — boshqarish', callback_data: 'tc:r:' + c }]);
  }
  return { inline_keyboard: [...live, ...rows3(G.map(g => ({ text: g, callback_data: 'ts:g:' + g })))] };
}
async function missionsKb(S, g) {
  const open = new Set(((await groupCfg(S, g)).open || []).filter(isMission));
  const mids = Object.keys(MNOM).filter(isMission).sort();
  return {
    inline_keyboard: [
      ...mids.map(m => [
        { text: (open.has(m) ? '✓ ' : '') + String(MNOM[m]).slice(0, 48), callback_data: 'ts:m:' + g + ':' + m },
      ]),
      [{ text: '↩ Guruhlar', callback_data: 'ts:g' }],
    ],
  };
}
const ctlKb = (r, ask) =>
  ask
    ? {
        inline_keyboard: [
          [
            { text: '✅ Ha, yakunlash', callback_data: 'tc:E:' + r.room },
            { text: '↩ Yo‘q', callback_data: 'tc:r:' + r.room },
          ],
        ],
      }
    : r.ended
      ? { inline_keyboard: [[{ text: '🎓 Yangi seminar', callback_data: 'ts:g' }]] }
      : {
          inline_keyboard: [
            [
              { text: '▶ Keyingi', callback_data: 'tc:n:' + r.room },
              { text: r.pz ? '▶ Davom' : '⏸', callback_data: 'tc:p:' + r.room },
              { text: '🔄', callback_data: 'tc:r:' + r.room },
            ],
            [{ text: '🏁 Yakunlash', callback_data: 'tc:e:' + r.room }],
          ],
        };

function nextLabel(r) {
  if (r.ended) return '';
  const L = stageList(r);
  if (r.ph === 'lobby') {
    const s = STAGES[firstFrom(r, 0)];
    return s ? KIND[kindOf(r, s)] + ' — 1-savol' : 'ovoz';
  }
  if (r.ph === 'q') {
    const list = r.stages[STAGES[r.si]] || [];
    return !revealed(r) ? 'javobni ochish' : r.idx + 1 < list.length ? r.idx + 2 + '-savol' : 'bosqich yakuni';
  }
  if (r.ph === 'se') {
    const j = firstFrom(r, r.si + 1);
    return j >= 0
      ? KIND[kindOf(r, STAGES[j])] + ' (' + (L.indexOf(STAGES[j]) + 1) + '/' + L.length + ')'
      : '«SOYA kim?» ovozi';
  }
  if (r.ph === 'vote') return 'ovozni yopish';
  if (r.ph === 've') return 'seminarni yakunlash';
  return '';
}

export async function panelText(S, r, note = '') {
  const env = S.env || {},
    L = stageList(r),
    s = STAGES[r.si],
    list = r.stages[s] || [];
  const oid = r.ph === 'q' && r.idx >= 0 ? list[r.idx] || '' : r.ph === 'vote' || r.ph === 've' ? 'vote_' + r.mid : '';
  const c = await S.db
    .prepare(`SELECT (SELECT COUNT(DISTINCT lower(trim(name))) FROM log WHERE room = ?1 AND kind = 'join') j,
    (SELECT COUNT(DISTINCT sid) FROM log WHERE room = ?1 AND kind = 'ans' AND q = ?2) a,
    (SELECT COUNT(DISTINCT sid) FROM log WHERE room = ?1 AND kind = 'exit') x`)
    .bind(r.room, oid)
    .first();
  let st;
  if (r.ended) st = PH.end;
  else if (r.ph === 'q') {
    const left = Math.max(0, Math.ceil(((r.pz ? r.pzLeft : r.dl - now()) || 0) / 1000));
    const q = Q[oid];
    st =
      (r.pz ? '⏸ Pauza' : revealed(r) ? '✅ Javob ochildi' : '❓ Savol ochiq · ⏱ ' + left + ' s') +
      '\n' +
      KIND[kindOf(r, s)] +
      ' · bosqich ' +
      (L.indexOf(s) + 1) +
      '/' +
      L.length +
      ' · savol ' +
      (r.idx + 1) +
      '/' +
      list.length +
      (q
        ? '\n<i>' +
          esc(
            String(q.t || q.q || '')
              .replace(/<[^>]+>/g, '')
              .slice(0, 140),
          ) +
          '</i>'
        : '');
  } else if (r.ph === 'se') {
    const res = r.res?.[s] || {};
    const T = Object.entries(res.t || {})
      .sort((a, b) => (b[1].p || 0) - (a[1].p || 0))
      .map(([k, v]) => esc(k) + ' ' + (v.p || 0) + '%' + (v.o ? '🔓' : ''))
      .join(' · ');
    st =
      PH.se +
      ': ' +
      KIND[kindOf(r, s)] +
      (res.pct != null ? ' — guruh ' + res.pct + '%' : '') +
      (T ? '\n' + T : '') +
      (res.mvp ? '\n⭐ MVP: ' + esc(res.mvp.n) : '');
  } else st = PH[r.ph] || r.ph;
  const app = (env.APP_URL || 'https://doyse.uz') + '/talaba?room=' + r.room,
    bot = env.BOT_USERNAME ? 'https://t.me/' + env.BOT_USERNAME + '?startapp=r_' + r.room : '';
  const nx = nextLabel(r);
  return (
    '🎓 <b>Seminar · ' +
    esc(r.gr) +
    '</b>\n' +
    esc(MNOM[r.mid] || r.mid) +
    '\n\nXona kodi: <code>' +
    r.room +
    '</code>\n' +
    (r.ended ? '' : 'Kirish: ' + esc(app) + (bot ? '\n' + esc(bot) : '') + '\n') +
    '\n' +
    st +
    '\n\n👥 Qo‘shilgan: <b>' +
    (c?.j || 0) +
    '</b>' +
    (r.ph === 'q' || r.ph === 'vote' || r.ph === 've' ? ' · ✍ javob: <b>' + (c?.a || 0) + '</b>/' + (c?.j || 0) : '') +
    (c?.x ? ' · ⚠ chiqqanlar: ' + c.x : '') +
    (nx ? '\n▶ Keyingi: ' + esc(nx) : '') +
    (note ? '\n\n' + note : '') +
    '\n<i>' +
    new Date(now() + TK).toISOString().slice(11, 19) +
    '</i>'
  );
}

// «▶ Keyingi»: shtabdagi tugmalar ketma-ketligi bilan bir xil (lobbi → savollar → javob → bosqich yakuni → … → ovoz → yakun)
async function stepNext(S, r) {
  if (r.ended) return { err: 'ended' };
  const push = o => ADMIN_ROOM['ses.push'](S, { room: r.room, pz: 0, ...o });
  if (r.ph === 'lobby') {
    const si = firstFrom(r, 0);
    return si < 0 ? push({ ph: 'vote', idx: -1 }) : push({ ph: 'q', si, idx: 0 });
  }
  if (r.ph === 'q') {
    const list = r.stages[STAGES[r.si]] || [];
    if (!revealed(r)) return push({ ph: 'q', si: r.si, idx: r.idx, reveal: 1 });
    return r.idx + 1 < list.length
      ? push({ ph: 'q', si: r.si, idx: r.idx + 1 })
      : push({ ph: 'se', si: r.si, idx: -1 });
  }
  if (r.ph === 'se') {
    const j = firstFrom(r, r.si + 1);
    return j >= 0 ? push({ ph: 'q', si: j, idx: 0 }) : push({ ph: 'vote', si: r.si, idx: -1 });
  }
  if (r.ph === 'vote') return push({ ph: 've', si: r.si, idx: -1, reveal: 1 });
  if (r.ph === 've') return ADMIN_ROOM['ses.end'](S, { room: r.room });
  return { err: 'ph' };
}

const isT = u => u && (u.r === 't' || u.r === 'w') && u.st === 'ok' && !u.blocked;
export async function tSeminarCmd(S, u, chat) {
  if (!isT(u)) return;
  return say(
    S.env,
    chat,
    '🎓 <b>Seminar</b> — guruhni tanlang' + '\n<i>Ochiq seminar bo‘lsa, uni shu yerdan boshqarish mumkin.</i>',
    await groupsKb(S, u),
  );
}
export async function tReportCmd(S, u, chat) {
  if (!isT(u)) return;
  if (u.r === 'w') {
    // seminarchi ustoz — faqat o'z guruhlari (to'lov va server qatorlarisiz)
    const G = await myGroups(S, u),
      F = await dayFacts(S, dayTK());
    const groups = F.groups.filter(x => G.includes(String(x.gr))).map(x => ({ ...x, pay: 0, sum: 0 }));
    for (const text of pack(reportText({ ...F, groups, errs: { n: 0, w: [] } }).filter(p => !p.startsWith('🛠'))))
      await say(S.env, chat, text);
    return;
  }
  if (!siteAdmin(S, u.tg, u)) return say(S.env, chat, '⛔ To‘liq hisobot faqat admin uchun.'); // 10.11
  for (const text of await teacherReport(S, dayTK())) await say(S.env, chat, text);
}

// Callback: ts:g | ts:g:<gr> | ts:new:<gr> | ts:m:<gr>:<mid> | tc:<n|p|r|e|E>:<XONA>
export async function tSeminarCb(S, q, u) {
  if (!isT(u)) return;
  const env = S.env,
    chat = q.message?.chat?.id,
    mid = q.message?.message_id,
    d = String(q.data || ''),
    p = d.split(':');
  if (!chat) return;
  if (p[0] === 'ts') {
    if (p[1] === 'g' && !p[2]) return edit(env, chat, mid, '🎓 <b>Seminar</b> — guruhni tanlang', await groupsKb(S, u));
    const g = p[2];
    if (!isGroup(g) || !(await myGroups(S, u)).includes(g)) return;
    if (p[1] === 'g') {
      const code = await openRoomOf(S, g);
      if (code)
        return edit(env, chat, mid, '🔴 <b>' + esc(g) + '</b> guruhida ochiq seminar bor: <code>' + code + '</code>', {
          inline_keyboard: [
            [{ text: '🎛 Boshqarish', callback_data: 'tc:r:' + code }],
            [{ text: '🆕 Yangisini ochish (eskisi yakunlanadi)', callback_data: 'ts:new:' + g }],
            [{ text: '↩ Guruhlar', callback_data: 'ts:g' }],
          ],
        });
      return edit(env, chat, mid, '🎓 <b>' + esc(g) + '</b> — mavzuni tanlang', await missionsKb(S, g));
    }
    if (p[1] === 'new')
      return edit(
        env,
        chat,
        mid,
        '🎓 <b>' + esc(g) + '</b> — mavzuni tanlang\n<i>Ochiq seminar yangisi ochilganda yakunlanadi.</i>',
        await missionsKb(S, g),
      );
    if (p[1] === 'm' && isMission(p[3])) {
      const old = await openRoomOf(S, g);
      if (old) {
        try {
          await ADMIN_ROOM['ses.end'](S, { room: old });
        } catch (e) {
          console.error('ses.end old', e?.stack || e);
        }
      }
      const r = await ADMIN_ROOM['ses.open'](S, { gr: g, mid: p[3], plan: 'auto' });
      if (!r?.ok) return say(env, chat, '⚠ Seminarni ochib bo‘lmadi: ' + esc(r?.err || 'xato'));
      const room = await S.get('rm_' + r.room);
      return edit(
        env,
        chat,
        mid,
        await panelText(
          S,
          room,
          '✅ Xona ochildi. Talabalarga botdan xabar yuborildi. Hamma qo‘shilgach «▶ Keyingi» ni bosing.' +
            (old ? '\n(Eski xona ' + old + ' yakunlandi.)' : ''),
        ),
        ctlKb(room),
      );
    }
    return;
  }
  if (p[0] !== 'tc') return;
  const code = String(p[2] || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  const r = code ? await S.get('rm_' + code) : null;
  if (!r)
    return edit(env, chat, mid, '⚠ Xona topilmadi: ' + esc(code), {
      inline_keyboard: [[{ text: '🎓 Seminar', callback_data: 'ts:g' }]],
    });
  if (!(await myGroups(S, u)).includes(String(r.gr)))
    return edit(env, chat, mid, '⛔ Bu guruh sizga biriktirilmagan.', {
      inline_keyboard: [[{ text: '🎓 Seminar', callback_data: 'ts:g' }]],
    });
  let note = '';
  if (p[1] === 'n') {
    const x = await stepNext(S, r);
    if (x?.err) note = x.err === 'ended' ? 'Seminar allaqachon yakunlangan.' : '⚠ Bajarilmadi: ' + esc(x.err);
    else if (x?.rec)
      note =
        '🏁 Yakunlandi: ' +
        (x.rec.studs || []).length +
        ' talaba' +
        ((x.rec.teams || [])[0] ? ' · g‘olib: ' + esc(x.rec.teams[0].name) : '') +
        '. Hisobot va natijalar yuborildi.';
  } else if (p[1] === 'p') {
    if (r.ended) note = 'Seminar yakunlangan.';
    else if (r.ph !== 'q' || (revealed(r) && !r.pz)) note = 'Pauza faqat savol ochiq paytda.';
    else {
      const x = await ADMIN_ROOM['ses.push'](S, { room: r.room, ph: 'q', si: r.si, idx: r.idx, pz: r.pz ? 0 : 1 });
      if (x?.err) note = '⚠ ' + esc(x.err);
    }
  } else if (p[1] === 'e') {
    if (r.ended) note = 'Seminar allaqachon yakunlangan.';
    else
      return edit(
        env,
        chat,
        mid,
        await panelText(S, r, '❓ Seminar yakunlansinmi? Natijalar arxivga yoziladi va talabalarga yuboriladi.'),
        ctlKb(r, true),
      );
  } else if (p[1] === 'E') {
    if (!r.ended) {
      const x = await ADMIN_ROOM['ses.end'](S, { room: r.room });
      note = x?.rec
        ? '🏁 Yakunlandi: ' +
          (x.rec.studs || []).length +
          ' talaba' +
          ((x.rec.teams || [])[0] ? ' · g‘olib: ' + esc(x.rec.teams[0].name) : '') +
          '.'
        : '⚠ ' + esc(x?.err || 'xato');
    }
  }
  const cur = (await S.get('rm_' + code)) || r;
  return edit(env, chat, mid, await panelText(S, cur, note), ctlKb(cur));
}

// ---------- v30 (10.10, audit poll): seminar ustoziga haftalik hisobot — dushanba 09:00 (CRON_WEEKLY), har guruh bo'yicha ----------
// Faollik (7 kun), javoblar va aniqlik, eng faol 3 talaba, zaif mavzular (arena fanlari — dhn.report), 7 kun faol bo'lmaganlar. Haftada bir marta (kv uwk_<dushanba>).
export async function ustozWeekly(S, { force = false } = {}) {
  if (!S.env?.BOT_TOKEN || !S.env?.OUTBOX) return { ok: 0, err: 'nobot' };
  const tk = new Date(now() + 5 * 3600e3),
    mon = dayTK(now() - ((tk.getUTCDay() + 6) % 7) * DAY),
    from = dayTK(now() - 7 * DAY);
  if (
    !force &&
    !(
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('uwk_' + mon, String(now()))
        .run()
    ).meta.changes
  )
    return { ok: 1, dup: 1 };
  const T = (await S.get('tch', [])).filter(x => x.on !== 0);
  if (!T.length) return { ok: 1, n: 0 };
  const rooms = await roomGroups(S),
    txt = {},
    items = [];
  const block = async g => {
    if (txt[g] !== undefined) return txt[g];
    const R = await groupActivity(S, g, { from, rooms }),
      base = R.rows.filter(r => (r.inRoster || !R.cfg.rosterList?.length) && !r.one);
    if (!base.length) return (txt[g] = '');
    const act = base.filter(r => r.idle != null && r.idle < 7),
      n = base.reduce((a, r) => a + (r.n || 0), 0),
      ok = base.reduce((a, r) => a + (r.ok || 0), 0);
    const top = [...base]
      .sort((a, b) => (b.n || 0) - (a.n || 0))
      .filter(r => r.n)
      .slice(0, 3)
      .map(r => r.name);
    let weak = [];
    if (isArenaGr(g))
      try {
        const D = await ADMIN_DHN['dhn.report'](S, { gr: g });
        weak = (D.topics || [])
          .filter(x => x.q >= 10 && x.acc != null)
          .sort((a, b) => a.acc - b.acc)
          .slice(0, 2)
          .map(x => x.n + ' — ' + x.acc + '%');
      } catch (e) {
        console.error('uwk weak', e?.stack || e);
      }
    const ina = inactiveOf(R);
    const L = [
      '📊 <b>' + esc(g) + '-guruh · o‘tgan hafta</b>',
      '👥 Faol: ' + act.length + ' / ' + base.length + ' (' + Math.round((act.length * 100) / base.length) + '%)',
      '✍️ Javoblar: ' + n + (n ? ' · to‘g‘ri ' + Math.round((ok * 100) / n) + '%' : ''),
    ];
    if (top.length) L.push('🏆 Eng faol: ' + esc(top.join(', ')));
    if (weak.length) L.push('\n📉 <b>Zaif mavzular:</b>\n' + weak.map(w => '• ' + esc(w)).join('\n'));
    if (ina.length)
      L.push(
        '\n😴 <b>7 kun faol bo‘lmagan (' +
          ina.length +
          '):</b>\n' +
          esc(
            ina
              .slice(0, 25)
              .map(r => r.name)
              .join(', '),
          ) +
          (ina.length > 25 ? '…' : ''),
      );
    return (txt[g] = L.join('\n'));
  };
  for (const tc of T) {
    const parts = [];
    for (const g of (tc.groups || []).map(String).filter(isGroup)) {
      const b = await block(g);
      if (b) parts.push(b);
    }
    if (!parts.length) continue;
    const users = [];
    for (const g of tc.groups || [])
      for (const u of await groupTeachers(S, String(g)))
        if (JSON.parse(u.opt || '{}').tid === tc.id && !users.includes(u.tg)) users.push(u.tg);
    for (const text of pack(parts))
      for (const tg of users)
        items.push({
          m: 'sendMessage',
          p: {
            chat_id: tg,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
            reply_markup: {
              inline_keyboard: [
                [{ text: '📲 Panelda ochish', web_app: { url: (S.env.APP_URL || 'https://doyse.uz') + '/panel' } }],
              ],
            },
          },
        });
  }
  enqueue(S, items);
  return { ok: 1, sent: items.length };
}
