// Jonli seminar xonasi.
// O'qituvchi xona holatini boshqaradi (ses.*), talaba telefoni har 1,5 s `st` so'raydi,
// qo'shiladi (`join`) va javob beradi (`ans`). To'g'rilik va vaqt faqat serverda hisoblanadi.
//
// Xona holati (rm_<XONA>):
//   gr, mid            guruh, missiya
//   stages {a..z}      har bosqich savollari
//   ph                 lobby | q (savol) | se (bosqich yakuni) | vote | ve (ovoz yakuni) | end
//   si, idx            joriy bosqich va savol raqami
//   oid                joriy ochiq element (savol id yoki "vote_mXX")
//   dl, oa, pacc       javob muddati, savol ochilgan vaqt, pauzada o'tgan vaqt
//   reveal, pz, lk     javob ochilgan, pauza, ekranlar qulflangan
//   pct, ne            bosqich natijasi (%), yangi ochilgan dalil
//   kicked []          chetlatilgan talabalar
//   t                  o'qituvchining oxirgi harakati
// v15:
//   shown {q: ts}      savol birinchi ochilgan vaqt (kech qo'shilganlarga faqat keyingi savollar hisoblanadi)
//   bonus              ×2 bonus savol (seminarda bitta, tasodifiy; ochilguncha e'lon qilinmaydi)
//   cap {JAMOA: ism}, capSi   joriy bosqich sardorlari (har bosqichda almashadi)
//   soya {s:{JAMOA:{q,o}}}    SOYA maslahati (bosqichda 1 marta, sardor; jamoa −2)
//   buys [{s,b,f}]     dalil sotib olish (b — oluvchi −5, f — sotuvchi +5)
//   mvp {s: kalit}     bosqich MVP (shaxsiy +3)
//   res {s:{pct, ne, th, t:{JAMOA:{p,o,m,pts,f?,by?}}, mvp?, k?, duel?}}   bosqich natijasi (server hisoblaydi)
//   plan {a..z: tur}   seminar rejasi: har bosqich o'rni (a b c d z — dalil chegarasi o'rin bo'yicha) qaysi tur bilan o'tadi:
//                      klassik a/b/c/d/z (BLITS…VERDIKT savollari) yoki o'yin T (TASNIF) / J (JUFTLASH) / D (DUEL) — src/gameq.mjs.
//                      Har seminar boshqacha; guruhning ketma-ket seminarlari bir xil emas (lp_<guruh> — oxirgi reja). plan yo'q — klassik.
//   duel {s, seed}     DUEL bosqichi: jamoalar tartibi (bosqich boshidagi ball bo'yicha) — 1–2, 3–4, final (site/score.js duel)
// v33 (src/sem33.mjs): by — xonani ochgan (admin '*' yoki ustoz id), drv — server boshqaradi (pult ses.cmd, taymer RoomHub alarm'ida),
//   ra — javob ochilgan vaqt (6 s dan keyin keyingi savol), snd/mus/aa (0 — o'chiq, standart yoqilgan), rk/qr — doskada reyting/QR.
// Ilovadan chiqish (anti-cheat): log kind='exit' (q — joriy savol). 1 — ogohlantirish, 2+ — o'sha savol 0, 3 — javob berish yopiladi.
import { homeFan } from './mem.mjs';
import { onSeminarEnd } from './learn.mjs';
import { rosterTeam, hasRoster, rosterAddOne } from './roster.mjs';
import { now, rnd, cleanSid, rateOk, studentName } from './util.mjs';
import {
  QA as Q,
  DQA,
  STAGES,
  SUSPECTS,
  langOf,
  localize,
  isGroup,
  isMission,
  openEvidenceIds,
  evidenceDocs,
  publicQuestion,
  normalizeAnswer,
  okScore,
  TIME_X,
} from './game.mjs';
import { gameIds, tasnifSets, shuf } from './gameq.mjs';
import { groupCfg, resolveTeam, roomCfg, isInd, tmpTeams } from './group.mjs';
import { count } from './ops.mjs';
import { notifyTeachers } from './tg.mjs';
import {
  finalizeRoom,
  closeStale,
  endNow,
  addRecordToLiga,
  applySemXp,
  SEMXP,
  SC,
  roomScore,
  logRows,
  stageClose,
  stageUnlock,
  notifyCheat,
  notifySeminar,
  teamFn,
} from './results.mjs';
import { canonName, simKey, translit as translitSafe } from './names.mjs';
import { notifyLive, postMasof } from './tg.mjs';
import { stokGet } from './stok.mjs';
import { liveCloseGr } from './sayt3.mjs';
import { ev } from './ph.mjs'; // 14.10: PostHog (serverdan)
import { whoAuth, yoOchiq, premiumOf } from './premium.mjs';
import { openTopics, dhnSeminarEnd } from './dhn.mjs';
import { arenaOfMid, arenaOfGr } from './arena.mjs';
import { isObjPlan, normPlan, buildPlan, arAuto, estMin, ownerOf, semReportSend } from './sem33.mjs'; // v33: seminar konstruktori, arena bosqichlari, pult

const GRACE = 3000; // muddatdan keyin 3 s ichidagi javob ham qabul qilinadi
const TIME_K = 0.8; // v15: anti-cheat — savol vaqti 20% qisqa
const EXIT_LOCK = 3; // 3-chiqish — seminarning qolgan qismida javob bera olmaydi
const STALE = 6 * 3600e3; // 6 soat harakatsiz xona — «unutilgan», talabalarga yopiq
const KEEP = 36 * 3600e3; // eski xonalar 36 soatdan keyin o'chiriladi

const tk = q => (q?.g ? 1 : TIME_K); // o'yin elementlari vaqti qarorda belgilangan (15 / 60 / 20 s) — qisqartirilmaydi

// ---- v15: seminar rejasi (har seminar boshqacha, Kahoot kabi) ----
const CLS = ['a', 'b', 'c', 'd'],
  GMS = ['T', 'J', 'D'];
const classicIds = (mid, k) =>
  Object.keys(Q)
    .filter(id => !Q[id].g && !Q[id].x && Q[id].st === mid + k)
    .sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1]));
const planSig = p => STAGES.map(s => p[s] || '-').join('');
// Bosqich turi bo'yicha savollar: klassik — mavzu banki (BLITS/BRIFING/EKSPERTIZA aralashtiriladi), tasnif — bitta to'plamdan 6 kartochka,
// juftlash — bitta to'plam (4 juft), duel — 9 savol (3 raund × 3)
const quizIds = mid => Object.keys(Q).filter(id => Q[id].dq && Q[id].st === mid + 'Q'); // 13.10: darslik Quiz bandi
function kindIds(mid, k, given) {
  if (k === 'Q') return shuf(quizIds(mid)).slice(0, 10);
  if (GMS.includes(k)) {
    if (k === 'T') {
      const sets = tasnifSets(mid),
        big = sets.filter(x => x.length >= 6);
      return shuf(big.length ? shuf(big)[0] : sets.flat()).slice(0, 6);
    }
    if (k === 'J') return shuf(gameIds(mid, 'J')).slice(0, 1);
    return shuf(gameIds(mid, 'D')).slice(0, 9);
  }
  const ok = (Array.isArray(given) ? given : []).map(String).filter(id => Q[id]?.st === mid + k && !Q[id].g);
  const ids = ok.length
    ? [...new Set(ok)]
    : ['a', 'b', 'c'].includes(k)
      ? shuf(classicIds(mid, k))
      : classicIds(mid, k);
  return ids.slice(0, 20);
}
// avoid — takrorlanmasin (oxirgi seminar rejasi va lobbida qayta tanlanganda joriysi). fixed — aniq reja (test/qo'lda): ['T','a','J','c','z']
export function makePlan(mid, avoid = [], fixed = null, given = {}) {
  const has = k => (GMS.includes(k) ? gameIds(mid, k) : classicIds(mid, k)).length > 0;
  let plan = null;
  if (Array.isArray(fixed)) {
    plan = Object.fromEntries(
      STAGES.map((s, i) => [s, [...CLS, 'z', ...GMS, 'Q'].includes(fixed[i]) && has(fixed[i]) ? fixed[i] : '']).filter(
        x => x[1],
      ),
    );
  } else {
    const cl = CLS.filter(has),
      gm = GMS.filter(has),
      z = has('z'),
      hq = quizIds(mid).length > 0,
      S4 = hq ? 3 : 4; // 13.10: Quiz bo'lsa — doim 1-band
    for (let i = 0; i < 60; i++) {
      // 2–3 o'yin + kamida 2 klassik (VERDIKT bilan); VERDIKT doim oxirida (gumon ovozi oldidan)
      const ng = Math.min(
          gm.length,
          hq ? 1 + (Math.random() < 0.5 ? 1 : 0) : z ? 2 + (Math.random() < 0.5 ? 1 : 0) : 2,
        ),
        nc = Math.min(cl.length, S4 - ng);
      const cs = shuf(cl).slice(0, nc).sort(); // klassik bosqichlar o'z tartibida (osondan qiyinga), o'yinlar orasiga tasodifiy
      const kinds = (hq ? ['Q'] : []).concat(
        shuf([...shuf(gm).slice(0, ng), ...cs.map(() => 'C')]).map(k => (k === 'C' ? cs.shift() : k)),
      );
      const p = Object.fromEntries(kinds.map((k, j) => [STAGES[j], k]));
      if (z) p.z = 'z';
      plan = p;
      if (!avoid.includes(planSig(p))) break;
    }
  }
  const stages = Object.fromEntries(STAGES.map(s => [s, plan[s] ? kindIds(mid, plan[s], given[plan[s]]) : []]));
  return { plan, stages, sig: planSig(plan) };
}
// ×2 bonus savol — seminarda bitta, istalgan savol/kartochka (o'yin elementlari ham), ochilguncha hech kimga ko'rinmaydi
const pickBonus = stages => {
  const L = STAGES.flatMap(s => stages[s] || []);
  return L[Math.floor(Math.random() * L.length)] || '';
};

