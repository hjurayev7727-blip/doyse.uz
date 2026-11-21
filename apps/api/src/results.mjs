// v10: seminar natijasi serverda hisoblanadi (avval faqat shtab brauzerida edi — brauzer yopilsa natija yo'qolardi).
//   * ses.end — xona yopiladi va arxiv yozuvi serverning o'zida yoziladi;
//   * ses.liga — jamoa ballari (+ qo'lda tuzatish) ligaga BIR MARTA qo'shiladi;
//   * closeStale — 6 soat harakatsiz qolgan xona avtomatik yopiladi, arxivlanadi va ligaga qo'shiladi (cron);
//   * arch.rescue — xona yozuvi o'chib ketgan bo'lsa ham `log` jadvalidan natijani tiklash.
// v15: ball formulasi — site/score.js (shtab bilan YAGONA kod): 100 ballik shkala, bir odam = bitta yozuv, jamoaviy dalillar,
//   SOYA maslahati, dalil sotib olish, eng yaxshi ishtirokchi, ilovadan chiqishlar (anti-cheat). Formula o'zgarsa — log dan qayta hisoblanadi.
import { arenaOfFan } from './arena.mjs';
import { onSeminarEnd } from './learn.mjs';
import '../../web/site/score.js';
import { now, str, kvUpdate } from './util.mjs';
import { QA as Q, STAGES, isGroup, isMission, MNOM, mnomOf, TIME_X } from './game.mjs';
export { MNOM };
import { groupCfg, resolveTeam, roomCfg, roomCfgSave, isInd } from './group.mjs';
import { pkOfName } from './mem.mjs';
import { rosterTeam } from './roster.mjs';
import { simKey } from './names.mjs';
import { notifyTeachers, groupTeachers } from './tg.mjs';
import { enqueue } from './outbox.mjs';
import { award, BADGES, scoreOf, rankOf, rankName } from './engage.mjs';

export const SC = globalThis.SEMSCORE;

const r1 = x => Math.round(x * 10) / 10;
const plainT = q => String(q?.t || '').replace(/\[\[(.+?)\]\]/g, '$1');
const tkDate = t => new Date((t || now()) + 5 * 3600e3).toISOString().slice(0, 10);
const escH = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

export async function logRows(db, room) {
  const { results } = await db
    .prepare('SELECT kind, sid, name, team, q, a, ms, ok, ts FROM log WHERE room = ? ORDER BY id')
    .bind(room)
    .all();
  return results;
}
// Jamoa: guruh ro'yxatidagi talaba — o'qituvchi belgilagan jamoa, aks holda qo'shilishdagi (eski nomi bo'lsa yangisi)
export const teamFn = cfg => (t, name) => rosterTeam(cfg, name) || resolveTeam(cfg, t) || t || '—';
// Xona + log -> ballar (site/score.js)
export function roomScore(r, rows, cfg, only = null) {
  return SC.score({
    rows,
    stages: r.stages,
    plan: r.plan,
    void: r.void,
    kicked: r.kicked,
    shown: r.shown,
    bonus: r.bonus,
    soya: r.soya,
    buys: r.buys,
    mvp: r.mvp,
    duel: r.duel,
    sec: id => (Q[id]?.sec || 60) * (Q[id]?.g === 'B' ? 1 : TIME_X),
    teamOf: teamFn(cfg),
    only,
    teams: cfg.teams,
    ind: isInd(r),
  });
}