const pendKey = (room, sid) => 'pq_' + room + '_' + sid; // 05.10: kirish so'rovi (ro'yxatda yo'q talaba)
const roomCode = r =>
  String(r || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
const getRoom = (S, code) => (code ? S.get('rm_' + code) : null);
const isStale = r => !r.ended && now() - (r.t || 0) > STALE;
const isOpen = r => r && !r.ended && !isStale(r);
const parse = s => {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
};

export function currentId(r) {
  if (r.ended) return '';
  if (r.ph === 'vote' || r.ph === 've') return 'vote_' + r.mid;
  const list = r.stages[STAGES[r.si]] || [];
  return r.ph === 'q' && r.idx >= 0 && r.idx < list.length ? list[r.idx] : '';
}
async function saveRoom(S, r) {
  r.oid = currentId(r);
  await S.set('rm_' + r.room, r);
}

// Savol muddati o'tgan bo'lsa (pauzada emas) javob avtomatik ochiladi
const revealed = r => (r.reveal || (r.ph === 'q' && !r.pz && r.dl && now() > r.dl + GRACE) ? 1 : 0);

export async function openRoomOf(S, g, p = 'or_') {
  // p = 'orl_' — guruh qatnashayotgan ma'ruza xonasi
  const code = await S.get(p + g, '');
  return code && isOpen(await getRoom(S, code)) ? code : '';
}

// v9: xonadagi o'zgarishni jonli ulanishlarga (Durable Object) bildirish.
// kind: 'state' — xona holati o'zgardi (talabalarga yangi holat), 'ans'/'join' — o'qituvchiga yangi qatorlar.
export function notify(S, room, kind = 'state') {
  if (!room) return;
  if (S.hub && S.hub.code === room) return S.hub.event(kind);
  if (!S.env?.HUB) return;
  count('ntf');
  const stub = S.env.HUB.get(S.env.HUB.idFromName(room));
  return S.later(stub.fetch('https://hub/notify?room=' + room + '&kind=' + kind, { method: 'POST' }).catch(() => {}));
}

// Talaba: qurilma id + jamoa + ism. Jamoa xona guruhining ro'yxatidan (yoki eski nomi) bo'lishi shart.
// v9: qo'shilishda ism majburiy (familiya va ism); jamoa nomi o'zgargan bo'lsa yangi nomga o'tkaziladi.
async function who(S, b, r, forJoin) {
  const sid = cleanSid(b.sid);
  if (!sid) return { err: 'sid' };
  if (!rateOk('s:' + sid, 60)) return { err: 'slow' };
  if ((r.kicked || []).includes(sid)) return { err: 'kicked' };
  const cfg = await groupCfg(S, r.gr);
  let team = resolveTeam(cfg, String(b.team || '').slice(0, 40));
  let name = forJoin
    ? canonName(studentName(translitSafe(b.name)))
    : String(b.name || '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, 40);
  if (r.lec) {
    // ma'ruza (20.10): tasdiqsiz, «bot majburiy» yo'q; jamoa — talabaning guruhi (bot profilidan yoki o'zi tanlaydi)
    const tk = forJoin && b.stok ? await stokGet(S, b.stok) : null,
      tg = tk && [tk.sgr, tk.gr].find(x => r.lec.includes(x));
    if (tg) {
      name = tk.name || name;
      team = tg;
    }
    if (forJoin && !name) return { err: 'name' };
    return team ? { sid, name, team: r.solo ? name + ' · ' + team : team } : { err: 'team' }; // 22.10: «Har kim o'zi» — jamoa = ism, guruh oxirida (hisobot va doska uchun)
  }
  const agT = r.ag ? [b.ag, b.team].map(x => String(x || '')).find(x => r.ag.includes(x)) || '' : ''; // 22.10: akademik guruh (talaba tanlaydi)
  if (forJoin && r.ag && !agT) return { err: 'team' };
  if (r.masof) {
    // masofaviy guruh (21.10 poll): ro'yxatsiz ham faqat ism bilan, tasdiqsiz (bot/tgreq shart emas); hamma o'zi uchun — «jamoa» = o'z ismi
    const tk = forJoin && b.stok ? await stokGet(S, b.stok) : null;
    if (tk && tk.gr === r.gr) name = tk.name || name;
    if (forJoin && !name) return { err: 'name' };
    return {
      sid,
      name,
      team: forJoin
        ? agT
          ? name + ' · ' + agT
          : name
        : String(b.team || name)
            .replace(/[<>]/g, '')
            .trim()
            .slice(0, 40),
    };
  }
  // v10: Telegram — tokendagi ism ustun; «bot majburiy» yoqilgan bo'lsa token shart
  let tk = null;
  if (forJoin) {
    tk = b.stok ? await stokGet(S, b.stok) : null;
    if (tk && tk.gr === r.gr) name = tk.name;
    else if (await S.get('tgreq', 0)) return { err: 'tg', bot: S.env?.BOT_USERNAME || '' };
  }
  if (forJoin && !name) return { err: 'name' };
  // v15: guruh ro'yxatidagi talaba — jamoa o'qituvchi belgilaganidek (talaba tanlovi e'tiborga olinmaydi)
  const rt = forJoin ? (tk && tk.sgr === r.gr && tk.team) || rosterTeam(cfg, name) : ''; // v31: a'zolikdagi jamoa (ustoz o'tkazgan) ustun, keyin ro'yxat
  if (rt && (cfg.teams || []).includes(rt)) team = rt;
  // 05.10: ro'yxatli guruh — ro'yxatda yo'q talaba o'qituvchi tasdig'ini kutadi (pq_<XONA>_<sid>; shtab: ses.approve / ses.reject).
  // Xonaga allaqachon qo'shilgan qurilma (masalan, ro'yxat seminar o'rtasida kiritilgan bo'lsa) — avvalgidek davom etadi.
  else if (forJoin && (hasRoster(cfg) || (tk && !homeFan(r.gr))) && !(tk && tk.sgr === r.gr)) {
    // v32: seminar guruhi — ro'yxatda (yoki a'zolikda) bo'lmasa ustoz ruxsati (ro'yxat bo'sh bo'lsa ham)
    const pk = pendKey(r.room, sid),
      p = await S.get(pk);
    if (p?.st === 'ok' && simKey(p.name) === simKey(name) && (cfg.teams || []).includes(p.team)) team = p.team;
    else if (!(await joinRow(S, r, sid))) {
      if (p?.st === 'no' && simKey(p.name) === simKey(name) && !Number(b.re)) return { err: 'rej' };
      const np = {
        sid,
        name,
        team: team || '',
        ts: p?.st === 'w' ? p.ts : now(),
        st: 'w',
        pk: tk?.pk || '',
        tg: tk?.tg || 0,
      }; // v32: profil — «Guruhga qo'shish» uchun
      if (!p || p.st !== 'w' || p.name !== name || p.team !== np.team) {
        await S.set(pk, np);
        notify(S, r.room, 'join');
        if (!p)
          await notifyTeachers(
            S,
            'tPend',
            { g: r.gr, n: name, t: team || '—', r: r.room },
            null, // v20: kirish so'rovi — botga (admin + shu guruh ustozi); v32: bir bosishda
            {
              inline_keyboard: [
                [{ text: '✅ Bugungi seminarga', callback_data: 'pq1_' + r.room + '_' + sid }],
                [
                  { text: '👥 Guruhga qo‘shish', callback_data: 'pqg_' + r.room + '_' + sid },
                  { text: '❌ Rad', callback_data: 'pqn_' + r.room + '_' + sid },
                ],
              ],
            },
          ).catch(() => {});
      }
      return { err: 'pend' };
    }
  }
  if (r.solo)
    team = agT ? name + ' · ' + agT : name; // 22.10 (QARORLAR-REJIM-DUEL): «Har kim o'zi» — ro'yxat/tasdiq odatdagidek, «jamoa» = ism (akademik guruh oxirida)
  else if (r.ag) team = agT;
  if (!team) return { err: 'team' };
  // «faqat premium» guruh (masalan, MEHMON): jonli seminarga ham obuna shart (profil — Telegram tokeni yoki PIN)
  if (forJoin && cfg.ponly === true) {
    const w = await whoAuth(S, { stok: b.stok, gr: r.gr, name: b.name, pin: b.pin });
    if (!w || w.gr !== r.gr) return { err: 'premium', need: 'id' };
    if (!yoOchiq(await premiumOf(S, r.gr, w.pk), 'f')) return { err: 'premium' };
  }
  return { sid, name, team };
}

// Talabalar va javoblar (id > since bo'lganlar — shtab faqat yangilarini oladi)
async function roomRows(db, room, since = 0) {
  const { results } = await db
    .prepare('SELECT id, ts, kind, sid, name, team, q, a, ms, ok FROM log WHERE room = ? AND id > ? ORDER BY id')
    .bind(room, since)
    .all();
  const students = [],
    answers = [],
    exits = [],
    ren = [];
  for (const x of results) {
    if (x.kind === 'join') students.push({ sid: x.sid, name: x.name, team: x.team, ts: x.ts });
    else if (x.kind === 'ren') ren.push({ sid: x.sid, name: x.name, team: x.team, ts: x.ts });
    else if (x.kind === 'exit') exits.push({ sid: x.sid, name: x.name, team: x.team, q: x.q, ts: x.ts });
    else if (x.kind === 'help')
      continue; // v33: seminar yordami (ses.help) — javob emas; eski shtab hisobiga kirmaydi
    else answers.push({ sid: x.sid, name: x.name, team: x.team, q: x.q, a: parse(x.a), ms: x.ms, ok: x.ok, ts: x.ts });
  }
  return { students, answers, exits, ren, last: results.length ? results[results.length - 1].id : since };
}
// 05.10: kutayotgan kirish so'rovlari (eng eskisi birinchi)
export async function pendList(S, room) {
  const { results } = await S.db
    .prepare('SELECT v FROM kv WHERE k >= ? AND k < ?')
    .bind('pq_' + room + '_', 'pq_' + room + '_\uffff')
    .all(); // 06.10: indeksli diapazon (LIKE butun jadvalni o'qirdi)
  return results
    .map(x => parse(x.v))
    .filter(x => x && x.st === 'w')
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 100)
    .map(x => ({ sid: x.sid, name: x.name, team: x.team || '', ts: x.ts }));
}
// v15: talabaning xonadagi yozuvi (ism, jamoa) va chiqishlar soni
const joinSql = (S, r, sid, q = '') =>
  S.db
    .prepare(`SELECT name, team, (SELECT COUNT(*) FROM log WHERE kind = 'exit' AND room = ?1 AND sid = ?2) ex,
  (SELECT COUNT(*) FROM log WHERE kind = 'exit' AND room = ?1 AND sid = ?2 AND q = ?3) exq, (SELECT MAX(ts) FROM log WHERE kind = 'exit' AND room = ?1 AND sid = ?2) lt
  FROM log WHERE kind = 'join' AND room = ?1 AND sid = ?2`)
    .bind(r.room, sid, q);
const joinRow = (S, r, sid, q = '') => joinSql(S, r, sid, q).first();
// v15: jamoaga ochilgan dalillar = guruhga umumiy ochilganlar + jamoaning o'zi ochganlari (cfg.openT)
const teamEv = (cfg, team) => openEvidenceIds([...(cfg.open || []), ...((cfg.openT || {})[team] || [])]);
const evTMap = cfg => Object.fromEntries(Object.entries(cfg.openT || {}).map(([t, l]) => [t, openEvidenceIds(l)]));
// SOYA: savolning yashirsa bo'ladigan noto'g'ri variantlari (kamida 2 ta noto'g'ri bo'lishi shart; tf/num — yo'q)
function wrongOpts(q) {
  if (!q || q.typ === 'num' || q.typ === 'tf' || q.typ === 'pair') return []; // tasnif — bitta noto'g'ri toifa, duel — bitta noto'g'ri variant
  const n = q.typ === 'err' ? [...String(q.t).matchAll(/\[\[(.+?)\]\]/g)].length : (q.o || []).length;
  const right = new Set(q.typ === 'multi' ? (q.c || []).map(Number) : [Number(q.c)]);
  const w = [...Array(n).keys()].filter(i => !right.has(i));
  return w.length >= 2 ? w : [];
}

export const PUBLIC_ROOM = {
  async room(S, b) {
    // QR orqali kelgan talaba: xona guruhi va jamoalari
    const r = await getRoom(S, roomCode(b.room));
    if (!isOpen(r)) return { err: 'room' };
    const c = await roomCfg(S, r);
    return {
      ok: 1,
      gr: r.gr,
      teams: r.ag || c.teams,
      ...(r.ag ? { ag: 1 } : {}),
      ren: c.ren || {},
      lobby: r.ph === 'lobby' ? 1 : 0,
      ...(r.lec ? { lec: 1 } : {}),
      ...(r.masof ? { gst: 1 } : {}),
    };
  },

  async roomev(S, b) {
    // xona guruhiga (v15: talabaning jamoasiga) ochilgan dalillar matni
    const r = await getRoom(S, roomCode(b.room));
    if (!r || r.ended) return { err: 'room' };
    const cfg = await roomCfg(S, r),
      sid = cleanSid(b.sid),
      j = sid ? await joinRow(S, r, sid) : null;
    const team = j ? teamFn(cfg)(j.team, j.name) : resolveTeam(cfg, String(b.team || ''));
    return { ok: 1, team, ev: evidenceDocs(teamEv(cfg, team), langOf(b.lang)) };
  },

  // Talaba polli — bitta D1 so'rov to'plami: xona, soni, guruh sozlamasi va talabaning javobi
  async st(S, b) {
    const room = roomCode(b.room);
    if (!room) return { err: 'room' };
    // v10: xona guruhining sozlamasi ham shu so'rovda (guruhlar endi dinamik)
    const sid = cleanSid(b.sid),
      keys = ['rm_' + room, 'rn_' + room];
    const batch = [
      S.db
        .prepare(
          `SELECT k, v FROM kv WHERE k IN (?1, ?2) OR k = 'cfg_' || (SELECT json_extract(v, '$.gr') FROM kv WHERE k = ?1)`,
        )
        .bind(...keys),
    ];
    if (sid)
      batch.push(
        S.db
          .prepare(`SELECT a, ok, (SELECT COUNT(*) FROM log WHERE kind = 'exit' AND room = ?1 AND sid = ?2) ex FROM log WHERE kind = 'ans' AND room = ?1 AND sid = ?2
      AND q = (SELECT json_extract(v, '$.oid') FROM kv WHERE k = ?3) UNION ALL SELECT NULL, NULL, (SELECT COUNT(*) FROM log WHERE kind = 'exit' AND room = ?1 AND sid = ?2) LIMIT 1`)
          .bind(room, sid, 'rm_' + room),
      );
    const [kv, mine] = await S.db.batch(batch);
    keys.forEach(k => {
      S.put(k, kv.results.find(x => x.k === k)?.v);
    });
    for (const x of kv.results) if (x.k.startsWith('cfg_')) S.put(x.k, x.v);

    const r = await S.get('rm_' + room);
    if (!r || isStale(r)) return { err: 'room' };
    const cfg = await roomCfg(S, r),
      rev = revealed(r),
      oid = currentId(r);
    const out = {
      ok: 1,
      gr: r.gr,
      mid: r.mid,
      ...(r.fan ? { fan: r.fan, tp: r.tp } : {}),
      ph: r.ph,
      stg: STAGES[r.si],
      qi: r.idx,
      qn: (r.stages[STAGES[r.si]] || []).length,
      pct: r.pct || 0,
      ne: r.ne || '',
      lobby: r.ph === 'lobby' ? 1 : 0,
      pz: r.pz ? 1 : 0,
      lk: r.lk ? 1 : 0,
      ended: r.ended ? 1 : 0,
      n: Number(await S.get('rn_' + room, 0)),
      ttl: r.ttl || '',
      reveal: rev,
      ev: openEvidenceIds(cfg.open),
      teams: cfg.teams,
      ...(isInd(r) ? { ind: 1 } : {}),
      ren: cfg.ren || {},
      open: oid,
      q: null,
      sv: now(),
      // v15: jamoaviy dalillar, sardorlar, SOYA, bosqich natijasi (har jamoa), bonus savol (faqat javob ochilganda)
      evT: evTMap(cfg),
      cap: r.cap || {},
      ac: 1,
      kind: r.plan?.[STAGES[r.si]] || STAGES[r.si],
      ...(r.plan ? { plan: r.plan } : {}), // v15: bosqich turi (o'yin bosqichlari)
      // v33: pult bayroqlari — ovoz/musiqa (standart yoqilgan), reyting/QR doskada, server boshqaradi (drv)
      snd: r.snd === 0 ? 0 : 1,
      mus: r.mus === 0 ? 0 : 1,
      ...(r.rk ? { rk: 1 } : {}),
      ...(r.qr ? { qr: 1 } : {}),
      ...(r.drv ? { drv: 1, aa: r.aa === 0 ? 0 : 1 } : {}),
    };
    const stg = STAGES[r.si],
      so = (r.soya || {})[stg] || {};
    out.soyaU = Object.keys(so);
    out.hide = Object.fromEntries(
      Object.entries(so)
        .filter(([, v]) => v && v.q === oid)
        .map(([t, v]) => [t, v.o]),
    );
    if (r.ph === 'se' && r.res?.[stg]) out.res = r.res[stg];
    if (r.tot && (r.ph === 'q' || r.ph === 'se')) out.tot = r.tot; // v20: jamoalar umumiy o'rni (telefon)
    // v16: seminar yakuni — telefon podiumi uchun jamoalar balli va MVP (bir marta hisoblanib, kv da saqlanadi)
    if (r.ended || r.ph === 'end') {
      let fin = await S.get('fin3_' + room, null);
      if (!fin) {
        // 06.10: «umumiy MVP» yo'q — proyektorda e'lon qilingan bosqich MVPlari (r.mvp) ko'rsatiladi
        const sc = roomScore(r, await logRows(S.db, r.room), cfg);
        fin = {
          t: sc.teams
            .filter(x => x.members > 0)
            .slice(0, 6)
            .map(x => ({ n: x.name, p: x.auto })),
          mv: sc.persons
            .filter(p => p.mvp > 0)
            .sort((a, b) => b.mvp - a.mvp || b.p - a.p)
            .map(p => ({ n: p.name, t: p.team, k: p.mvp })),
          // v20: shaxsiy natija serverdan (telefon xotirasidan emas): kalit -> [to'g'ri, javob berilgan, ball, prestij]
          ps: Object.fromEntries(
            sc.persons
              .slice(0, 80)
              .map(p => [
                p.key,
                [
                  Math.round(p.ok),
                  Object.values(p.st).reduce((a, x) => a + (x.e || 0), 0),
                  p.p,
                  Math.round(p.ok) * SEMXP.ok +
                    (p.mvp || 0) * SEMXP.mvp +
                    (sc.teams[0] && sc.teams[0].auto > 0 && p.team === sc.teams[0].name ? SEMXP.win : 0),
                ],
              ]),
          ),
        };
        await S.set('fin3_' + room, fin);
      }
      out.fin = fin;
    }
    if (r.ph === 'q' && r.duel?.s === stg && r.duel.cur) out.duel = r.duel.cur; // v15: DUEL — joriy raund juftligi
    if (rev && oid && oid === r.bonus) out.bonus = 1;
    if (!sid) out.kk = r.kicked || []; // umumiy (broadcast) holat: telefon o'zini tekshiradi
    if (sid && (r.kicked || []).includes(sid)) return { ...out, kicked: 1 };
    if (r.ph === 'q' && Q[oid]) {
      const L = langOf(b.lang);
      out.q = publicQuestion(Q[oid], L);
      if (Q[oid].g !== 'B') out.q.sec = Math.round(out.q.sec * TIME_X); // 23.10: telefondagi vaqt chizig'i muddat bilan bir xil
      out.q.left = r.pz ? r.pzLeft || 0 : Math.max(0, r.dl - now());
      if (rev) Object.assign(out.q, { c: Q[oid].c, iz: localize(Q[oid], L).iz });
    }
    const my = mine?.results?.[0];
    if (my) out.ex = my.ex || 0;
    if (my && my.a != null && oid) {
      out.my = { a: parse(my.a) };
      if (rev && r.ph === 'q') out.my.ok = my.ok;
    }
    return out;
  },

  async join(S, b) {
    const room = roomCode(b.room);
    if (room) {
      // tezlik-v6: xona, guruh sozlamasi, tgreq va Telegram tokeni — parallel (who() keshdan o'qiydi)
      const [{ results }] = await Promise.all([
        S.db
          .prepare(
            `SELECT k, v FROM kv WHERE k IN (?1, 'tgreq') OR k = 'cfg_' || (SELECT json_extract(v, '$.gr') FROM kv WHERE k = ?1)`,
          )
          .bind('rm_' + room)
          .all(),
        b.stok ? stokGet(S, b.stok) : null,
      ]);
      for (const k of ['rm_' + room, 'tgreq']) S.put(k, results.find(x => x.k === k)?.v);
      for (const x of results) if (x.k.startsWith('cfg_')) S.put(x.k, x.v);
    }
    const r = await getRoom(S, room);
    if (!isOpen(r)) return { err: 'room' };
    const s = await who(S, b, r, true);
    if (s.err) return s;
    const res = await S.db
      .prepare("INSERT OR IGNORE INTO log (ts, kind, room, sid, name, team, q) VALUES (?, 'join', ?, ?, ?, ?, '')")
      .bind(now(), r.room, s.sid, s.name, s.team)
      .run();
    if (!res.meta.changes) {
      // qayta qo'shilish: jamoa nomi o'zgargan bo'lsa yangilanadi
      // v15: yangi ism bilan qayta kirgan qurilma — eski (keshdagi) ism shu xonaning barcha qatorlarida almashtiriladi
      const [u, jr] = await S.db.batch([
          S.db
            .prepare('UPDATE log SET team = ?1, name = ?2 WHERE room = ?3 AND sid = ?4 AND (team <> ?1 OR name <> ?2)')
            .bind(s.team, s.name, r.room, s.sid),
          joinSql(S, r, s.sid),
        ]),
        j = jr.results[0];
      if (u.meta.changes) {
        // shtab delta oladi: 'ren' qatori (hisobda e'tiborga olinmaydi)
        await S.db
          .prepare("INSERT INTO log (ts, kind, room, sid, name, team, q) VALUES (?, 'ren', ?, ?, ?, ?, '')")
          .bind(now(), r.room, s.sid, s.name, s.team)
          .run();
        notify(S, r.room, 'join');
      }
      return { ok: 1, dup: 1, name: s.name, team: s.team, ex: j?.ex || 0, ...(tmpTeams(r) ? { tmp: 1 } : {}) };
    }
    // v15: bir odam — bitta: shu ism bilan boshqa qurilmadan kirgan bo'lsa, soni oshmaydi
    // tezlik-v6: «shu ism boshqa qurilmadan yo'q» tekshiruvi va sanoq — bitta so'rovda
    await S.db
      .prepare(
        "INSERT INTO kv (k, v) SELECT ?1, '1' WHERE NOT EXISTS (SELECT 1 FROM log WHERE kind = 'join' AND room = ?2 AND name = ?3 AND sid <> ?4) ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1",
      )
      .bind('rn_' + r.room, r.room, s.name, s.sid)
      .run();
    notify(S, r.room, 'join');
    if (b.stok) ev(S, { stok: b.stok }, 'seminar.joined', { is_rejoin: 0, group_code: r.gr }); // faqat Telegram talabasi (PIN/QR mehmonida tg yo'q)
    return { ok: 1, name: s.name, team: s.team, ex: 0, ...(tmpTeams(r) ? { tmp: 1 } : {}) }; // 22.10: tmp — xonaga xos jamoa, telefon profilga yozmaydi
  },

  async ans(S, b) {
    const room = roomCode(b.room),
      sid0 = cleanSid(b.sid);
    let pre;
    if (room && sid0 && !S.cache.has('rm_' + room)) {
      // tezlik-v6: xona holati va talabaning qo'shilish yozuvi — bitta batch (b.q quyida oid bilan tekshiriladi)
      const [kv, jr] = await S.db.batch([
        S.db.prepare('SELECT v FROM kv WHERE k = ?').bind('rm_' + room),
        joinSql(S, { room }, sid0, String(b.q || '')),
      ]);
      S.put('rm_' + room, kv.results[0]?.v);
      pre = jr.results[0] || null;
    }
    const r = await getRoom(S, room);
    if (!isOpen(r)) return { err: 'room' };
    const sid = sid0;
    if (!sid) return { err: 'sid' };
    if (!rateOk('s:' + sid, 60)) return { err: 'slow' };
    if ((r.kicked || []).includes(sid)) return { err: 'kicked' };
    if (r.lk) return { err: 'locked' };
    const oid = currentId(r);
    if (!oid || String(b.q || '') !== oid) return { err: 'closed' };

    const t = now();
    let val,
      ok = 0,
      ms = 0;
    if (r.ph === 'vote') {
      val = Number(b.v);
      if (!Number.isInteger(val) || val < 0 || val >= SUSPECTS) return { err: 'bad' };
    } else if (r.ph === 'q') {
      if (r.reveal) return { err: 'revealed' };
      if (r.pz) return { err: 'paused' };
      if (t > r.dl + GRACE) return { err: 'late' };
      // v33: 50/50 va maslahat — sem33 ses.help (log kind='help'); 50/50 bilan to'g'ri javob bali site/score.js da ×0,5
      val = normalizeAnswer(Q[oid], b.v);
      if (val === null) return { err: 'bad' };
      ok = okScore(Q[oid], val); // v15: juftlash — qisman (to'g'ri juftlar / 4)
      ms = Math.max(300, t - r.oa - (r.pacc || 0));
    } else return { err: 'closed' };

    // v9: ism va jamoa qo'shilish yozuvidan olinadi (so'rovdagi qiymatga ishonilmaydi)
    const s = pre !== undefined && r.room === room ? pre : await joinRow(S, r, sid, oid);
    if (!s) return { err: 'nojoin' };
    // v15: anti-cheat — 3 marta chiqqan javob bera olmaydi; 2-chiqishdan keyin shu savolga javob — xato
    if (s.ex >= EXIT_LOCK) return { err: 'cheat' };
    if (r.ph === 'q' && s.exq > 0 && s.ex >= 2) ok = 0;
    if (
      r.ph === 'q' &&
      r.duel?.cur?.on &&
      r.duel.s === STAGES[r.si] &&
      !r.duel.cur.on.includes(teamFn(await roomCfg(S, r))(s.team, s.name))
    )
      return { err: 'watch' }; // teamFn — hisobdagi jamoa nomi (ren, ro'yxat)   // 22.10: yarim final/final — faqat maydondagilar
    const res = await S.db
      .prepare(
        "INSERT OR IGNORE INTO log (ts, kind, room, sid, name, team, q, a, ms, ok) VALUES (?, 'ans', ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(t, r.room, sid, s.name, s.team, oid, JSON.stringify(val), ms, ok)
      .run();
    if (!res.meta.changes) return { ok: 1, dup: 1 };
    notify(S, r.room, 'ans');
    return { ok: 1 };
  },

  // v15: anti-cheat — savol ochiq turganda talaba ilovadan chiqdi (visibilitychange / blur / Telegram 'deactivated')
  async exit(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!isOpen(r)) return { err: 'room' };
    const sid = cleanSid(b.sid);
    if (!sid) return { err: 'sid' };
    if (!rateOk('s:' + sid, 60)) return { err: 'slow' };
    if ((r.kicked || []).includes(sid)) return { err: 'kicked' };
    const oid = currentId(r);
    if (r.ph !== 'q' || !oid || String(b.q || '') !== oid || revealed(r) || r.pz || r.lk) return { ok: 1, skip: 1 };
    const s = await joinRow(S, r, sid, oid);
    if (!s) return { err: 'nojoin' };
    const t = now();
    if (s.ex >= EXIT_LOCK || (s.lt && t - s.lt < 2500))
      return { ok: 1, n: s.ex, lock: s.ex >= EXIT_LOCK ? 1 : 0, dup: 1 }; // takroriy hodisa
    await S.db
      .prepare("INSERT INTO log (ts, kind, room, sid, name, team, q) VALUES (?, 'exit', ?, ?, ?, ?, ?)")
      .bind(t, r.room, sid, s.name, s.team, oid)
      .run();
    const n = s.ex + 1;
    if (n >= 2)
      await S.db
        .prepare("UPDATE log SET ok = 0 WHERE kind = 'ans' AND room = ? AND sid = ? AND q = ?")
        .bind(r.room, sid, oid)
        .run();
    if (n === EXIT_LOCK) await notifyCheat(S, r, s.name, teamFn(await roomCfg(S, r))(s.team, s.name));
    notify(S, r.room, 'ans');
    return { ok: 1, n, zero: n >= 2 ? 1 : 0, lock: n >= EXIT_LOCK ? 1 : 0 };
  },

  // v15: «SOYA maslahati» — jamoa sardori bosqichda bir marta: joriy savolning bitta noto'g'ri varianti jamoa uchun yashiriladi (−2)
  async soya(S, b) {
    {
      const rr = await S.get('rm_' + roomCode(b.room));
      if (rr?.fan && rr.fan !== 'jh') return { err: 'type' };
    }
    const room = roomCode(b.room),
      r = await getRoom(S, room);
    if (!isOpen(r)) return { err: 'room' };
    const sid = cleanSid(b.sid);
    if (!sid) return { err: 'sid' };
    if (!rateOk('s:' + sid, 60)) return { err: 'slow' };
    const oid = currentId(r),
      stg = STAGES[r.si];
    if (r.ph !== 'q' || !oid || String(b.q || '') !== oid || revealed(r) || r.pz || r.lk) return { err: 'closed' };
    const j = await joinRow(S, r, sid, oid);
    if (!j) return { err: 'nojoin' };
    if (j.ex >= EXIT_LOCK) return { err: 'cheat' };
    const team = teamFn(await roomCfg(S, r))(j.team, j.name);
    if (!r.cap?.[team] || SC.pkey(r.cap[team]) !== SC.pkey(j.name)) return { err: 'cap' };
    if (r.soya?.[stg]?.[team]) return { err: 'used' };
    const w = wrongOpts(Q[oid]);
    if (!w.length) return { err: 'type' };
    const o = w[Math.floor(Math.random() * w.length)];
    // xona yozuvini to'liq qayta yozmasdan (o'qituvchining bir vaqtdagi o'zgarishi yo'qolmasin) — faqat shu maydon, savol hali ochiq bo'lsa
    const path = '$.soya.' + stg + '."' + team.replace(/"/g, '') + '"';
    const u = await S.db
      .prepare(`UPDATE kv SET v = json_set(CASE WHEN json_type(v, '$.soya.${stg}') IS NULL THEN json_set(v, '$.soya', json_set(COALESCE(json_extract(v, '$.soya'), '{}'), '$.${stg}', json('{}'))) ELSE v END, ?1, json(?2))
      WHERE k = ?3 AND json_extract(v, '$.oid') = ?4 AND json_type(v, ?1) IS NULL`)
      .bind(path, JSON.stringify({ q: oid, o }), 'rm_' + room, oid)
      .run();
    S.cache.delete('rm_' + room);
    if (!u.meta.changes) return { err: 'used' };
    notify(S, room, 'state');
    return { ok: 1, o };
  },
};

// 22.10 (QARORLAR-REJIM-DUEL): Duel ishtirokchilari — bosqich boshidagi ball bo'yicha; 4 dan ko'p bo'lsa (Swiss) 1-raund tasodifiy juftlik uchun aralashtiriladi
function duelSeed(sc) {
  const L = sc.teams.filter(x => x.members > 0).map(x => x.name);
  return L.length > 4 ? shuf(L) : L;
}
// Swiss raundi — telefon va doska uchun: juftliklar (p), g'alabalar (wn), yarim final/finalda maydondagilar (on)
// on — yarim final/finalda maydondagilar; raund boshida saqlanadi (onk), keyin hisob ularni qayta hisoblamaydi (chetlatish tartibni o'zgartirsa ham)
function duelCur(D, x, d) {
  const on = x.ph !== 'sw' ? x.m.flatMap(m => [m.a, m.b]) : null;
  if (on) d.onk = { ...(d.onk || {}), [x.k]: (d.onk || {})[x.k] || on };
  return {
    sw: 1,
    k: x.k,
    ph: x.ph,
    nr: D.nr,
    ns: D.sw,
    p: x.m.map(m => [m.a, m.b]),
    wn: Object.fromEntries(D.st.map(s => [s.t, s.w])),
    ...(on ? { on: d.onk[x.k] } : {}),
  };
}

export const ADMIN_ROOM = {
  async 'ses.open'(S, b) {
    // yangi seminar: guruh + missiya + bosqichlar savollari
    // ma'ruza (20.10): b.lec — bir nechta guruh bitta xonada; xona guruhi «101-102-103», jamoalar = guruhlar, natija faqat ma'ruza hisobotida
    const lec = [...new Set((Array.isArray(b.lec) ? b.lec : []).map(String))].filter(isGroup).sort();
    if (Array.isArray(b.lec) && lec.length < 2) return { err: 'lec' };
    let g = lec.length ? lec.join('-') : String(b.gr),
      mid = String(b.mid);
    const ag =
      lec.length || !Array.isArray(b.ag)
        ? []
        : [
            ...new Set(
              b.ag
                .map(x =>
                  String(x || '')
                    .replace(/[<>·]/g, '')
                    .trim()
                    .slice(0, 12),
                )
                .filter(Boolean),
            ),
          ].slice(0, 12); // 22.10: akademik guruhlar
    if (Array.isArray(b.ag) && !Number(b.solo) && ag.length < 2) return { err: 'ag' };
    const AR = arenaOfMid(mid) || arenaOfGr(lec[0] || g),
      dh = !!AR; // 09.10 kech: arena fanlari (DHN, XOH, KH, FH)
    if ((lec.length ? isGroup(g) : !isGroup(g)) || !(dh || isMission(mid))) return { err: 'bad' };
    let stages = {},
      plan = null,
      sig = '',
      prev = '',
      tp = null,
      P = null;
    const own = ownerOf(b._au),
      fan = dh ? AR.id : 'jh';
    if (dh) {
      // DHN (09.10): tanlangan mavzulardan ⚡ Blits (a: 4 T/N + 6 variantli) va 📂 Vaziyat (b: kazuslar); dalil/SOYA/ovoz yo'q
      tp = [...new Set((Array.isArray(b.ts) ? b.ts : []).map(String).filter(t => AR.T[t]))].sort();
      if (!tp.length) tp = await openTopics(S, AR);
      mid = tp.length === 1 ? tp[0] : AR.p + 'mx';
    }
    if (dh && b.plan) {
      // v33: arena fani JH sxemasida — aniq reja [{k, n}] yoki 'auto' (Blits, Vaziyat, Juftlash, Duel, Tasnif, Atamalar yomg'iri)
      prev = await S.get('lp_' + g, '');
      P = isObjPlan(b.plan) ? normPlan(fan, b.plan) : arAuto(fan, tp, [prev]);
      ({ plan, stages, sig } = buildPlan(fan, mid, tp, P));
    } else if (dh) {
      const pool = Object.values(DQA).filter(q => q.fan === AR.id && tp.includes(q.m)),
        A = pool.filter(q => q.st.endsWith('a')),
        B = pool.filter(q => q.st.endsWith('b'));
      const na = Math.max(4, Math.min(20, Number(b.na) || 10)),
        tf = shuf(A.filter(q => q.typ === 'tf')).slice(0, Math.round(na * 0.4));
      stages.a = shuf(tf.concat(shuf(A.filter(q => q.typ !== 'tf')).slice(0, na - tf.length))).map(q => q.id);
      stages.b = shuf(B)
        .slice(0, Math.max(0, Math.min(6, b.nb ?? 3)))
        .map(q => q.id);
    } else if (isObjPlan(b.plan)) {
      // v33: konstruktor — bosqichlar tartibi va soni [{k:'J',n:1},{k:'a',n:8},…]; Verdikt doim oxirida
      prev = await S.get('lp_' + g, '');
      P = normPlan(fan, b.plan);
      ({ plan, stages, sig } = buildPlan(fan, mid, null, P, b.stages || {}, (await S.get('qhide')) || []));
    } else if (b.plan) {
      // v15: 'auto' — har seminar boshqacha reja (o'yin bosqichlari bilan); massiv — aniq reja
      prev = await S.get('lp_' + g, '');
      ({ plan, stages, sig } = makePlan(mid, [prev], Array.isArray(b.plan) ? b.plan : null, b.stages || {}));
    } else
      for (const st of STAGES) {
        const ids = (Array.isArray(b.stages?.[st]) ? b.stages[st] : [])
          .map(String)
          .filter(id => Q[id]?.st === mid + st);
        stages[st] = [...new Set(ids)].slice(0, 20);
      }
    if (Object.values(stages).flat().length < 3) return { err: 'list' };

    // v10: yopilmay qolgan xonalar avval yakunlanadi (arxiv + liga), keyin 36 soatdan eskilari tozalanadi
    // 06.10: shu guruhda ochiq qolgan oldingi xona (masalan, qayta ochilgan seminar) — yopiladi (javob bo'lsa arxiv + liga + prestij)
    const prevR = await S.get('or_' + g);
    if (prevR) {
      const pr = await S.get('rm_' + prevR);
      if (pr && !pr.ended) await endNow(S, pr);
    }
    await liveCloseGr(S, g); // 12.11 28-poll: bir guruh — bitta faollik; ochiq jonli o'yin natijasi saqlanib yopiladi
    await closeStale(S);
    const { results } = await S.db.prepare("SELECT k, v FROM kv WHERE k >= 'rm_' AND k < 'rm_\uffff'").all();
    const old = results
      .filter(x => {
        try {
          return now() - (JSON.parse(x.v).t || 0) > KEEP;
        } catch {
          return true;
        }
      })
      .map(x => x.k.slice(3));
    if (old.length)
      await S.db.batch(
        old.flatMap(c => [
          ...['rm_' + c, 'rn_' + c].map(k => S.db.prepare('DELETE FROM kv WHERE k = ?').bind(k)),
          S.db.prepare('DELETE FROM kv WHERE k >= ? AND k < ?').bind('pq_' + c + '_', 'pq_' + c + '_\uffff'),
        ]),
      );

    if (lec.length) await S.set('cfg_' + g, { teams: lec, open: [], lec }); // ro'yxatsiz: hamma tasdiqsiz kiradi
    // Missiyaning 1-dalili guruhga ochiladi (DHN — dalil yo'q)
    const cfg = await groupCfg(S, g);
    if (!dh && !cfg.open.includes('ev:' + mid + 'e1')) {
      cfg.open.push('ev:' + mid + 'e1');
      await S.set('cfg_' + g, cfg);
    }

    let room;
    do {
      room = rnd(5);
    } while (await S.get('rm_' + room));
    const bonus = pickBonus(stages);
    const odk = Number(b.od) && !dh ? rnd(24, 'abcdefghijklmnopqrstuvwxyz0123456789') : ''; // 30.10: ochiq dars — doskada dars ekranlari (doyse.uz/od), kalit faqat ustoz pulti va doskaga
    await saveRoom(S, {
      room,
      gr: g,
      mid,
      stages,
      ...(lec.length ? { lec } : {}),
      ...(!lec.length && cfg.masof === true ? { masof: 1 } : Number(b.solo) ? { solo: 1 } : {}),
      ...(ag.length ? { ag } : {}),
      ...(dh ? { fan: AR.id, tp } : {}),
      ...(plan ? { plan, psig: sig, prev } : {}),
      ...(odk ? { odk, ods: 1, mus: 0 } : {}),
      ...(own ? { by: own } : {}),
      ...(Number(b.drv) ? { drv: 1 } : {}),
      ...(P?.find?.(x => x.k === 'B')?.sec ? { bsec: P.find(x => x.k === 'B').sec } : {}),
      si: 0,
      ph: 'lobby',
      idx: -1,
      reveal: 0,
      pz: 0,
      lk: 0,
      pacc: 0,
      oa: 0,
      dl: 0,
      pct: 0,
      ne: '',
      ended: 0,
      kicked: [],
      void: [],
      res: {},
      ttl: 'Doyse · ' + room,
      c: now(),
      t: now(),
      shown: {},
      bonus,
      cap: {},
      capSi: -1,
      soya: Object.fromEntries(STAGES.map(s => [s, {}])),
      buys: [],
      mvp: {},
    });
    await S.set('or_' + g, room);
    if (odk) await S.set('odr_' + odk, room);
    for (const x of lec) await S.set('orl_' + x, room); // ma'ruza — har guruh ustozining pultida «Jonli» kartasi (pn.today)
    if (plan) await S.set('lp_' + g, sig);
    if (P && own) await S.set('lp33_' + own + '_' + fan, P); // v33: «1 bosishda seminar» — oxirgi reja
    const quiet = !!odk && !!Number(b.quiet); // 30.10: ochiq dars sinovi — talabalarga bot xabari yuborilmaydi
    if (!quiet && !(cfg.masof === true && !lec.length)) await notifyLive(S, g, room, mid); // masofaviy: talabalarga bot xabari yo'q (egasi 21.10)
    if (!quiet && !lec.length && cfg.masof === true) await postMasof(S, g, room, mid); // masofaviy: guruh chatiga «▶️ Darsga kirish» + oddiy havola
    return {
      ok: 1,
      room,
      mid,
      open: cfg.open,
      stages,
      ...(dh ? { fan: AR.id, tp } : {}),
      ...(plan ? { plan } : {}),
      ...(P ? { est: estMin(fan, P) } : {}),
    };
  },

  // v15: «🎲 Boshqa reja» — lobbida rejani qayta tanlash (oxirgi seminar va joriy rejadan farqli)
  async 'ses.plan'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    if (r.ended || r.ph !== 'lobby') return { err: 'ph' };
    const fan = r.fan || 'jh',
      P = isObjPlan(b.plan)
        ? normPlan(fan, b.plan)
        : r.fan && r.fan !== 'jh'
          ? arAuto(fan, r.tp || [], [r.prev || '', r.psig || ''])
          : null; // v33: konstruktor rejasi / arena «Avto»
    const p = P
      ? buildPlan(fan, r.mid, r.tp || [], P)
      : makePlan(r.mid, [r.prev || '', r.psig || ''], Array.isArray(b.plan) ? b.plan : null);
    if (!Object.values(p.stages).flat().length) return { err: 'list' };
    Object.assign(r, {
      plan: p.plan,
      stages: p.stages,
      psig: p.sig,
      bonus: pickBonus(p.stages),
      duel: null,
      t: now(),
      bsec: P?.find?.(x => x.k === 'B')?.sec || r.bsec,
    });
    await saveRoom(S, r);
    await S.set('lp_' + r.gr, p.sig);
    notify(S, r.room, 'state');
    return { ok: 1, plan: p.plan, stages: p.stages };
  },

  // O'qituvchi holatni o'zgartiradi: bosqich/savol, pauza, qulf, javobni ochish, natija
  async 'ses.push'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    if (r.ended) return { err: 'ended' };
    if (!r.c) r.c = r.t || now();
    const t = now(),
      ph = String(b.ph || r.ph);
    if (!['lobby', 'q', 'se', 'vote', 've', 'end'].includes(ph)) return { err: 'ph' };
    if (r.fan && r.fan !== 'jh' && (ph === 'vote' || ph === 've')) return { err: 'ph' }; // DHN: «SOYA kim?» ovozi yo'q
    const si = b.si ?? r.si,
      idx = b.idx ?? r.idx,
      list = r.stages[STAGES[si]] || [];
    if (!Number.isInteger(si) || si < 0 || si >= STAGES.length) return { err: 'si' };
    if (!Number.isInteger(idx) || idx < -1 || idx >= Math.max(1, list.length)) return { err: 'idx' };
    const left = b.left == null ? null : Math.max(0, Math.min(600000, Number(b.left) || 0));

    const toSe = ph === 'se' && (r.ph !== 'se' || si !== r.si || !r.res?.[STAGES[si]]?.t);
    if (ph !== r.ph || si !== r.si || idx !== r.idx) {
      // yangi savol/bosqich
      Object.assign(r, { ph, si, idx, reveal: 0, pz: 0, pacc: 0, oa: t });
      const q = ph === 'q' && idx >= 0 ? Q[list[idx]] : null;
      r.dl =
        t +
        (left ??
          (q
            ? Math.round((q.g === 'B' && r.bsec ? r.bsec : q.sec || 60) * 1000 * (q.g === 'B' ? 1 : TIME_X * tk(q))) +
              (idx === 0 ? 6000 : 0)
            : 0)); // 13.10: Bo'ron — ustoz belgilagan soniya   // v20: bosqich 1-savoli — telefonda ochilish (6 s)
      if (q) {
        r.shown = r.shown || {};
        if (!r.shown[q.id]) r.shown[q.id] = t;
      }
      if (!r.soya) r.soya = Object.fromEntries(STAGES.map(s => [s, {}]));
      // v15: har bosqich boshida jamoa sardorlari almashadi (a'zolar qo'shilish tartibida)
      // 22.10: arena fanlarida (DHN) ham Duel juftligi kerak — sardor/SOYA esa faqat JH da
      if (ph === 'q' && r.capSi !== si && (!r.fan || r.plan?.[STAGES[si]] === 'D')) {
        const { results } = await S.db
          .prepare("SELECT kind, sid, name, team, ts FROM log WHERE room = ? AND kind = 'join' ORDER BY id")
          .bind(r.room)
          .all();
        const sc = roomScore(r, results, await roomCfg(S, r));
        if (!r.fan) r.cap = SC.captains(sc.persons, si); // DHN: sardor yo'q
        r.capSi = si;
        // v15: DUEL — jamoalar bosqich boshidagi ball bo'yicha tartiblanadi: 1–2, 3–4, final
        if (r.plan?.[STAGES[si]] === 'D' && r.duel?.s !== STAGES[si]) r.duel = { s: STAGES[si], seed: duelSeed(sc) };
      }
      // v15: DUEL — har raund boshida (3 savoldan) joriy juftlik hisoblanadi: telefon «qaysi raund, qaysi jamoalar» ni ko'radi
      if (
        ph === 'q' &&
        idx >= 0 &&
        r.plan?.[STAGES[si]] === 'D' &&
        r.duel?.s === STAGES[si] &&
        (idx % 3 === 0 || !r.duel.cur || r.duel.cur.k !== Math.floor(idx / 3))
      ) {
        const sc = roomScore(r, await logRows(S.db, r.room), await roomCfg(S, r));
        // bosqich boshida jamoalar hali qo'shilmagan bo'lsa — tartib raund boshida qayta olinadi (1-raund tugaguncha)
        if ((r.duel.seed || []).length < 2 && idx < 3) r.duel.seed = duelSeed(sc);
        const D = SC.duelX(sc, list, r.duel.seed || [], idx, isInd(r)),
          x = D.r[Math.floor(idx / 3)];
        r.duel.cur = !x
          ? null
          : x.m
            ? duelCur(D, x, r.duel) // 22.10: Swiss — barcha juftliklar; yarim final/finalda o'ynamaydiganlar tomosha qiladi (on)
            : {
                k: x.k,
                a: x.a.t,
                b: x.b.t,
                fin: x.k === 2 && (r.duel.seed || []).length > 2 ? 1 : 0,
                two: (r.duel.seed || []).length === 2 ? 1 : 0,
              };
      }
    } else if (left != null && !Number(b.pz)) r.dl = t + left;

    if (b.lk != null) r.lk = Number(b.lk) ? 1 : 0;
    const pz = Number(b.pz) ? 1 : 0;
    if (pz && !r.pz) Object.assign(r, { pzAt: t, pzLeft: Math.max(0, r.dl - t) }); // pauza boshlandi
    if (!pz && r.pz) {
      r.pacc = (r.pacc || 0) + t - (r.pzAt || t);
      if (left == null) r.dl = t + (r.pzLeft || 0);
    } // davom
    r.pz = pz;
    if (Number(b.reveal) && !r.reveal) Object.assign(r, { reveal: 1, ra: t });
    if (Array.isArray(b.void)) {
      const all = new Set(Object.values(r.stages).flat());
      r.void = [...new Set(b.void.map(String).filter(id => all.has(id)))];
    }
    // v15: bosqich natijasi serverda: guruh % (to'g'ri ÷ javob), har jamoa % va dalili (chegara 50/60/70), MVP.
    // O'qituvchining pct/ne qiymatlari endi e'tiborga olinmaydi.
    if (toSe || (r.ph === 'se' && Number(b.recalc))) await stageClose(S, r);
    r.t = t;
    await saveRoom(S, r);
    notify(S, r.room, 'state');
    return { ok: 1, open: r.oid, dl: r.dl, sv: t, ...(r.ph === 'se' ? { res: r.res?.[STAGES[r.si]] || null } : {}) };
  },

  // v15: dalilni jamoaga majburan ochish (team '*' — hamma jamoaga) yoki sotib olish (from — sotuvchi jamoa: −5 / +5)
  async 'ses.unlock'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    const s = STAGES.includes(b.stg) ? b.stg : STAGES[r.si];
    const x = await stageUnlock(S, r, s, String(b.team || ''), b.from ? String(b.from) : '');
    if (x.err) return x;
    r.t = now();
    await saveRoom(S, r);
    notify(S, r.room, 'state');
    return { ok: 1, res: x.res, buys: r.buys || [] };
  },
  'ses.buy': (S, b) => (b.from ? ADMIN_ROOM['ses.unlock'](S, b) : { err: 'seller' }),

  async 'ses.data'(S, b) {
    // since>0: faqat yangi qatorlar (delta)
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    const since = Math.max(0, Number(b.since) || 0),
      kicked = r.kicked || [];
    const d = await roomRows(S.db, r.room, since),
      keep = x => !kicked.includes(x.sid);
    const cfg = await roomCfg(S, r),
      tf = teamFn(cfg),
      map = x => {
        const t = tf(x.team, x.name);
        if (t && t !== x.team) x.team = t;
        return x;
      };
    return {
      ok: 1,
      delta: since ? 1 : 0,
      last: d.last,
      students: d.students.filter(keep).map(map),
      answers: d.answers.filter(keep).map(map),
      exits: d.exits.filter(keep).map(map),
      ren: d.ren.filter(keep).map(map),
      kicked, // v15: ren — qayta kirishda ism/jamoa o'zgardi
      pend: await pendList(S, r.room), // 05.10: kirish so'rovlari (ustoz tasdig'i)
      room: {
        ph: r.ph,
        si: r.si,
        idx: r.idx,
        reveal: revealed(r),
        pz: r.pz,
        lk: r.lk,
        ended: r.ended,
        stages: r.stages,
        gr: r.gr,
        mid: r.mid,
        ...(r.fan ? { fan: r.fan, tp: r.tp || [] } : {}),
        dl: r.dl,
        pzLeft: r.pzLeft || 0,
        pct: r.pct || 0,
        ne: r.ne || '',
        sv: now(),
        // v15: ball hisobi uchun (site/score.js): savol ochilgan vaqtlar, bonus, SOYA, sotib olish, MVP, sardorlar, bosqich natijalari
        shown: r.shown || {},
        bonus: r.bonus || '',
        soya: r.soya || {},
        buys: r.buys || [],
        mvp: r.mvp || {},
        cap: r.cap || {},
        res: r.res || {},
        plan: r.plan || null,
        duel: r.duel || null,
        ...(isInd(r) ? { ind: 1 } : {}),
        teams: cfg.teams,
        evT: evTMap(cfg),
      },
    };
  },

  // 05.10: «ustoz tasdig'i» — ro'yxatda yo'q talabani jamoaga qo'shish (add — guruh ro'yxatiga ham yoziladi, keyingi safar avtomatik)
  async 'ses.approve'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    const sid = cleanSid(b.sid),
      pk = pendKey(r.room, sid),
      p = sid ? await S.get(pk) : null;
    if (!p) return { err: 'nf' };
    const cfg = await groupCfg(S, r.gr),
      team = resolveTeam(cfg, String(b.team || p.team || '')) || (tmpTeams(r) ? (cfg.teams || [])[0] || '' : '');
    if (!team) return { err: 'team' }; // 22.10: xonaga xos jamoada ro'yxatga 1-jamoa bilan
    let x = { name: p.name, team };
    const toGroup = b.add == null || Number(b.add);
    if (toGroup) {
      x = await rosterAddOne(S, r.gr, p.name, team);
      if (x.err) return x;
    }
    if (toGroup && p.tg) {
      // v32: «Guruhga qo'shish» — doimiy a'zo (a'zolik + jamoa); aks holda faqat shu seminarga (mehmon)
      const { getUser } = await import('./tg.mjs'),
        { joinGroup } = await import('./fan.mjs'),
        u = await getUser(S, p.tg);
      if (u) {
        const j = await joinGroup(S, u, r.gr, { force: 1, team: x.team });
        await S.db.prepare('UPDATE tg_user SET gr = ? WHERE tg = ? AND pk = ?').bind(r.gr, u.tg, j.m.pk).run();
      }
    }
    Object.assign(p, { st: 'ok', team: x.team, name: x.name, at: now() });
    await S.set(pk, p);
    notify(S, r.room, 'state'); // talaba telefoni darhol qayta qo'shiladi, shtab — yangi ro'yxat
    return { ok: 1, name: x.name, team: x.team, added: x.n ? 1 : 0, n: x.n, text: x.text };
  },
  async 'ses.reject'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    const sid = cleanSid(b.sid),
      pk = pendKey(r.room, sid),
      p = sid ? await S.get(pk) : null;
    if (!p) return { err: 'nf' };
    Object.assign(p, { st: 'no', at: now() });
    await S.set(pk, p);
    notify(S, r.room, 'state');
    return { ok: 1 };
  },

  async 'ses.kick'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    const sid = String(b.sid || '');
    r.kicked = r.kicked || [];
    if (sid && !r.kicked.includes(sid) && r.kicked.length < 200) r.kicked.push(sid);
    await saveRoom(S, r);
    notify(S, r.room, 'state');
    return { ok: 1 };
  },

  async 'ses.unkick'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    r.kicked = (r.kicked || []).filter(x => x !== String(b.sid || ''));
    await saveRoom(S, r);
    notify(S, r.room, 'state');
    return { ok: 1, kicked: r.kicked };
  },

  async 'ses.end'(S, b) {
    const r = await getRoom(S, roomCode(b.room));
    if (!r) return { err: 'room' };
    if (Array.isArray(b.void)) {
      const all = new Set(Object.values(r.stages).flat());
      r.void = [...new Set(b.void.map(String).filter(id => all.has(id)))];
    }
    if (!r.ended) Object.assign(r, { ended: 1, ph: 'end', reveal: 1, t: now() });
    await saveRoom(S, r);
    if ((await S.get('or_' + r.gr)) === r.room) await S.del('or_' + r.gr);
    notify(S, r.room, 'state');
    // v10: natija serverda arxivlanadi (qayta chaqirilsa yangilanadi); Telegram xabarlari faqat birinchi marta
    const rec = await finalizeRoom(S, r);
    if (r.lec) {
      if (!r.ntf) {
        r.ntf = 1;
        await saveRoom(S, r);
        await semReportSend(S, rec);
      }
      return { ok: 1, rec };
    } // ma'ruza: faqat hisobot — jurnal, liga, prestij, vazifaga tegilmaydi
    // 06.10 (o'qituvchi): liga — avtomatik (qayta yakunlansa farq bilan yangilanadi); seminar prestiji — har talabaga
    let sx = {};
    if (r.fan && r.fan !== 'jh') {
      try {
        await dhnSeminarEnd(S, rec);
      } catch (e) {
        console.error('dhnSemEnd', e?.stack || e);
      }
    } // DHN: liga/prestij yo'q — mavzu statistikasi va xatolar jildi
    else {
      if (rec.studs.some(s => String(s.ok).includes('1'))) await addRecordToLiga(S, rec, null, rec.liga || 'auto');
      sx = await applySemXp(S, rec);
    }
    if (!r.ntf) {
      r.ntf = 1;
      await saveRoom(S, r);
      await notifySeminar(S, rec, sx);
    }
    try {
      await onSeminarEnd(S, rec, r);
    } catch (e) {
      console.error('hw', e?.stack || e);
    } // v16: uyga vazifa
    return { ok: 1, rec };
  },
};

// v9: Durable Object uchun — xona mavjud va ochiqmi
export async function roomExists(S, code) {
  const r = await getRoom(S, roomCode(code));
  return isOpen(r) ? r : null;
}
export { roomCode, revealed, GRACE, isOpen };