// Xona holati (yoki tiklangan xona) + log qatorlari -> arxiv yozuvi (shtab archSave bilan bir xil shakl)
export async function buildRecord(S, r, rows) {
  const cfg = await roomCfg(S, r),
    vd = new Set(r.void || []),
    kicked = new Set(r.kicked || []);
  const ids = STAGES.flatMap(s => r.stages?.[s] || []);
  const sc = roomScore(r, rows, cfg),
    votes = {},
    ansBy = {},
    vid = 'vote_' + r.mid;
  for (const x of rows)
    if (x.kind === 'ans' && x.q === vid && !kicked.has(x.sid)) {
      const p = sc.bySid[x.sid],
        n = p ? p.name : x.name;
      if (n && votes[n] === undefined) votes[n] = Number(JSON.parse(x.a));
    }
  for (const p of sc.persons) for (const [q, a] of Object.entries(p.ans)) (ansBy[q] = ansBy[q] || []).push(a.ok);
  const qs = ids.map(id => {
    const a = vd.has(id) ? [] : ansBy[id] || [],
      okN = a.reduce((x, v) => x + v, 0); // v15: juftlash — qisman
    return {
      t: plainT(Q[id]).slice(0, 120),
      w: a.length ? Math.round((1 - okN / a.length) * 100) : null,
      n: a.length,
      ...(id === r.bonus ? { x2: 1 } : {}),
    };
  });
  return {
    id: r.aid || archId(r),
    d: tkDate(r.c || r.t),
    ts: r.c || r.t || now(),
    v: 15,
    srv: 1,
    sc: 100,
    gr: r.gr,
    ...(r.lec ? { lec: r.lec } : {}),
    ...(r.masof ? { masof: 1 } : r.solo ? { solo: 1 } : {}),
    ...(r.ag ? { ag: r.ag } : {}),
    mid: r.mid,
    mnom: MNOM[r.mid] || r.mid,
    room: r.room,
    nQ: ids.length,
    ...(r.fan ? { fan: r.fan, tp: r.tp, ids } : {}),
    teams: sc.teams.map(t => ({
      name: t.name,
      auto: t.auto,
      st: SC.STG.map(s => t.st[s].pts),
      ...(t.adj ? { adj: t.adj } : {}),
    })),
    studs: sc.persons.map(p => ({
      n: p.name,
      tm: p.team,
      p: p.p,
      ok: ids.map(id => (vd.has(id) ? '-' : p.ans[id] ? (p.ans[id].ok >= 0.5 ? '1' : '0') : '-')).join(''),
      ...(p.ex ? { ex: p.ex } : {}),
      ...(p.mvp ? { mvp: p.mvp } : {}),
    })),
    qs,
    res: r.res || {},
    votes,
    void: [...vd],
    adj: r.adj || {},
    att: r.att || {},
    liga: r.liga || 0,
    ...(r.plan ? { plan: r.plan } : {}),
    ...(r.buys?.length ? { buys: r.buys } : {}),
    ...(r.soya && Object.keys(r.soya).length ? { soya: r.soya } : {}),
  };
}

// ---- v15: bosqich yakuni — jamoaviy dalillar (BLITS 50%, BRIFING 60%, EKSPERTIZA 70%) va eng yaxshi ishtirokchi ----
// Har jamoa o'z natijasi bilan: cfg.openT = { JAMOA: ['ev:m03e2', ...] }. Bir marta ochilgan dalil yopilmaydi.
export const stageEv = (r, s) => (r.fan && r.fan !== 'jh' ? '' : SC.EVN[s] ? r.mid + 'e' + SC.EVN[s] : ''); // DHN — dalil yo'q
export async function stageClose(S, r) {
  const s = STAGES[r.si],
    cfg = await roomCfg(S, r),
    sc = roomScore(r, await logRows(S.db, r.room), cfg);
  const ev = stageEv(r, s),
    old = r.res?.[s] || {},
    T = {};
  cfg.openT = cfg.openT || {};
  let any = 0,
    dirty = 0;
  for (const tm of isInd(r) ? Object.keys(sc.T).filter(t => t !== '—') : cfg.teams) {
    const x = sc.T[tm]?.st[s] || { pct: 0, m: 0, a: 0, pts: 0 },
      prev = old.t?.[tm] || {};
    const have = !!ev && ((cfg.open || []).includes('ev:' + ev) || (cfg.openT[tm] || []).includes('ev:' + ev));
    const o = ev && (prev.o || have || (x.a > 0 && x.pct >= SC.TH[s])) ? 1 : 0;
    T[tm] = { p: x.pct, m: x.m, pts: x.pts, o, ...(prev.f ? { f: 1 } : {}), ...(prev.by ? { by: prev.by } : {}) };
    if (o) {
      any = 1;
      if (!have) {
        (cfg.openT[tm] = cfg.openT[tm] || []).push('ev:' + ev);
        dirty = 1;
      }
    }
  }
  if (dirty) await roomCfgSave(S, r, cfg);
  r.mvp = r.mvp || {};
  let mvp = old.mvp || null;
  const b = sc.best[s];
  if (!mvp && b && b.pts > 0) {
    mvp = { n: b.name, tm: b.team, pts: b.pts };
    r.mvp[s] = b.key;
    await awardMvp(S, r.gr, b.name);
  }
  // v15: o'yin bosqichi turi (k) va DUEL natijasi (raundlar, chempion)
  const k = r.plan?.[s],
    dx = k === 'D' && r.duel?.s === s ? SC.duelX(sc, r.stages[s] || [], r.duel.seed || [], null, isInd(r)) : null;
  const duel = dx && dx.st ? { sw: 1, champ: dx.champ, st: dx.st.slice(0, 8) } : dx; // 22.10: Swiss — telefonga faqat chempion va TOP-8 (barcha raundlar katta)
  (r.res = r.res || {})[s] = {
    pct: sc.grp[s].pct,
    ne: any ? ev : '',
    t: T,
    th: SC.TH[s] || 0,
    ...(mvp ? { mvp } : {}),
    ...(k ? { k } : {}),
    ...(duel ? { duel } : {}),
  };
  r.pct = sc.grp[s].pct;
  r.ne = any ? ev : '';
  // v20: telefon uchun — jamoalar umumiy o'rni (keyingi bosqich ochilishida) va shaxsiy bosqich bali (bosqich yakuni ekrani)
  r.tot = sc.teams.filter(x => x.members > 0).map(x => ({ n: x.name, p: x.auto }));
  r.res[s].pp = Object.fromEntries(
    sc.persons
      .filter(p => p.st[s]?.e)
      .slice(0, 80)
      .map(p => [p.key, [p.st[s].pts, p.st[s].ok, p.st[s].a, p.st[s].e]]),
  );
  return r.res[s];
}
async function awardMvp(S, gr, name) {
  try {
    if (!BADGES.mvp) BADGES.mvp = '⭐ Eng yaxshi ishtirokchi'; // engage.award() faqat ro'yxatdagi nishonlarni beradi
    const pk = await pkOfName(S, gr, name);
    if (!pk) return; // v31: a'zolikdagi abadiy pk
    const u = await S.db.prepare('SELECT tg, lang, name FROM tgu WHERE pk = ? AND blocked = 0').bind(pk).first();
    await award(S, pk, ['mvp'], u);
  } catch (e) {
    console.error('mvp', e?.stack || e);
  }
}
// O'qituvchi: jamoaga dalilni majburan ochish (team '*' — hammaga) yoki sotib olish (by — sotuvchi jamoa: oluvchi −5, sotuvchi +5)
export async function stageUnlock(S, r, s, team, by) {
  const cfg = await roomCfg(S, r),
    ev = stageEv(r, s);
  if (!ev) return { err: 'noev' };
  if (isInd(r)) cfg.teams = Object.keys(roomScore(r, await logRows(S.db, r.room), cfg).T).filter(t => t !== '—'); // masofaviy: «jamoalar» = qatnashchilar
  const teams = team === '*' ? cfg.teams.slice() : cfg.teams.includes(team) ? [team] : [];
  if (!teams.length) return { err: 'team' };
  const res = ((r.res = r.res || {})[s] = r.res[s] || { pct: 0, ne: '', t: {}, th: SC.TH[s] || 0 });
  res.t = res.t || {};
  if (by) {
    if (team === '*' || by === team || !res.t[by]?.o || res.t[by].by) return { err: 'seller' }; // sotib olingan dalil qayta sotilmaydi
    if (res.t[team]?.o) return { err: 'have' };
    (r.buys = r.buys || []).push({ s, b: team, f: by });
  }
  cfg.openT = cfg.openT || {};
  for (const t of teams) {
    const L = (cfg.openT[t] = cfg.openT[t] || []);
    if (!L.includes('ev:' + ev)) L.push('ev:' + ev);
    const x = (res.t[t] = res.t[t] || { p: 0 });
    if (!x.o) {
      x.o = 1;
      if (by) x.by = by;
      else x.f = 1;
    }
  }
  res.ne = ev;
  if (r.si === STAGES.indexOf(s)) r.ne = ev;
  await roomCfgSave(S, r, cfg);
  return { ok: 1, res };
}

// ---- v15: Telegram — anti-cheat va seminar yakuni (shaxsiy hisobot + guruh chati) ----
const TX15 = {
  uz: {
    rep: '🏁 <b>Seminar yakuni</b>\n{m}\n\nSizning ballingiz: <b>{p}</b> / 100\nTo‘g‘ri javoblar: {k} / {q}\nJamoa: {t} — {pl}-o‘rin{mvp}\n📁 Xatolar jildida: {x} ta savol — takrorlab oling.',
    mvp: '\n⭐ Eng yaxshi ishtirokchi: {k} marta (+{b} ball)',
    sx: '\n⚡ Prestij: +{n}',
    rk: '\n🎖 Yangi unvon: <b>{r}</b>!',
    cheat:
      '⛔ <b>Anti-cheat</b>\n{n} ({g} · {t}) jonli seminarda ilovadan 3 marta chiqdi va javob berishdan chetlatildi. Xona {r}.',
  },
  ru: {
    rep: '🏁 <b>Семинар завершён</b>\n{m}\n\nВаш балл: <b>{p}</b> / 100\nВерных ответов: {k} / {q}\nКоманда: {t} — {pl}-е место{mvp}\n📁 В папке ошибок: {x} вопр. — повторите их.',
    mvp: '\n⭐ MVP этапа: {k} раз (+{b} балла)',
    sx: '\n⚡ Престиж: +{n}',
    rk: '\n🎖 Новое звание: <b>{r}</b>!',
    cheat:
      '⛔ <b>Анти-чит</b>\n{n} ({g} · {t}) 3 раза вышел(-а) из приложения на живом семинаре и отстранён(-а) от ответов. Комната {r}.',
  },
  en: {
    rep: '🏁 <b>Seminar finished</b>\n{m}\n\nYour score: <b>{p}</b> / 100\nCorrect answers: {k} / {q}\nTeam: {t} — place {pl}{mvp}\n📁 Mistakes folder: {x} questions — review them.',
    mvp: '\n⭐ Best participant of the stage: {k} time(s) (+{b} points)',
    sx: '\n⚡ Prestige: +{n}',
    rk: '\n🎖 New rank: <b>{r}</b>!',
    cheat:
      '⛔ <b>Anti-cheat</b>\n{n} ({g} · {t}) left the app 3 times during the live seminar and was blocked from answering. Room {r}.',
  },
};
const tx15 = (L, k, v = {}) =>
  ((TX15[L] || TX15.uz)[k] || TX15.uz[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? '' : escH(v[x])));
const msg15 = (chat, text) => ({
  m: 'sendMessage',
  p: { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true },
});
const hasBot = S => !!(S.env?.BOT_TOKEN && S.env?.OUTBOX);
async function teacherRows(S) {
  return (await S.db.prepare("SELECT tg, lang FROM tg_user WHERE r = 't' AND blocked = 0").all()).results;
}

export async function notifyCheat(S, r, name, team) {
  if (!hasBot(S)) return;
  const list = (await teacherRows(S)).concat(await groupTeachers(S, r.gr)); // v20: shu guruh ustoziga ham
  return enqueue(
    S,
    list.map(tc => msg15(tc.tg, tx15(tc.lang, 'cheat', { n: name, g: r.gr, t: team, r: r.room }))),
  );
}

// Seminar yakuni: har Telegram talabasiga shaxsiy hisobot, o'qituvchiga hisobot, guruh chatiga jamoalar reytingi
export async function notifySeminar(S, rec, sx = {}) {
  if (!hasBot(S)) return;
  if (rec.fan && rec.fan !== 'jh') return notifyDhn(S, rec);
  const items = [],
    byKey = new Map(rec.studs.map(s => [simKey(s.n), s]));
  const { results: all } = rec.masof
    ? { results: [] }
    : await S.db
        .prepare("SELECT tg, lang, name, opt FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
        .bind(rec.gr)
        .all(); // masofaviy: talabalarga bot xabari yo'q
  for (const u of all) {
    const s = byKey.get(simKey(u.name));
    if (!s) continue;
    let opt = {};
    try {
      opt = JSON.parse(u.opt || '{}') || {};
    } catch {}
    if (opt.res === 0) continue;
    const pl = rec.teams.findIndex(x => x.name === s.tm) + 1,
      L = u.lang;
    // v19: seminar prestiji va yangi unvon (06.10)
    let px = '';
    const g = sx[simKey(s.n)];
    if (g && g.add > 0) {
      const after = (await scoreOf(S, g.pk)).score,
        b = rankOf(after - g.add),
        a = rankOf(after);
      px = tx15(L, 'sx', { n: g.add }) + (a.i > b.i ? tx15(L, 'rk', { r: rankName(a.i, L) }) : '');
    }
    items.push(
      msg15(
        u.tg,
        tx15(L, 'rep', {
          m: mnomOf(rec.mid, L),
          p: s.p,
          t: s.tm,
          pl: pl || '—',
          x: (s.ok.match(/0/g) || []).length,
          k: (s.ok.match(/1/g) || []).length,
          q: (s.ok.match(/[01]/g) || []).length,
          mvp: s.mvp ? tx15(L, 'mvp', { k: s.mvp, b: s.mvp * SC.MVP_PTS }) : '',
        }).replace(rec.masof || rec.solo ? /\n(Jamoa|Команда|Team): .*? — / : /^\b$/, '\n🏅 ') + px,
      ),
    ); // masofaviy: jamoa yo'q — faqat o'rin
  }
  await (await import('./sem33.mjs')).semReportSend(S, rec); // v33: dars hisoboti (davomat x/y, o'rtacha %, eng qiyin savol, jamoalar, ortda qolganlar) — eski tReport o'rniga
  const chat = await S.db.prepare('SELECT chat FROM tg_chat WHERE gr = ?').bind(rec.gr).first();
  if (chat && rec.teams.length) {
    const rows = rec.teams
      .slice(0, rec.masof || rec.solo ? 10 : 99)
      .map((t, i) => (['🥇', '🥈', '🥉'][i] || i + 1 + '.') + ' ' + escH(t.name) + ' — <b>' + t.auto + '</b>')
      .join('\n');
    const mv = rec.studs
      .filter(s => s.mvp)
      .map(s => escH(s.n) + (s.mvp > 1 ? ' ×' + s.mvp : ''))
      .join(', ');
    items.push(
      msg15(
        chat.chat,
        '🏁 <b>' +
          escH(rec.gr) +
          ' · ' +
          escH(rec.mnom) +
          '</b>\n' +
          (rec.masof
            ? 'Dars yakunlandi. TOP-10 (100 ballik shkala):\n'
            : rec.solo
              ? 'Seminar yakunlandi. TOP-10 (100 ballik shkala):\n'
              : 'Seminar yakunlandi. Jamoalar (100 ballik shkala):\n') +
          rows +
          (mv ? '\n\n⭐ Eng yaxshi ishtirokchi: ' + mv : ''),
      ),
    );
  }
  return enqueue(S, items);
}
// DHN seminari: jamoa/liga/prestijsiz — har talabaga shaxsiy natija, ustozga hisobot, guruh chatiga TOP-5
async function notifyDhn(S, rec) {
  const AR = arenaOfFan(rec.fan) || arenaOfFan('dhn');
  const items = [],
    byKey = new Map(rec.studs.map(s => [simKey(s.n), s])),
    k1 = s => (s.ok.match(/1/g) || []).length,
    qn = s => (s.ok.match(/[01]/g) || []).length;
  const { results: all } = await S.db
    .prepare("SELECT tg, lang, name, opt FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
    .bind(rec.gr)
    .all();
  const rank = rec.studs.slice().sort((a, b) => k1(b) - k1(a));
  for (const u of all) {
    const s = byKey.get(simKey(u.name));
    if (!s) continue;
    let opt = {};
    try {
      opt = JSON.parse(u.opt || '{}') || {};
    } catch {}
    if (opt.res === 0) continue;
    items.push(
      msg15(
        u.tg,
        AR.ic +
          ' <b>' +
          escH(rec.mnom) +
          '</b>\nSeminar yakunlandi: <b>' +
          k1(s) +
          ' / ' +
          qn(s) +
          '</b> to‘g‘ri · ' +
          (rank.indexOf(s) + 1) +
          '-o‘rin (' +
          rec.studs.length +
          ' kishi).\nXatolaringiz ilovadagi «🔁 Xatolar» bo‘limida.',
      ),
    );
  }
  await (await import('./sem33.mjs')).semReportSend(S, rec); // v33: dars hisoboti — eski tReport o'rniga
  const chat = await S.db.prepare('SELECT chat FROM tg_chat WHERE gr = ?').bind(rec.gr).first();
  if (chat && rank.length)
    items.push(
      msg15(
        chat.chat,
        '🏁 <b>' +
          escH(rec.mnom) +
          '</b>\nSeminar yakunlandi. TOP-5:\n' +
          rank
            .slice(0, 5)
            .map(
              (s, i) =>
                (['🥇', '🥈', '🥉'][i] || i + 1 + '.') + ' ' + escH(s.n) + ' — <b>' + k1(s) + '/' + qn(s) + '</b>',
            )
            .join('\n'),
      ),
    );
  return enqueue(S, items);
}
export const archId = r => r.room + '_' + (r.c || r.t || 0);

async function saveRecord(S, rec) {
  const json = JSON.stringify(rec);
  if (json.length > 90000) throw new Error('arch big');
  await S.db
    .prepare(
      'INSERT INTO arch (id, gr, ts, json) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET gr = excluded.gr, ts = excluded.ts, json = excluded.json',
    )
    .bind(rec.id, rec.gr, rec.ts, json)
    .run();
}
export async function loadRecord(S, id) {
  const row = await S.db.prepare('SELECT json FROM arch WHERE id = ?').bind(String(id)).first();
  try {
    return row ? JSON.parse(row.json) : null;
  } catch {
    return null;
  }
}

// Xonani yakunlash: arxiv yozuvi (liga qo'shilgan bo'lsa ball/tuzatishlar saqlanadi)
export async function finalizeRoom(S, r) {
  const rec = await buildRecord(S, r, await logRows(S.db, r.room));
  // 06.10: shtabning mahalliy nusxasi (arch.add, srv yo'q) server yozuvidan oldin kelib qolsa — arxivda takror bo'lardi; o'chiriladi
  await S.db
    .prepare(
      "DELETE FROM arch WHERE id <> ? AND json_extract(json, '$.room') = ? AND json_extract(json, '$.srv') IS NULL",
    )
    .bind(rec.id, r.room)
    .run();
  const old = await loadRecord(S, rec.id);
  if (old?.liga)
    Object.assign(rec, {
      liga: old.liga,
      adj: old.adj || rec.adj,
      ligaAt: old.ligaAt,
      ...(old.ligaD ? { ligaD: old.ligaD } : {}),
    });
  if (old?.att) rec.att = { ...old.att, ...rec.att };
  await saveRecord(S, rec);
  return rec;
}

// Ligaga qo'shish: jamoa avtomatik ballari + qo'lda tuzatish (adj). Takroran qo'shilmaydi.
// 06.10 (o'qituvchi): seminar yakunida ligaga avtomatik qo'shiladi. Qayta yakunlash (bekor savollar) yoki qo'lda tuzatish (adj)
// keyin — ligadagi ball farq bilan yangilanadi (ligaD — ligaga qo'shilgan jamoa ballari). ligaD siz eski yozuvlar — takror qo'shilmaydi.
export async function addRecordToLiga(S, rec, adj, how = 1) {
  const upd = !!rec.liga;
  if (upd && (!rec.ligaD || rec.liga === 'rb')) return { ok: 1, dup: 1, rec };
  const cfg = await groupCfg(S, rec.gr);
  const a = {};
  const src = adj && typeof adj === 'object' ? adj : upd ? rec.adj || {} : {};
  for (const [k, v] of Object.entries(src).slice(0, 16)) {
    const x = Number(v);
    if (isFinite(x) && Math.abs(x) <= 1000) a[str(k, 20)] = r1(x);
  }
  const delta = {};
  // 22.10: «Har kim o'zi» / masofaviy / akademik guruhlar — jamoalar vaqtinchalik, jamoa ligasiga yozilmaydi (bitta jamoali guruhda resolveTeam hammasini o'sha jamoaga yig'ardi)
  if (!(rec.solo || rec.masof || rec.ag)) for (const t of rec.teams) delta[t.name] = r1(t.auto + (a[t.name] || 0));
  for (const [k, v] of Object.entries(a)) if (delta[k] === undefined) delta[k] = v;
  const old = upd ? rec.ligaD : {};
  const keys = new Set([...Object.keys(delta), ...Object.keys(old)]);
  if (upd && [...keys].every(k => r1(delta[k] || 0) === r1(old[k] || 0))) return { ok: 1, dup: 1, rec };
  // 16.11 audit: liga o'qi-o'zgartir-yoz poygasisiz (kvUpdate) — ikki seminar bir vaqtda yakunlansa ham ikkala ball qoladi
  let rb = false;
  const L = await kvUpdate(S, 'lg_' + rec.gr, { cum: {}, hist: [], seq: 0 }, L => {
    L.cum = L.cum || {};
    L.hist = L.hist || [];
    // v15: liga arxivdan qayta tiklangan (activity.mjs, hist[].rb) — shu xona allaqachon hisobga olingan
    if (!upd && L.hist.some(x => x.room === rec.room && x.rb)) {
      rb = true;
      return undefined;
    }
    for (const k of keys) {
      const v = r1((delta[k] || 0) - (old[k] || 0));
      const t = resolveTeam(cfg, k);
      if (t && v) L.cum[t] = r1((L.cum[t] || 0) + v);
    }
    if (!L.hist.some(x => x.room === rec.room))
      L.hist = L.hist.concat([{ d: rec.d, mid: rec.mid, room: rec.room }]).slice(-150);
    L.seq = now();
    return L;
  });
  if (rb) {
    Object.assign(rec, { liga: 'rb' });
    await saveRecord(S, rec);
    return { ok: 1, dup: 1, rec };
  }
  Object.assign(rec, { liga: upd ? rec.liga : how, adj: a, ligaD: delta, ligaAt: now() });
  await saveRecord(S, rec);
  return { ok: 1, cum: L.cum, hist: L.hist, seq: L.seq, rec, ...(upd ? { upd: 1 } : {}) };
}

// 06.10 (o'qituvchi): seminar prestiji — to'g'ri javob +10, eng yaxshi ishtirokchi +30, g'olib jamoa a'zosi +20. Serverda (talaba profili kaliti
// bo'yicha, sx_<pk>) saqlanadi va unvon (engage scoreOf) shunga qo'shiladi. Har seminar bir marta: qayta yakunlansa — farq bilan yangilanadi.
export const SEMXP = { ok: 10, mvp: 30, win: 20 };
export function semXpOf(rec, s) {
  const k = (String(s.ok || '').match(/1/g) || []).length,
    w = rec.teams?.[0];
  return k * SEMXP.ok + (s.mvp || 0) * SEMXP.mvp + (w && w.auto > 0 && s.tm === w.name ? SEMXP.win : 0);
}
export async function applySemXp(S, rec) {
  const out = {};
  for (const s of rec.studs || []) {
    const pk = await pkOfName(S, rec.gr, s.n);
    if (!pk) continue;
    const key = 'sx_' + pk,
      o = await S.get(key, { xp: 0, r: {}, h: [] }),
      v = semXpOf(rec, s),
      was = o.r[rec.id];
    const k = (String(s.ok || '').match(/1/g) || []).length,
      q = (String(s.ok || '').match(/[01]/g) || []).length;
    const pl = (rec.teams || []).findIndex(x => x.name === s.tm) + 1;
    const h = { id: rec.id, d: rec.d, m: rec.mid, k, q, p: s.p, x: v, mvp: s.mvp || 0, pl, t: s.tm };
    const same = was === v && (o.h || []).some(x => x.id === rec.id && x.p === s.p);
    if (!same) {
      o.xp = (o.xp || 0) + v - (was || 0);
      o.r[rec.id] = v;
      o.h = (o.h || [])
        .filter(x => x.id !== rec.id)
        .concat([h])
        .sort((a, b) => String(a.d).localeCompare(String(b.d)))
        .slice(-30);
      await S.set(key, o);
    }
    out[simKey(s.n)] = { pk, add: was === undefined ? v : v - was, x: v };
  }
  return out;
}

// v19 (06.10): seminar prestijini butun arxivdan qayta hisoblash (bir martalik; to'liq — mavjud sx_ yozuvlari almashtiriladi).
// Bugun ligaga tushmay qolgan seminarlar (javobli, liga yo'q) — avtomatik qo'shiladi.
export async function semXpRebuild(S, dry = false) {
  const { results } = await S.db.prepare('SELECT json FROM arch ORDER BY ts').all();
  const M = new Map();
  let recs = 0,
    liga = [];
  for (const x of results) {
    let rec;
    try {
      rec = JSON.parse(x.json);
    } catch {
      continue;
    }
    if (!rec?.studs?.length || !isGroup(rec.gr)) continue;
    recs++;
    if (!rec.liga && rec.d === '2026-10-06' && rec.studs.some(s => String(s.ok).includes('1'))) {
      liga.push(rec.id);
      if (!dry) await addRecordToLiga(S, rec, {}, 'auto');
    }
    for (const s of rec.studs) {
      const pk = await pkOfName(S, rec.gr, s.n);
      if (!pk) continue;
      const o = M.get(pk) || { xp: 0, r: {}, h: [] },
        v = semXpOf(rec, s);
      const k = (String(s.ok || '').match(/1/g) || []).length,
        q = (String(s.ok || '').match(/[01]/g) || []).length;
      o.xp += v;
      o.r[rec.id] = v;
      o.h.push({
        id: rec.id,
        d: rec.d,
        m: rec.mid,
        k,
        q,
        p: s.p,
        x: v,
        mvp: s.mvp || 0,
        pl: (rec.teams || []).findIndex(t => t.name === s.tm) + 1,
        t: s.tm,
      });
      M.set(pk, o);
    }
  }
  if (!dry)
    for (const [pk, o] of M) {
      o.h = o.h.slice(-30);
      await S.set('sx_' + pk, o);
    }
  const top = [...M]
    .sort((a, b) => b[1].xp - a[1].xp)
    .slice(0, 5)
    .map(([pk, o]) => pk + ':' + o.xp);
  const rep = { recs, people: M.size, liga, top, t: now() };
  if (!dry) await S.set('semxp_v1', rep);
  return rep;
}

// 6 soat harakatsiz (yoki 36 soatdan eski) yopilmagan xonalar: yopish + arxiv + liga (auto)
export async function closeStale(S, idleMs = 6 * 3600e3) {
  const { results } = await S.db.prepare("SELECT k, v FROM kv WHERE k >= 'rm_' AND k < 'rm_\uffff'").all(); // 06.10: indeksli diapazon
  const out = [];
  for (const x of results) {
    let r;
    try {
      r = JSON.parse(x.v);
    } catch {
      continue;
    }
    if (!r || r.ended || now() - (r.t || 0) < idleMs) continue;
    const rec = await endNow(S, r);
    if (rec) out.push({ room: r.room, gr: r.gr, mid: r.mid, n: rec.studs.length });
  }
  return out;
}
// Xonani avtomatik yopish (eskirgan yoki o'sha guruhga yangi seminar ochilganda). Javobsiz xona — arxivsiz, jim yopiladi.
export async function endNow(S, r, why = 'tStale') {
  Object.assign(r, { ended: 1, ph: 'end', reveal: 1, auto: 1 });
  await S.set('rm_' + r.room, r);
  if ((await S.get('or_' + r.gr)) === r.room) await S.del('or_' + r.gr);
  const has = await S.db.prepare("SELECT 1 FROM log WHERE room = ? AND kind = 'ans' LIMIT 1").bind(r.room).first();
  if (!has) return null;
  const rec = await finalizeRoom(S, r);
  if (r.lec) {
    if (!r.ntf) {
      r.ntf = 1;
      await S.set('rm_' + r.room, r);
      await (await import('./sem33.mjs')).semReportSend(S, rec);
    }
    return rec;
  } // ma'ruza: faqat hisobot
  if (rec.studs.some(s => s.ok.includes('1'))) await addRecordToLiga(S, rec, {}, 'auto');
  const sx = await applySemXp(S, rec);
  if (!r.ntf) {
    r.ntf = 1;
    await S.set('rm_' + r.room, r);
    await notifySeminar(S, rec, sx);
  }
  try {
    await onSeminarEnd(S, rec, r);
  } catch (e) {
    console.error('hw', e?.stack || e);
  } // v16: uyga vazifa
  await notifyTeachers(S, why, { r: r.room, g: r.gr, m: MNOM[r.mid] || r.mid, n: rec.studs.length });
  return rec;
}

// log jadvalidagi, lekin arxivda yo'q xonalar (xona yozuvi o'chib ketgan bo'lishi mumkin)
async function orphans(S) {
  const { results } = await S.db
    .prepare(`SELECT room, MIN(ts) t0, MAX(ts) t1, SUM(kind = 'join') n, SUM(kind = 'ans') a, MIN(CASE WHEN kind = 'ans' THEN q END) q
    FROM log GROUP BY room HAVING SUM(kind = 'ans') > 0 ORDER BY t1 DESC LIMIT 200`)
    .all();
  const { results: ar } = await S.db.prepare("SELECT DISTINCT json_extract(json, '$.room') room FROM arch").all();
  const have = new Set(ar.map(x => x.room));
  const out = [];
  for (const x of results) {
    if (have.has(x.room)) continue;
    const r = await S.get('rm_' + x.room);
    if (r && !r.ended && now() - (r.t || 0) < 6 * 3600e3) continue; // hali jonli
    const q = Q[x.q];
    out.push({
      room: x.room,
      gr: r?.gr || '',
      mid: r?.mid || q?.m || '',
      t0: x.t0,
      t1: x.t1,
      n: x.n,
      a: x.a,
      live: r ? 1 : 0,
    });
  }
  return out;
}

export const ADMIN_RESULTS = {
  'arch.orphans': async S => ({ ok: 1, list: await orphans(S) }),

  // Yo'qolgan seminarni log dan tiklash: guruh xona yozuvidan yoki shtab ko'rsatganidan
  async 'arch.rescue'(S, b) {
    const room = String(b.room || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    if (!room) return { err: 'room' };
    let r = await S.get('rm_' + room);
    const rows = await logRows(S.db, room);
    if (!rows.length) return { err: 'empty' };
    if (!r) {
      const g = String(b.gr || '');
      if (!isGroup(g)) return { err: 'gr' };
      const ansQ = [...new Set(rows.filter(x => x.kind === 'ans' && Q[x.q]).map(x => x.q))];
      const mid = isMission(b.mid) ? b.mid : Q[ansQ[0]]?.m;
      if (!mid) return { err: 'mid' };
      const stages = {},
        plan = {};
      for (const s of STAGES) stages[s] = ansQ.filter(id => Q[id].st === mid + s);
      // v15: o'yin bosqichlari elementlari bo'sh o'rinlarga (tur bo'yicha)
      for (const k of ['T', 'J', 'D']) {
        const L = ansQ.filter(id => Q[id].st === mid + k),
          s = STAGES.find(x => !stages[x].length);
        if (L.length && s) {
          stages[s] = L;
          plan[s] = k;
        }
      }
      if (Object.keys(plan).length) for (const s of STAGES) if (!plan[s] && stages[s].length) plan[s] = s;
      r = {
        room,
        gr: g,
        mid,
        stages,
        ...(Object.keys(plan).length ? { plan } : {}),
        c: rows[0].ts,
        t: rows[rows.length - 1].ts,
        ended: 1,
        kicked: [],
        rescued: 1,
      };
    } else if (!r.ended) {
      Object.assign(r, { ended: 1, ph: 'end', reveal: 1, t: now() });
      await S.set('rm_' + room, r);
      if ((await S.get('or_' + r.gr)) === room) await S.del('or_' + r.gr);
    }
    return { ok: 1, rec: await finalizeRoom(S, r) };
  },

  // Seminar natijasini ligaga qo'shish (id yoki room bo'yicha), adj — jamoalarga qo'lda tuzatish
  async 'ses.liga'(S, b) {
    let rec = b.id ? await loadRecord(S, b.id) : null;
    if (!rec && b.room) {
      const r = await S.get(
        'rm_' +
          String(b.room)
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 6),
      );
      if (r) rec = (await loadRecord(S, archId(r))) || (r.ended ? await finalizeRoom(S, r) : null);
    }
    if (!rec) return { err: 'norec' };
    return addRecordToLiga(S, rec, b.adj, 1);
  },

  // Davomatni qo'lda tuzatish: att {ism: 1|0}. 1 — keldi (seminarga qo'shilmagan bo'lsa ham), 0 — kelmadi
  async 'arch.att'(S, b) {
    const rec = await loadRecord(S, b.id);
    if (!rec) return { err: 'norec' };
    rec.att = rec.att || {};
    for (const [k, v] of Object.entries(b.att && typeof b.att === 'object' ? b.att : {}).slice(0, 200)) {
      const n = str(k, 40).trim();
      if (!n) continue;
      if (v === null) delete rec.att[n];
      else rec.att[n] = Number(v) ? 1 : 0;
    }
    await saveRecord(S, rec);
    return { ok: 1, att: rec.att };
  },
};
