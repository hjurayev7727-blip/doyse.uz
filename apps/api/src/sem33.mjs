import { contestNudge } from './center.mjs';
// Doyse v33 — S2: seminar serveri (docs/QARORLAR-v33.md «Qo'shimcha 8-poll», «Doska + yangi g'oyalar»; API — docs/API-v33-S2.md).
//   1) Seminar konstruktori: aniq reja [{k, n}] — bosqichlar tartibi va har bosqich savollar soni; 3 shablon (Klassik, O'yinli, Tezkor) + «Avto»;
//      «Mening rejalarim» (kv spl_<egasi>, ≤ 20) va oxirgi reja (kv lp33_<egasi>_<fan> — «1 bosishda seminar»).
//      Bosqich o'rinlari o'zgarmagan: a b c d z (ball, dalil chegarasi — o'rin bo'yicha, site/score.js). JH: ⚖️ Verdikt doim oxirgi (z), yana ≤ 4 bosqich.
//      Arena fanlari (DHN va b.): ≤ 5 bosqich, yakuniy bosqich yo'q.
//   2) Arena fanlari JH sxemasida: ⚡ Blits (a), 📂 Vaziyat (b), 🔗 Juftlash (J), ⚔️ Duel (D), 🗂 Tasnif (T), ☄️ Atamalar yomg'iri (Y).
//      J/T/Y — kartochkalardan (A.K: atama f, ta'rif b) modul yuklanishida yasaladi va QA ga SANALMAYDIGAN xossa sifatida qo'shiladi:
//      QA[id] (xona, javob, ball, arxiv) ishlaydi, bank.all / classicIds esa ularni ko'rmaydi (bank hajmi o'smaydi).
//   3) Server boshqaradigan seminar: ses.cmd (pult) — buyruq RoomHub ichida navbat bilan bajariladi; muddat → javob ochilishi → 6 s → keyingi savol
//      DO alarm bilan (telefon ekrani o'chsa ham seminar davom etadi). Holat o'zgarishi — ADMIN_ROOM['ses.push'] orqali (ball qoidalari o'sha).
//   4) Pult: javob bermaganlar, ilovadan chiqqanlar, «👀 Ustoz kuzatyapti», ovoz/musiqa; doska holati (faqat ko'rsatish);
//      dars hisoboti (bot DM, panel), zaif mavzular xaritasi (mavzu × guruh), talabaga 1 bosishda maqtov/eslatma.
import '../../web/site/score.js';
import { now, rnd, sha, strML, dayTK, cleanSid } from './util.mjs';
import { QA, DQA, STAGES, MNOM, GROUPS, SYS_GRS, publicQuestion, mnomOf, TIME_X } from './game.mjs';
import { gameIds, tasnifSets, shuf, rng } from './gameq.mjs';
import { OD_UNTIL } from './ochiq_dars.mjs';
import { ARENAS, arenaOfFan, arenaOfGr } from './arena.mjs';
import { groupCfg, roomCfg, isInd } from './group.mjs';
import { simKey } from './names.mjs';
import { ADMIN_ROOM, PUBLIC_ROOM, roomCode, revealed, currentId, notify, GRACE, isOpen } from './room.mjs';
import { buildRecord, loadRecord, archId, logRows, roomScore, teamFn } from './results.mjs';
import { groupTeachers } from './tg.mjs';
import { capTake } from './engage.mjs';
import { quietTK } from './xabarcap.mjs';
import { enqueue } from './outbox.mjs';
import { whoAuth } from './premium.mjs';
import { useHelp } from './v33.mjs';
import { MANBA } from './manba_data.mjs';
import { JK } from './jk_data.mjs';

const SC = globalThis.SEMSCORE;
export const ADV = 6000; // javob ochilgach keyingi savolgacha (shtab autoSecsFor bilan bir xil — 6 s)
export const EARLY = 4000; // hamma javob bergan bo'lsa — savol ochilganidan 4 s o'tib javob ochiladi (shtab autoRevealCheck)
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
export const ownerOf = au => (au?.admin ? '*' : String(au?.t || ''));
const hasBot = S => !!(S.env?.BOT_TOKEN && S.env?.OUTBOX);
const hub = (S, room) => (S.env?.HUB ? S.env.HUB.get(S.env.HUB.idFromName(room)) : null);

// ================= 2) arena kartochkalaridan seminar elementlari =================
// Uzun ta'rif — birinchi gap (40…n belgi) yoki so'z chegarasida qisqartiriladi (juftlash variantlari, izoh)
function cut(s, n = 130) {
  s = String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= n) return s;
  const re = /[.;:](?=\s)/g;
  let m;
  while ((m = re.exec(s)) && m.index <= n) if (m.index >= 40) return s.slice(0, m.index);
  const i = s.lastIndexOf(' ', n);
  return s.slice(0, i > 40 ? i : n) + '…';
}
const hide = q => Object.defineProperty(QA, q.id, { value: q, enumerable: false, configurable: true, writable: true });
// Tasnif savatlari: mavzular ketma-ket uchtadan (d01–d03, d04–d06, …); oxirgi yolg'iz mavzu oldingi guruhga qo'shiladi
const blocks = A => {
  const L = A.TOPICS,
    out = [];
  for (let i = 0; i < L.length; i += 3) out.push(L.slice(i, i + 3));
  if (out.length > 1 && out[out.length - 1].length === 1) out[out.length - 2].push(...out.pop());
  return out;
};
export const GEN = {}; // fan → { Y: [id], T: [id], J: [id] }
for (const A of ARENAS) {
  const K = A.K || [],
    byT = {},
    G = (GEN[A.id] = { Y: [], T: [], J: [] });
  K.forEach((c, i) => {
    (byT[c.t] = byT[c.t] || []).push(i);
  });
  const blk = Object.fromEntries(blocks(A).flatMap(b => b.map(t => [t, b])));
  K.forEach((c, i) => {
    // ☄️ Atamalar yomg'iri: ta'rif ko'rsatiladi — 4 atamadan to'g'risi (chalg'ituvchilar — avval shu mavzudan)
    const same = shuf(
      (byT[c.t] || []).filter(j => j !== i),
      rng('ys' + A.id + i),
    );
    const wrong = same
      .concat(
        shuf(
          K.map((_, j) => j).filter(j => j !== i && !same.includes(j)),
          rng('yo' + A.id + i),
        ),
      )
      .slice(0, 3);
    if (wrong.length === 3) {
      const o = shuf([i, ...wrong], rng('y' + A.id + i)),
        id = A.idp + 'y.' + i;
      hide({
        id,
        fan: A.id,
        m: c.t,
        st: c.t + 'Y',
        g: 'Y',
        typ: 'mc',
        ttl: 'Atamani toping',
        t: c.b,
        o: o.map(j => K[j].f),
        c: o.indexOf(i),
        sec: 15,
        iz: c.f + ' — ' + cut(c.b, 220),
        sx: c.s,
      });
      G.Y.push(id);
    }
    // 🗂 Tasnif: atama → qaysi mavzuga tegishli (2–4 mavzu savati)
    const bk = blk[c.t] || [];
    if (bk.length >= 2) {
      const id = A.idp + 't.' + i;
      hide({
        id,
        fan: A.id,
        m: c.t,
        st: c.t + 'T',
        g: 'T',
        typ: 'mc',
        ttl: 'Qaysi mavzuga tegishli?',
        t: c.f,
        o: bk.map(t => A.T[t]),
        c: bk.indexOf(c.t),
        sec: 15,
        iz: c.f + ' — «' + A.T[c.t] + '» mavzusi: ' + cut(c.b, 160),
        sx: c.s,
      });
      G.T.push(id);
    }
  });
  // 🔗 Juftlash: mavzu kartochkalari to'rttadan (yetmasa — shu mavzu boshidan, keyin qo'shni mavzulardan)
  A.TOPICS.forEach((t, ti) => {
    const own = byT[t] || [];
    if (!own.length) return;
    const nb = A.TOPICS.slice(ti + 1)
      .concat(A.TOPICS.slice(0, ti).reverse())
      .flatMap(x => byT[x] || []);
    for (let k = 0; k < Math.ceil(own.length / 4); k++) {
      const L = own
        .slice(4 * k, 4 * k + 4)
        .concat(own, nb)
        .filter((x, j, a) => a.indexOf(x) === j)
        .slice(0, 4);
      if (L.length < 4) continue;
      const id = A.idp + 'j.' + t + '.' + k,
        p = shuf([0, 1, 2, 3], rng(id));
      hide({
        id,
        fan: A.id,
        m: t,
        st: t + 'J',
        g: 'J',
        typ: 'pair',
        t: 'Atamani ta’rifi bilan juftlang',
        l: L.map(j => K[j].f),
        o: p.map(x => cut(K[L[x]].b)),
        c: L.map((_, x) => p.indexOf(x)),
        sec: 60,
        iz: L.map(j => K[j].f + ' — ' + cut(K[j].b, 90)).join(' · '),
        sx: K[L[0]].s,
      });
      G.J.push(id);
    }
  });
}

// ================= 1) konstruktor: turlar, chegaralar, shablonlar =================
// [belgi, nom, birlik], chegaralar [min, max, standart]
export const KMETA = {
  jh: {
    Q: ['🎯', 'Quiz', 'savol (har mavzudan)'],
    M: ['🧩', 'Moslashtirish', 'to‘plam (4 juft)'],
    N: ['🕵️', 'NurPay bobi', 'savol'],
    a: ['⚡', 'Blits', 'savol'],
    b: ['📋', 'Brifing', 'savol'],
    c: ['🔬', 'Ekspertiza', 'kazus'],
    d: ['🗃', 'Kartoteka', 'karta'],
    T: ['🗂', 'Tasnif', 'kartochka'],
    J: ['🔗', 'Juftlash', 'to‘plam'],
    B: ['🌪️', 'Bo‘ron', 'savol'],
    D: ['⚔️', 'Duel', 'savol'],
    z: ['⚖️', 'Verdikt', 'kazus'],
  },
  ar: {
    Q: ['🎯', 'Quiz', 'savol'],
    a: ['⚡', 'Blits', 'savol'],
    b: ['📂', 'Vaziyat', 'vaziyat'],
    J: ['🔗', 'Juftlash', 'to‘plam (4 juft)'],
    D: ['⚔️', 'Duel', 'savol'],
    T: ['🗂', 'Tasnif', 'kartochka'],
    Y: ['☄️', 'Atamalar yomg‘iri', 'atama'],
  },
};
export const LIM = {
  jh: {
    Q: [10, 60, 10],
    M: [1, 3, 1],
    N: [4, 10, 8],
    a: [1, 10, 8],
    b: [1, 8, 6],
    c: [1, 8, 4],
    d: [1, 8, 4],
    z: [1, 4, 2],
    T: [2, 12, 6],
    J: [1, 5, 2],
    B: [5, 30, 12],
    D: [3, 15, 15],
  },
  ar: { Q: [5, 30, 10], a: [4, 20, 10], b: [1, 6, 3], J: [1, 4, 2], D: [3, 15, 15], T: [3, 12, 6], Y: [4, 30, 10] },
};
// Bitta element uchun o'rtacha vaqt (s, anti-cheat 0,8 bilan; o'yin elementlari qisqartirilmaydi) — taxminiy davomiylik uchun
// estMin: element vaqtlari ×TIME_X (23.10)
const SEC0 = {
  jh: { Q: 35, M: 60, N: 32, a: 24, b: 48, c: 57, d: 32, z: 79, T: 15, J: 60, B: 10, D: 20 },
  ar: { Q: 25, a: 23, b: 32, J: 60, D: 23, T: 15, Y: 15 },
};
const SEC = Object.fromEntries(
  Object.entries(SEC0).map(([f, o]) => [
    f,
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'B' ? v : Math.round(v * TIME_X)])),
  ]),
);
const pe = p => Object.values(p.st || {}).reduce((t, x) => t + (x.e || 0), 0); // talabaga tushgan savollar soni
// 13.11 4-poll: doska yakuni — guruh aniqligi, ilovadan chiqqanlar soni, eng qiyin 3 savol (kamida 2 javob berilgan)
async function endStats(S, r, sc) {
  const ok = sc.persons.reduce((t, p) => t + (p.ok || 0), 0),
    e = sc.persons.reduce((t, p) => t + pe(p), 0);
  const { results } = await S.db
    .prepare(
      "SELECT q, AVG(ok) p, COUNT(*) n FROM log WHERE kind = 'ans' AND room = ? GROUP BY q HAVING n > 1 ORDER BY p, q LIMIT 3",
    )
    .bind(r.room)
    .all();
  return {
    acc: e ? Math.round((100 * ok) / e) : 0,
    exn: sc.persons.filter(p => p.ex).length,
    hard: results.filter(z => QA[z.q]).map(z => ({ q: publicQuestion(QA[z.q]).t, p: Math.round(z.p * 100) })),
  };
}
const pms = p => Object.values(p.st || {}).reduce((t, x) => t + (x.ms || 0), 0); // 13.10: teng ballda — kam vaqt yuqorida
export const fkOf = fan => (!fan || fan === 'jh' ? 'jh' : 'ar');
export const estMin = (fan, P) =>
  Math.max(
    1,
    Math.round(
      (P.reduce(
        (s, x) => s + x.n * (x.k === 'Q' ? x.ts?.length || 1 : 1) * ((SEC[fkOf(fan)][x.k] || 30) + ADV / 1000 + 2),
        0,
      ) +
        P.length * 40) /
        60,
    ),
  );
const TPL = {
  jh: [
    {
      id: 'klassik',
      n: 'Klassik',
      plan: [
        { k: 'Q', n: 10 },
        { k: 'b', n: 6 },
        { k: 'c', n: 4 },
        { k: 'd', n: 4 },
        { k: 'z', n: 2 },
      ],
    }, // 13.10: Quiz — doim 1-band
    {
      id: 'oyinli',
      n: 'O‘yinli',
      plan: [
        { k: 'Q', n: 10 },
        { k: 'J', n: 1 },
        { k: 'D', n: 15 },
        { k: 'z', n: 1 },
      ],
    },
    {
      id: 'tezkor',
      n: 'Tezkor',
      plan: [
        { k: 'Q', n: 10 },
        { k: 'D', n: 9 },
        { k: 'z', n: 1 },
      ],
    },
    {
      id: 'quizduel',
      n: 'Quiz + Duel',
      plan: [
        { k: 'Q', n: 10 },
        { k: 'D', n: 15 },
      ],
    },
  ], // 22.10 (2-poll): ma'ruza uchun
  ar: [
    {
      id: 'klassik',
      n: 'Klassik',
      plan: [
        { k: 'a', n: 10 },
        { k: 'b', n: 3 },
        { k: 'J', n: 2 },
        { k: 'T', n: 6 },
      ],
    },
    {
      id: 'oyinli',
      n: 'O‘yinli',
      plan: [
        { k: 'Y', n: 10 },
        { k: 'J', n: 2 },
        { k: 'T', n: 6 },
        { k: 'D', n: 15 },
        { k: 'b', n: 2 },
      ],
    },
    {
      id: 'tezkor',
      n: 'Tezkor',
      plan: [
        { k: 'a', n: 10 },
        { k: 'Y', n: 8 },
        { k: 'J', n: 1 },
        { k: 'b', n: 2 },
      ],
    },
    {
      id: 'quizduel',
      n: 'Quiz + Duel',
      plan: [
        { k: 'Q', n: 10 },
        { k: 'D', n: 15 },
      ],
    },
  ],
};
export const isObjPlan = p =>
  Array.isArray(p) && p.length > 0 && p.every(x => x && typeof x === 'object' && !Array.isArray(x));

// Reja me'yori: noma'lum tur tashlanadi, son chegaraga keltiriladi (Duel — 3 ga karrali); JH: Verdikt doim oxirida (berilmasa ham qo'shiladi), yana ≤ 4 bosqich
export function normPlan(fan, plan) {
  const fk = fkOf(fan),
    L = LIM[fk];
  let P = (Array.isArray(plan) ? plan : [])
    .slice(0, 12)
    .map(x => (typeof x === 'string' ? { k: x } : x))
    .filter(x => x && L[x.k])
    .map(x => {
      const [lo, hi, d] = L[x.k];
      let n = Math.round(Number(x.n) || d);
      n = Math.max(lo, Math.min(hi, n));
      if (x.k === 'D') n = Math.max(3, Math.floor(n / 3) * 3);
      const ts =
        fk === 'jh' && Array.isArray(x.ts)
          ? [...new Set(x.ts.map(String).filter(t => /^m(0[1-9]|1[0-5])$/.test(t)))].slice(0, 15)
          : []; // 13.10: bir nechta mavzu aralash (QARORLAR-QUIZ-NURPAY 5)
      const sec = x.k === 'B' ? Math.max(3, Math.min(30, Math.round(Number(x.sec) || 8))) : 0; // 13.10 (qaror 63): Bo'ron — har savol vaqtini ustoz belgilaydi
      return Object.assign({ k: x.k, n }, ts.length ? { ts } : {}, sec ? { sec } : {});
    });
  // 13.10 (QARORLAR-QUIZ-NURPAY 78): Verdikt majburiy emas — ustoz qo'shsa, oxirgi o'rinda (z); qo'shmasa — yo'q
  if (fk === 'jh') {
    const z = P.find(x => x.k === 'z'),
      q = P.filter(x => x.k === 'Q').slice(0, 1);
    P = q
      .concat(P.filter(x => x.k !== 'z' && x.k !== 'Q'))
      .slice(0, 4)
      .concat(z ? [z] : []);
  } else P = P.slice(0, 5);
  return P;
}

const classicIds = (mid, k) =>
  Object.keys(QA)
    .filter(id => !QA[id].g && !QA[id].x && QA[id].st === mid + k)
    .sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1]));
// JH: bosqich turi bo'yicha n ta element (used — boshqa bosqichda olinganlar takrorlanmaydi)
function jhIds(mid, k, n, used, given, ts) {
  const free = id => !used.has(id),
    mids = ts?.length ? ts : [mid];
  if (k === 'Q') {
    const od =
      mids.includes('m08') && Date.now() < OD_UNTIL
        ? Object.keys(QA)
            .filter(id => QA[id].od && free(id))
            .sort()
        : []; // 29.10: ochiq dars blitsi — m08 Quiz aynan shu 10 savoldan boshlanadi
    if (od.length)
      return od
        .concat(
          shuf(
            mids.flatMap(m =>
              Object.keys(QA).filter(id => QA[id].dq && !QA[id].od && QA[id].st === m + 'Q' && free(id)),
            ),
          ),
        )
        .slice(0, n);
    return shuf(
      mids.flatMap(m => shuf(Object.keys(QA).filter(id => QA[id].dq && QA[id].st === m + 'Q' && free(id))).slice(0, n)),
    );
  }
  if (k === 'M')
    return shuf(mids.flatMap(m => Object.keys(QA).filter(id => QA[id].st === m + 'M' && free(id)))).slice(0, n);
  if (mids.length > 1) {
    const out = [];
    for (const m of mids) out.push(...jhIds(m, k, n, new Set([...used, ...out]), null));
    return shuf(out).slice(0, n);
  } // boshqa bandlar ham — eski mavzular aralash
  if (k === 'T') {
    const out = [];
    for (const s of shuf(tasnifSets(mid)).sort((x, y) => (y.length >= n) - (x.length >= n)))
      out.push(...shuf(s).filter(free));
    return out.slice(0, n);
  }
  if (k === 'J' || k === 'D' || k === 'B') return shuf(gameIds(mid, k)).filter(free).slice(0, n);
  const ok = (Array.isArray(given) ? given : []).map(String).filter(id => QA[id]?.st === mid + k && !QA[id].g);
  const ids = ok.length
    ? [...new Set(ok)]
    : ['a', 'b', 'c'].includes(k)
      ? shuf(classicIds(mid, k))
      : classicIds(mid, k);
  return ids.filter(free).slice(0, n);
}
// Arena: tanlangan mavzulardan (tp)
function arPool(A, tp, k) {
  const inT = q => q && tp.includes(q.m);
  if (k === 'Y' || k === 'T' || k === 'J') return (GEN[A.id]?.[k] || []).filter(id => inT(QA[id]));
  const Q = Object.values(DQA).filter(q => q.fan === A.id && inT(q));
  return (k === 'b' ? Q.filter(q => q.st.endsWith('b')) : Q.filter(q => q.st.endsWith('a'))).map(q => q.id);
}
function arIds(A, tp, k, n, used) {
  const pool = arPool(A, tp, k).filter(id => !used.has(id));
  if (k === 'a') {
    // Blits: ~40% To'g'ri/Noto'g'ri + variantli (avvalgi DHN seminari kabi)
    const tf = shuf(pool.filter(id => QA[id].typ === 'tf')).slice(0, Math.round(n * 0.4));
    return shuf(tf.concat(shuf(pool.filter(id => QA[id].typ !== 'tf')).slice(0, n - tf.length)));
  }
  if (k === 'T' || k === 'Q') {
    // mavzular bo'yicha teng taqsimlab; 22.10: Quiz — Blits bankidan faqat variantli savollar
    const by = {};
    for (const id of shuf(k === 'Q' ? pool.filter(id => QA[id].typ !== 'tf') : pool))
      (by[QA[id].m] = by[QA[id].m] || []).push(id);
    const L = Object.values(by),
      out = [];
    for (let i = 0; out.length < n && L.some(x => x[i]); i++)
      for (const x of L) if (x[i] && out.length < n) out.push(x[i]);
    return out;
  }
  return shuf(pool).slice(0, n);
}
// Mavjud elementlar soni (konstruktor chegarasi uchun)
export function avail(fan, mid, tp) {
  const fk = fkOf(fan),
    A = fk === 'ar' ? arenaOfFan(fan) : null,
    out = {};
  for (const k of Object.keys(LIM[fk]))
    out[k] =
      fk === 'jh'
        ? mid
          ? jhIds(mid, k, 99, new Set(), null).length
          : null
        : A && tp?.length
          ? arPool(A, tp, k).length
          : null;
  return out;
}
// Reja → xona bosqichlari: { plan: {o'rin: tur}, stages: {o'rin: [id]}, sig }. Element topilmagan bosqich tashlab ketiladi.
export function buildPlan(fan, mid, tp, P, given = {}, hide = []) {
  // hide — pultda «⚠ Xato/bahsli» belgilangan savollar (kv qhide)
  const fk = fkOf(fan),
    A = fk === 'ar' ? arenaOfFan(fan) : null,
    used = new Set(hide),
    plan = {},
    stages = Object.fromEntries(STAGES.map(s => [s, []]));
  let i = 0;
  for (const x of P) {
    const slot = fk === 'jh' && x.k === 'z' ? 'z' : STAGES[i];
    if (!slot || (fk === 'jh' && slot === 'z' && x.k !== 'z')) break;
    let ids = fk === 'jh' ? jhIds(mid, x.k, x.n, used, given[x.k], x.ts) : arIds(A, tp, x.k, x.n, used);
    if (x.k === 'D') ids = ids.slice(0, ids.length - (ids.length % 3)); // 22.10: Duel — raund 3 savoldan (bankda kam bo'lsa raund kamayadi)
    if (!ids.length) continue;
    ids.forEach(id => {
      used.add(id);
    });
    plan[slot] = x.k;
    stages[slot] = ids;
    if (slot !== 'z') i++;
  }
  return { plan, stages, sig: STAGES.map(s => plan[s] || '-').join('') };
}
// Arena «Avto»: ⚡ Blits boshida + 2 o'yin + 📂 Vaziyat (bo'lsa) aralash; oxirgi seminar rejasi takrorlanmaydi
export function arAuto(fan, tp, avoid = []) {
  const av = avail(fan, '', tp);
  let P = null;
  for (let i = 0; i < 30; i++) {
    const g = shuf(['J', 'T', 'Y', 'D'].filter(k => av[k])).slice(0, 2),
      rest = shuf([...g, ...(av.b ? ['b'] : [])]);
    P = normPlan(fan, [{ k: 'a' }, ...rest.map(k => ({ k }))]);
    if (
      !avoid.includes(
        P.map(x => x.k)
          .join('')
          .padEnd(5, '-'),
      )
    )
      break;
  }
  return P;
}
// Shablonlar mavjud elementlarga moslanadi (mid/tp berilganda)
function tplFor(fan, mid, tp) {
  const fk = fkOf(fan),
    av = avail(fan, mid, tp);
  return TPL[fk].map(t => {
    const plan = normPlan(
      fan,
      t.plan.map(x => ({ ...x, n: av[x.k] == null ? x.n : Math.min(x.n, av[x.k]) })).filter(x => av[x.k] !== 0),
    );
    return { id: t.id, n: t.n, plan, min: estMin(fan, plan) };
  });
}

// ================= 3) server boshqaradigan seminar (pult) =================
const CMDS = new Set([
  'next',
  'reveal',
  'pause',
  'resume',
  'pz',
  't15',
  'lock',
  'rank',
  'qr',
  'snd',
  'mus',
  'aa',
  'end',
  'prev',
  'skip',
  'swap',
  'bad',
  'lv',
  'ods',
  'play',
  'add',
]); // 13.10: pult; 30.10: ods/play/add — ochiq dars (QARORLAR-QUIZ-NURPAY 51–53)
const ON = new Set(['snd', 'mus', 'aa']); // standart — yoqilgan (maydon yo'q = 1)
const flag = (r, f) => (ON.has(f) ? (r[f] === 0 ? 0 : 1) : r[f] ? 1 : 0);
const keyOf = r => [r.ph, r.si, r.idx, revealed(r)].join(':');
const nextSlot = (r, si) => {
  for (let i = si + 1; i < STAGES.length; i++) if ((r.stages[STAGES[i]] || []).length) return i;
  return -1;
};
export function pstate(r) {
  const s = STAGES[r.si];
  return {
    ph: r.ph,
    si: r.si,
    stg: s,
    kind: r.plan?.[s] || s,
    idx: r.idx,
    qn: (r.stages[s] || []).length,
    ns: STAGES.filter(x => (r.stages[x] || []).length).length,
    reveal: revealed(r),
    pz: r.pz ? 1 : 0,
    lk: r.lk ? 1 : 0,
    rk: flag(r, 'rk'),
    qr: flag(r, 'qr'),
    snd: flag(r, 'snd'),
    mus: flag(r, 'mus'),
    aa: flag(r, 'aa'),
    dl: r.dl || 0,
    left: r.ph === 'q' ? (r.pz ? r.pzLeft || 0 : Math.max(0, (r.dl || 0) - now())) : 0,
    ended: r.ended ? 1 : 0,
    drv: r.drv ? 1 : 0,
    at: keyOf(r),
    sv: now(),
  };
}
async function endRoom(S, r) {
  const x = await ADMIN_ROOM['ses.end'](S, { room: r.room });
  return x.ok ? { ok: 1, end: 1, id: x.rec?.id || '' } : x;
}
// Asosiy tugma («Keyingi ▶»): lobbi → 1-bosqich; savol → javobni ochish → keyingi savol / bosqich yakuni; bosqich yakuni → keyingi bosqich
// (bo'sh o'rinlar o'tkazib yuboriladi) → oxirgi bosqichdan keyin — yakun (13.10: «SOYA kim?» ovozi yo'q).
async function step(S, r, push, left) {
  const L = o => (left != null ? { ...o, left } : o);
  if (r.ph === 'lobby') {
    const s = nextSlot(r, -1);
    return s < 0 ? { err: 'list' } : push(L({ ph: 'q', si: s, idx: 0, pz: 0 }));
  }
  if (r.ph === 'q') {
    const n = (r.stages[STAGES[r.si]] || []).length;
    if (r.idx < 0) return n ? push(L({ idx: 0, pz: 0 })) : push({ ph: 'se', pz: 0 });
    if (!r.reveal) return push({ reveal: 1 });
    return r.idx + 1 < n ? push(L({ idx: r.idx + 1, pz: 0 })) : push({ ph: 'se', pz: 0 });
  }
  if (r.ph === 'se') {
    const s = nextSlot(r, r.si);
    if (s >= 0) return push(L({ ph: 'q', si: s, idx: 0, pz: 0 }));
    return endRoom(S, r); // 13.10 (qaror 79): «SOYA kim?» ovozi yo'q — oxirgi bosqichdan keyin yakun
  }
  if (r.ph === 'vote') return push({ ph: 've', reveal: 1, pz: 0 });
  if (r.ph === 've') return endRoom(S, r);
  return { err: 'ph' };
}
const pusher = (S, r) => o =>
  ADMIN_ROOM['ses.push'](S, { room: r.room, ph: r.ph, si: r.si, idx: r.idx, pz: r.pz ? 1 : 0, ...o });
const fresh = async (S, room) => {
  S.cache.delete('rm_' + room);
  return S.get('rm_' + room);
};

// Pult buyrug'i (RoomHub ichida navbat bilan — hub.lock). at — telefonda ko'ringan holat (kechikkan ikki marta bosish ikki qadam o'tkazmasin).
export async function runCmd(S, b) {
  const room = roomCode(b.room),
    r = await fresh(S, room);
  if (!r) return { err: 'room' };
  if (r.ended) return { err: 'ended' };
  const c = String(b.c || '');
  if (!CMDS.has(c)) return { err: 'c' };
  if (b.at && (c === 'next' || c === 'reveal') && String(b.at) !== keyOf(r)) return { err: 'stale', st: pstate(r) };
  r.drv = 1; // shu xona endi server tomonida yuradi (taymer, avtomatik keyingi savol)
  const push = pusher(S, r),
    t = now();
  let x = null;
  // 30.10 ochiq dars (r.odk): bosqich tugagach «Keyingi» seminarni yopmaydi — doska darsga qaytadi; o'yin boshlanishi bilan dars ekrani yashiriladi
  const odQ = async () => {
    const r2 = await fresh(S, room);
    if (r2 && r2.ods) {
      r2.ods = 0;
      await S.set('rm_' + room, r2);
      notify(S, room, 'state');
    }
  };
  if (r.odk && ['rank', 'qr', 'lock', 'mus'].includes(c)) return { err: 'od', st: pstate(r) }; // dars rejimida: doska ostida yashirin qolib, avtomatik o'tishni to'xtatadigan bayroqlar yopiq
  const odRet = async () => {
    Object.assign(r, { ods: 1, rk: 0, qr: 0, lk: 0, pz: 0 });
    const k = 'od_' + r.odk,
      o = (await S.get(k)) || { s: 0 },
      s = (o.s || 0) + 1; // darsga qaytish: Dars.html «ret» oladi
    await S.set(k, { ...o, s, q: [...(o.q || []), { s, c: 'ret', v: 0, p: null }].slice(-12), t: now() });
  };
  if (r.odk && c === 'next' && r.ph === 'se') await odRet();
  else if (c === 'next') {
    x = await step(S, r, push, b.left != null ? Math.max(1000, Math.min(600000, Number(b.left) || 0)) : null);
    if (r.odk && !x?.err) await odQ();
  } else if (c === 'ods') {
    if (!r.odk) return { err: 'c' };
    if (b.v != null ? Number(b.v) : !r.ods) {
      if (!r.ods) await odRet();
    } else r.ods = 0;
  } else if (c === 'play') {
    // rejadagi bosqichni boshlash (v — o'rin raqami, standart 0 = Blits)
    const si = Math.max(0, Math.min(3, Number(b.v) || 0));
    if (!r.odk || !(r.stages[STAGES[si]] || []).length) return { err: 'list' };
    if ((r.odp || []).includes(STAGES[si])) return { err: 'played', st: pstate(r) }; // blits ikki marta boshlanmaydi
    r.odp = [...(r.odp || []), STAGES[si]];
    await S.set('rm_' + room, r);
    x = await push({ ph: 'q', si, idx: 0, pz: 0, rk: 0 });
    if (!x?.err) await odQ();
  } else if (c === 'add') {
    // «+ O'yin»: rejalashtirilmagan o'yin — bo'sh o'ringa qo'shiladi va darhol boshlanadi (v: 1 Duel, 2 Juftlash, 3 Tasnif)
    const K = { 1: ['D', 9], 2: ['J', 2], 3: ['T', 6] }[Number(b.v)];
    if (!r.odk || !K || (r.fan && r.fan !== 'jh')) return { err: 'c' };
    const slot = STAGES.slice(0, 4).find(s => !(r.stages[s] || []).length);
    if (!slot) return { err: 'full' };
    let ids = jhIds(r.mid, K[0], K[1], new Set(Object.values(r.stages).flat()), null, null);
    if (K[0] === 'D') ids = ids.slice(0, ids.length - (ids.length % 3));
    if (!ids.length) return { err: 'none' };
    r.plan = { ...(r.plan || {}), [slot]: K[0] };
    r.stages[slot] = ids;
    r.odp = [...(r.odp || []), slot];
    if (K[0] === 'D') r.duel = null;
    await S.set('rm_' + room, r);
    x = await push({ ph: 'q', si: STAGES.indexOf(slot), idx: 0, pz: 0 });
    if (!x?.err) await odQ();
  } else if (c === 'reveal') {
    if (r.ph === 'q' && r.idx >= 0 && !r.reveal) x = await push({ reveal: 1 });
  } else if (c === 'pause' || (c === 'pz' && !r.pz)) {
    if (!r.pz && r.ph === 'q') x = await push({ pz: 1 });
  } else if (c === 'resume' || c === 'pz') {
    if (r.pz) {
      if (r.reveal) r.ra = t;
      x = await push({ pz: 0 });
    }
  } else if (c === 't15') {
    if (r.ph === 'q' && r.idx >= 0 && !revealed(r) && !r.pz) x = await push({ left: Math.max(0, r.dl - t) + 15000 });
  } else if (c === 'lock') {
    if (r.lk && r.reveal) r.ra = t;
    x = await push({ lk: r.lk ? 0 : 1 });
  } else if (c === 'end') x = await endRoom(S, r);
  // 13.10 (QARORLAR-QUIZ-NURPAY 51–53): ◀ oldingi, ⏭ o'tkazish (ballga ta'sirsiz), 🔄 boshqasi, ⚠ xato/bahsli, ⬆⬇ qiyinlik
  else if (c === 'prev') {
    if (r.ph === 'q' && r.idx > 0) x = await push({ idx: r.idx - 1, pz: 0 });
  } else if (c === 'skip' || c === 'bad') {
    if (r.ph === 'q' && r.idx >= 0) {
      const oid = currentId(r),
        n = (r.stages[STAGES[r.si]] || []).length;
      r.void = [...new Set([...(r.void || []), oid])];
      if (c === 'bad') {
        const hide = (await S.get('qhide')) || [];
        if (!hide.includes(oid)) await S.set('qhide', [...hide, oid].slice(-2000));
        const q = QA[oid] || {};
        await S.set('qr_' + t.toString(36) + '_' + rnd(4), {
          t,
          pk: '',
          name: 'Pult · ' + r.gr + '-guruh',
          gr: r.gr,
          id: oid,
          q: String(q.t || '').slice(0, 400),
          txt: '⚠ Ustoz seminarda «Xato/bahsli» deb belgiladi (' + r.room + ')',
          mode: 'seminar',
          st: 'new',
        });
      }
      await S.set('rm_' + room, r);
      x = await (r.idx + 1 < n ? push({ idx: r.idx + 1, pz: 0 }) : push({ ph: 'se', pz: 0 }));
    }
  } else if (c === 'swap') {
    if (r.ph === 'q' && r.idx >= 0 && !revealed(r) && (!r.fan || r.fan === 'jh')) {
      const stg = STAGES[r.si],
        kind = r.plan?.[stg] || stg,
        used = new Set([...Object.values(r.stages).flat(), ...((await S.get('qhide')) || [])]);
      const cand = jhIds(r.mid, kind, 8, used, undefined, r.ts),
        cur = QA[currentId(r)] || {},
        want = r.lv ? (cur.d || 2) + r.lv : cur.d || 2;
      const nid = cand.sort((a, b2) => Math.abs((QA[a]?.d || 2) - want) - Math.abs((QA[b2]?.d || 2) - want))[0];
      if (!nid) return { err: 'none', st: pstate(r) };
      const keep = r.idx;
      r.stages[stg] = r.stages[stg].map((id, i) => (i === keep ? nid : id));
      r.idx = -1;
      await S.set('rm_' + room, r);
      x = await push({ idx: keep, pz: 0 });
    }
  } else if (c === 'lv') {
    // keyingi savollar: +1 qiyinroq, −1 osonroq, 0 aralash (joriy bosqichning qolgan savollari qayta tartiblanadi)
    const v = Math.max(-1, Math.min(1, Number(b.v) || 0)),
      stg = STAGES[r.si],
      L = r.stages[stg] || [];
    r.lv = v;
    if (r.ph === 'q' && v) {
      const at = Math.max(0, r.idx + 1);
      r.stages[stg] = L.slice(0, at).concat(L.slice(at).sort((a, b2) => v * ((QA[b2]?.d || 2) - (QA[a]?.d || 2))));
    }
  } else {
    // rank, qr, snd, mus, aa — ko'rsatish/ovoz bayroqlari (v — aniq qiymat, aks holda almashadi)
    const v = b.v != null ? (Number(b.v) ? 1 : 0) : flag(r, c) ? 0 : 1;
    if (c === 'rank' && !v && r.reveal) r.ra = t; // reyting yopildi — keyingi savolga 6 s qaytadan
    r[c === 'rank' ? 'rk' : c] = v;
  }
  if (!x) {
    r.t = t;
    await S.set('rm_' + room, r);
    notify(S, room, 'state');
    x = { ok: 1 };
  } // bayroq yoki holat o'zgarmagan buyruq — drv baribir yoziladi
  if (x.err) return x;
  const { rec, ...y } = x;
  return { ...y, ok: 1, st: pstate(r) };
}

// DO alarm: muddat o'tdi → javob ochiladi; hamma javob berdi (≥ 4 s) → javob ochiladi; ochilganidan 6 s → keyingi savol / bosqich yakuni.
// Bosqich yakunidan keyingi bosqichni ustoz boshlaydi (06.10 qarori: «bosqichni o'qituvchi boshlaydi, ichidagi savollar avtomatik»).
export async function tick(S, room) {
  const r = await fresh(S, room);
  if (!r || r.ended || !r.drv || r.ph !== 'q' || r.idx < 0 || r.pz) return r;
  const t = now(),
    push = pusher(S, r);
  if (!r.reveal) {
    if (t > r.dl + GRACE || (t - (r.oa || 0) >= EARLY && (await people(S, r)).all)) await push({ reveal: 1 });
  } else if (!r.lk && !r.rk && r.aa !== 0 && t >= (r.ra || 0) + ADV) await step(S, r, push, null);
  return r;
}
// Keyingi alarm vaqti (0 — kerak emas). drv bo'lmagan xona: muddat tugagan lahzada faqat yangi holat yuboriladi (avvalgidek).
export function dueOf(r) {
  if (!r || r.ended || r.ph !== 'q' || r.idx < 0 || r.pz) return 0;
  if (!r.reveal) return (r.dl || 0) + GRACE + 300;
  return r.drv && !r.lk && !r.rk && r.aa !== 0 ? (r.ra || now()) + ADV : 0;
}

// Xonadagi odamlar (bir ism — bitta odam, site/score.js pkey): jamoa, qurilmalar, chiqishlar, joriy savolga javobi.
// Indeksli so'rov: qo'shilish qatorlari + har biri uchun log_ans / log_rks bo'yicha qidiruv (butun log o'qilmaydi).
export async function people(S, r) {
  const oid = currentId(r),
    kicked = new Set(r.kicked || []);
  const { results } = await S.db
    .prepare(`SELECT j.sid, j.name, j.team,
      (SELECT COUNT(*) FROM log e WHERE e.room = ?1 AND e.kind = 'exit' AND e.sid = j.sid) ex,
      (SELECT MAX(ts) FROM log e WHERE e.room = ?1 AND e.kind = 'exit' AND e.sid = j.sid) lt,
      (SELECT ok FROM log a WHERE a.room = ?1 AND a.kind = 'ans' AND a.sid = j.sid AND a.q = ?2) ok
    FROM log j WHERE j.room = ?1 AND j.kind = 'join'`)
    .bind(r.room, oid || '-')
    .all();
  const cfg = await roomCfg(S, r),
    tf = teamFn(cfg),
    P = new Map();
  for (const x of results) {
    if (kicked.has(x.sid)) continue;
    const k = SC.pkey(x.name) || '#' + x.sid,
      p = P.get(k) || { n: x.name, t: tf(x.team, x.name), sids: [], ex: 0, lt: 0, an: 0, ok: 0 };
    p.sids.push(x.sid);
    p.ex += x.ex || 0;
    p.lt = Math.max(p.lt, x.lt || 0);
    if (x.ok != null && !p.an) {
      p.an = 1;
      p.ok = Number(x.ok) || 0;
    }
    P.set(k, p);
  }
  const on = r.ph === 'q' && r.duel?.cur?.on && r.duel.s === STAGES[r.si] ? new Set(r.duel.cur.on) : null; // 22.10: yarim final/final — tomoshabinlar kutilmaydi
  const list = [...P.values()],
    act = list.filter(p => p.ex < 3 && !(on && !on.has(p.t)));
  const ans = act.filter(p => p.an).length;
  return {
    oid,
    list,
    act: act.length,
    ans,
    ok: act.filter(p => p.an && p.ok >= 0.5).length,
    all: act.length > 0 && ans >= act.length,
  };
}

// Doska holati (faqat ko'rsatish): talaba telefonidagi umumiy holat (to'g'ri javob — faqat ochilganda) + javob berganlar soni,
// jamoalar poygasi va TOP-5 (javob ochilganda / bosqich yakunida / reyting ko'rsatilganda), ovoz va ko'rinish bayroqlari.
// 22.10: ma'ruza «Har kim o'zi» rejimida jamoa = «Ism · 101» — guruhi oxirida
const lecGr = (r, t) => ((r.lec || r.ag || []).includes(t) ? t : (/ · ([^·]+)$/.exec(String(t || '')) || [])[1] || '');
export async function boardState(S, room, st0 = null) {
  const st = st0 || (await PUBLIC_ROOM.st(S, { room, lang: 'uz' }));
  if (!st || !st.ok) return st || { err: 'room' };
  const r = await S.get('rm_' + room);
  if (!r) return { err: 'room' };
  const { kk, ...d } = st;
  const x = {
    snd: flag(r, 'snd'),
    mus: flag(r, 'mus'),
    aa: flag(r, 'aa'),
    rk: flag(r, 'rk'),
    qr: flag(r, 'qr'),
    drv: r.drv ? 1 : 0,
    url:
      (r.lec || r.masof || r.ag) && S.env?.BOT_USERNAME
        ? 'https://t.me/' + S.env.BOT_USERNAME + '?startapp=r_' + room
        : (S.env?.APP_URL || 'https://doyse.uz') + '/talaba?room=' + room, // ma'ruza: QR Telegram ilovasiga (20.10 poll) ns: STAGES.filter(s => (r.stages[s] || []).length).length,
    pos: STAGES.filter((s, i) => i <= r.si && (r.stages[s] || []).length).length,
    ...(r.odk ? { odk: r.odk, ods: r.ods ? 1 : 0 } : {}),
  };
  if (st.ph === 'q' && st.open) {
    const P = await people(S, r);
    Object.assign(x, { ans: P.ans, act: P.act });
  }
  if (x.rk || st.ph === 'se' || st.ph === 'end' || st.ended || (st.ph === 'q' && st.reveal)) {
    const sc = roomScore(r, await logRows(S.db, r.room), await roomCfg(S, r));
    x.race = isInd(r) ? [] : sc.teams.filter(t => t.members > 0).map(t => ({ n: t.name, p: t.auto, m: t.members })); // masofaviy / «Har kim o'zi»: jamoa poygasi yo'q — TOP-10
    x.top = sc.persons
      .slice()
      .sort((a, b) => b.p - a.p || b.ok - a.ok || pms(a) - pms(b))
      .slice(0, isInd(r) ? 10 : 5)
      .map(p => ({ n: p.name, t: p.team, p: p.p, ok: p.ok, mvp: p.mvp || 0, e: pe(p), ...(p.ex ? { ex: p.ex } : {}) }));
    if (st.ph === 'end' || st.ended) Object.assign(x, await endStats(S, r, sc));
    if (isInd(r) && (r.lec || r.ag))
      x.grp = (r.lec || r.ag).map(g => {
        const L = sc.persons.filter(p => lecGr(r, p.team) === g);
        return { g, p: L.length ? Math.round((L.reduce((a, p) => a + p.p, 0) / L.length) * 10) / 10 : 0, m: L.length };
      }); // 22.10: ma'ruza — guruhlar o'rtachasi
  }
  if (st.ph === 'q' && r.duel?.cur?.sw && r.duel.s === st.stg) {
    // 22.10: Swiss Duel — joriy raund juftliklari jonli hisobi (doska)
    const sc = roomScore(r, await logRows(S.db, r.room), await roomCfg(S, r)),
      D = SC.duelX(sc, r.stages[st.stg] || [], r.duel.seed || [], r.idx + (st.reveal ? 1 : 0), isInd(r));
    const z = D.r[r.duel.cur.k];
    if (z) x.dz = { k: z.k, ph: z.ph, m: z.m.map(m => [m.a, m.b, m.x, m.y, m.w || '']), st: D.st.slice(0, 16) };
  }
  if (st.ph === 'q' && st.reveal && r.oid) {
    // 13.10 (QARORLAR-QUIZ-NURPAY 83): javob ochilgach — eng tez 3 to'g'ri javob + o'rtacha vaqt (savol paytida yo'q)
    const { results: fr } = await S.db
      .prepare("SELECT name, ms, ok FROM log WHERE kind = 'ans' AND room = ? AND q = ? ORDER BY ms")
      .bind(r.room, r.oid)
      .all();
    x.fast = fr
      .filter(z => Number(z.ok) >= 0.5)
      .slice(0, 3)
      .map(z => ({ n: z.name, ms: z.ms }));
    if (fr.length) x.avg = Math.round(fr.reduce((m, z) => m + (z.ms || 0), 0) / fr.length);
  }
  if (st.ph === 'q' && st.reveal && r.oid) {
    // v33: doskada har variant necha % tanlangani (bitta indeksli javoblar)
    const { results } = await S.db
      .prepare("SELECT a, COUNT(*) n FROM log WHERE kind = 'ans' AND room = ? AND q = ? GROUP BY a")
      .bind(r.room, r.oid)
      .all();
    const L = results.filter(z => /^\d+$/.test(z.a)),
      tot = L.reduce((m, z) => m + z.n, 0);
    if (tot) {
      x.dist = [];
      for (const z of L) x.dist[Number(z.a)] = Math.round((z.n / tot) * 100);
      for (let i = 0; i < x.dist.length; i++) x.dist[i] ||= 0;
    }
  }
  return { ...d, x };
}

// ================= 6) dars hisoboti =================
export async function semReport(S, rec, r = null) {
  const cfg = await groupCfg(S, rec.gr);
  const { results: us } = await S.db
    .prepare("SELECT name FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
    .bind(rec.gr)
    .all();
  const came = new Set(rec.studs.map(s => simKey(s.n))),
    all = new Map();
  for (const n of [...us.map(u => u.name), ...(cfg.rosterList || []).map(x => x.name)])
    if (n && !all.has(simKey(n))) all.set(simKey(n), n);
  const absent = [...all]
    .filter(([k]) => !came.has(k))
    .map(([, n]) => n)
    .sort();
  const nv = (rec.void || []).length,
    tot = Math.max(1, (rec.nQ || 0) - nv);
  const st = rec.studs.map(s => ({
    n: s.n,
    t: s.tm,
    pct: Math.round(((s.ok.match(/1/g) || []).length / tot) * 100),
    p: s.p,
    ex: s.ex || 0,
    mvp: s.mvp || 0,
    miss: Math.max(0, (s.ok.match(/-/g) || []).length - nv),
  }));
  const hq = (rec.qs || []).filter(q => q.w != null && q.n > 0).sort((a, b) => b.w - a.w)[0];
  const ar = rec.fan && rec.fan !== 'jh';
  let lec = null,
    guests = [],
    gl = [];
  if (rec.lec) {
    // ma'ruza hisoboti (20.10 poll): har guruh — kelgan/ro'yxat, o'rtacha, o'rin; ro'yxatda yo'qlar — «mehmon»
    const rank = (rec.teams || [])
      .slice()
      .sort((a, b) => b.auto - a.auto)
      .map(t => t.name);
    lec = [];
    for (const g of rec.lec) {
      const c = await groupCfg(S, g),
        { results: gu } = await S.db
          .prepare("SELECT name FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
          .bind(g)
          .all();
      const names = new Set(
        [...gu.map(u => u.name), ...(c.rosterList || []).map(x => x.name)].filter(Boolean).map(simKey),
      );
      const s = st.filter(x => lecGr(rec, x.t) === g);
      guests.push(...s.filter(x => !names.has(simKey(x.n))).map(x => x.n + ' (' + g + ')'));
      lec.push({
        g,
        x: s.length,
        y: names.size,
        avg: s.length ? Math.round(s.reduce((a, z) => a + z.pct, 0) / s.length) : 0,
        r: rank.indexOf(g) + 1,
      });
    }
    if (rec.solo) {
      const o = lec.slice().sort((a, b) => b.avg - a.avg);
      lec.forEach(z => {
        z.r = o.indexOf(z) + 1;
      });
    } // «Har kim o'zi» — guruh o'rni o'rtacha bo'yicha
  }
  const ag =
    rec.ag && !rec.lec
      ? rec.ag
          .map(g => {
            const s = st.filter(x => lecGr(rec, x.t) === g);
            return { g, x: s.length, avg: s.length ? Math.round(s.reduce((a, z) => a + z.pct, 0) / s.length) : 0 };
          })
          .sort((a, b) => b.avg - a.avg)
          .map((z, i) => ({ ...z, r: i + 1 }))
      : null; // 22.10: akademik guruhlar kesimi
  if (rec.masof && !rec.lec) {
    // masofaviy (21.10 poll): guruh ro'yxatida/a'zoligida yo'qlar — «mehmon», ustoz bir bosishda qo'shadi
    gl = st.filter(x => !all.has(simKey(x.n))).map(x => ({ n: x.n, t: x.t }));
    guests = gl.map(x => x.n);
  }
  return {
    ...(lec ? { lec, guests } : rec.masof ? { masof: 1, guests, gl } : {}),
    ...(rec.solo ? { solo: 1 } : {}),
    ...(ag ? { ag } : {}),
    gr: rec.gr,
    mid: rec.mid,
    mnom: rec.mnom,
    fan: rec.fan || 'jh',
    room: rec.room,
    id: rec.id,
    d: rec.d,
    t0: r?.c || rec.ts,
    t1: r?.ended ? r.t : now(),
    min: Math.max(1, Math.round(((r?.ended ? r.t : now()) - (r?.c || rec.ts)) / 60e3)),
    att: lec
      ? { x: st.length, y: st.length, absent: [] }
      : { x: st.length, y: new Set([...all.keys(), ...came]).size, absent },
    avg: st.length ? Math.round(st.reduce((a, s) => a + s.pct, 0) / st.length) : 0,
    hard: hq ? { t: hq.t, ok: 100 - hq.w, n: hq.n } : null,
    teams:
      ar && !(rec.solo || rec.masof)
        ? []
        : (rec.teams || []).filter(t => t.name !== '—').map(t => ({ n: t.name, p: t.auto })),
    stars: st
      .slice()
      .sort((a, b) => b.pct - a.pct || b.p - a.p)
      .slice(0, 3)
      .filter(s => s.pct > 0),
    behind: st
      .filter(s => s.pct < 50 || s.ex >= 2)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 10),
  };
}
// v33 i18n: bot hisoboti/xabarlari qabul qiluvchi tilida (tg_user.lang; noma'lum — uz)
const RTX = {
  uz: {
    lh: 'Ma’ruza hisoboti',
    came: 'keldi',
    guest: 'Mehmonlar (guruh ro‘yxatida yo‘q)',
    h: 'Seminar hisoboti',
    gr: '-guruh',
    room: 'xona',
    min: 'daqiqa',
    att: 'Davomat',
    avg: 'O‘rtacha natija',
    hard: 'Eng qiyin savol',
    ok: 'to‘g‘ri javob',
    teams: 'Jamoalar',
    stars: 'Yulduzlar',
    behind: 'Ortda qolayotganlar',
    ex: 'marta chiqdi',
    abs: 'Kelmaganlar',
    from: 'Ustozingizdan xabar',
  },
  ru: {
    lh: 'Отчёт о лекции',
    came: 'пришли',
    guest: 'Гости (нет в списке группы)',
    h: 'Отчёт о семинаре',
    gr: ' группа',
    room: 'комната',
    min: 'мин',
    att: 'Посещаемость',
    avg: 'Средний результат',
    hard: 'Самый трудный вопрос',
    ok: 'верных ответов',
    teams: 'Команды',
    stars: 'Звёзды',
    behind: 'Отстающие',
    ex: 'раз выходил',
    abs: 'Не пришли',
    from: 'Сообщение от преподавателя',
  },
  en: {
    lh: 'Lecture report',
    came: 'came',
    guest: 'Guests (not on the group list)',
    h: 'Seminar report',
    gr: ' group',
    room: 'room',
    min: 'min',
    att: 'Attendance',
    avg: 'Average result',
    hard: 'Hardest question',
    ok: 'answered correctly',
    teams: 'Teams',
    stars: 'Stars',
    behind: 'Falling behind',
    ex: 'times left',
    abs: 'Absent',
    from: 'A message from your teacher',
  },
};
const rtx = l => RTX[l] || RTX.uz;
export function reportText(x, lang = 'uz') {
  const W = rtx(lang),
    mn = lang !== 'uz' && x.fan === 'jh' && x.mid ? mnomOf(x.mid, lang) : x.mnom;
  const L = x.lec
    ? [
        '📋 <b>' + W.lh + ' · ' + x.lec.map(g => esc(g.g)).join(' · ') + '</b>',
        esc(mn) + ' · ' + W.room + ' ' + esc(x.room) + ' · ' + x.min + ' ' + W.min,
        '',
        '✅ ' + W.att + ': <b>' + x.att.x + '</b>',
        '📊 ' + W.avg + ': <b>' + x.avg + '%</b>',
        ...x.lec
          .slice()
          .sort((a, b) => (a.r || 99) - (b.r || 99))
          .map(
            g =>
              (['🥇', '🥈', '🥉'][g.r - 1] || '🏫') +
              ' <b>' +
              esc(g.g) +
              '</b>: ' +
              g.x +
              (g.y ? ' / ' + g.y : '') +
              ' ' +
              W.came +
              ' · ' +
              g.avg +
              '%',
          ),
      ]
    : [
        '📋 <b>' + W.h + '</b>',
        esc(x.gr) + W.gr + ' · ' + esc(mn) + ' · ' + W.room + ' ' + esc(x.room) + ' · ' + x.min + ' ' + W.min,
        '',
        '✅ ' + W.att + ': <b>' + x.att.x + ' / ' + x.att.y + '</b>',
        '📊 ' + W.avg + ': <b>' + x.avg + '%</b>',
      ];
  if (x.hard)
    L.push(
      '🧩 ' +
        W.hard +
        ': «' +
        esc(x.hard.t.slice(0, 110)) +
        (x.hard.t.length > 110 ? '…' : '') +
        '» — ' +
        W.ok +
        ' ' +
        x.hard.ok +
        '%',
    );
  if (x.ag)
    L.push(
      ...x.ag.map(
        g =>
          (['🥇', '🥈', '🥉'][g.r - 1] || '🏫') +
          ' <b>' +
          esc(g.g) +
          '</b>: ' +
          g.x +
          ' ' +
          W.came +
          ' · ' +
          g.avg +
          '%',
      ),
    );
  if (x.teams.length && !x.lec)
    L.push(
      '🏆 ' +
        (x.masof || x.solo ? 'TOP-10' : W.teams) +
        ': ' +
        x.teams
          .slice(0, x.masof || x.solo ? 10 : 6)
          .map((t, i) => (['🥇', '🥈', '🥉'][i] || i + 1 + '.') + ' ' + esc(t.n) + ' ' + t.p)
          .join(' · '),
    );
  if (x.stars.length) L.push('⭐ ' + W.stars + ': ' + x.stars.map(s => esc(s.n) + ' (' + s.pct + '%)').join(', '));
  if (x.behind.length)
    L.push(
      '⚠️ ' +
        W.behind +
        ': ' +
        x.behind
          .slice(0, 8)
          .map(s => esc(s.n) + ' (' + s.pct + '%' + (s.ex >= 2 ? ', ' + s.ex + ' ' + W.ex : '') + ')')
          .join(', '),
    );
  if (x.guests?.length)
    L.push(
      '👤 ' +
        W.guest +
        ' (' +
        x.guests.length +
        '): ' +
        esc(x.guests.slice(0, 20).join(', ')) +
        (x.guests.length > 20 ? '…' : ''),
    );
  if (x.att.absent.length)
    L.push(
      '🚪 ' +
        W.abs +
        ' (' +
        x.att.absent.length +
        '): ' +
        esc(x.att.absent.slice(0, 15).join(', ')) +
        (x.att.absent.length > 15 ? '…' : ''),
    );
  return L.join('\n');
}
// Seminar yakunida: admin(lar) va shu guruh ustoziga bot orqali (results.mjs notifySeminar — eski tReport o'rniga)
export async function semReportSend(S, rec) {
  if (!hasBot(S)) return;
  const x = await semReport(S, rec, await S.get('rm_' + rec.room)),
    txt = {};
  const { results: adm } = await S.db.prepare("SELECT tg, lang FROM tg_user WHERE r = 't' AND blocked = 0").all();
  const seen = new Set(),
    items = [];
  let kb = null; // masofaviy: mehmonlar — «👥 Guruhga qo'shish» tugmalari (8 tagacha; ro'yxat kv mg_<id> da)
  if (x.gl?.length) {
    await S.set('mg_' + rec.id, { gr: rec.gr, list: x.gl.slice(0, 8) });
    kb = {
      inline_keyboard: x.gl
        .slice(0, 8)
        .map((g, i) => [{ text: '👥 ' + g.n.slice(0, 40) + ' → guruhga', callback_data: 'mg_' + rec.id + '_' + i }]),
    };
  }
  const tch = [];
  for (const g of rec.lec || [rec.gr]) tch.push(...(await groupTeachers(S, g))); // ma'ruza — har guruh ustoziga
  for (const u of adm.concat(tch)) {
    if (seen.has(u.tg)) continue;
    seen.add(u.tg);
    if (await capTake(S, u.tg, 'must'))
      items.push({
        m: 'sendMessage',
        p: {
          chat_id: u.tg,
          text: (txt[u.lang] ||= reportText(x, u.lang)),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          ...(kb ? { reply_markup: kb } : {}),
        },
      });
  }
  if (items.length) await enqueue(S, items);
}

// ================= 8) maqtov / eslatma =================
const firstName = n => {
  const w = String(n || '')
    .trim()
    .split(/\s+/);
  return w[1] || w[0] || '';
};
function nudgeText(k, n, pct, topic, lang = 'uz') {
  const p = pct != null && pct !== '' && isFinite(Number(pct)) ? Math.round(Number(pct)) : null,
    f = firstName(n),
    tp = topic ? '«' + String(topic).slice(0, 80) + '»' : '';
  if (lang === 'ru')
    return k === 'p'
      ? f +
          ', вы отлично поработали на сегодняшнем семинаре' +
          (p != null ? ' — результат ' + p + '%' : '') +
          '! Так держать 👏'
      : f +
          ', сегодняшний результат' +
          (p != null ? ' — ' + p + '%' : '') +
          '. Повторите ' +
          (tp ? 'тему ' + tp : 'пройденную тему') +
          ' 10 минут в разделе «Практика» — завтра обязательно получится лучше 💪';
  if (lang === 'en')
    return k === 'p'
      ? f + ', you did great at today’s seminar' + (p != null ? ' — ' + p + '%' : '') + '! Keep it up 👏'
      : f +
          ', today’s result' +
          (p != null ? ' was ' + p + '%' : '') +
          '. Spend 10 minutes reviewing ' +
          (tp ? 'the topic ' + tp : 'the covered topic') +
          ' in Practice — tomorrow will definitely be better 💪';
  return k === 'p'
    ? f +
        ', bugungi seminarda zo‘r ishladingiz' +
        (p != null ? ' — ' + p + '% natija' : '') +
        '! Shu ruhda davom eting 👏'
    : f +
        ', bugungi natija' +
        (p != null ? ' ' + p + '%' : '') +
        ' bo‘ldi. ' +
        (topic ? '«' + String(topic).slice(0, 80) + '» mavzusini' : 'O‘tilgan mavzuni') +
        ' Mashq bo‘limida 10 daqiqa takrorlab chiqing — ertaga albatta yaxshiroq bo‘ladi 💪';
}
const NUDGE_GAP = 6 * 3600e3,
  NUDGE_DAY = 40;

// ================= 9) seminar yordami =================
// 50/50 — faqat bitta javobli mc, ≥ 4 variant: 2 ta tasodifiy noto'g'ri variant yashiriladi (to'g'risi hech qachon); bali ×0,5 (site/score.js).
// Maslahat (mc/tf/num/err/ev; bal o'zgarmaydi) — javobni ochmaydi:
//   1) JH savolining manbasidagi JK moddasi nomi (manba qatori savolda allaqachon bor, nomi — yangi ma'lumot), agar nomda to'g'ri variant matni bo'lmasa;
//   2) aks holda (≥ 3 variant) — bitta noto'g'ri variant olib tashlanadi (hide);
//   3) tf/num ga moddasiz maslahat yo'q (bitta variantni olib tashlash = javob) — err 'type', inventar sarflanmaydi.
// O'yin elementlari (T/J/D/Y, q.g) va Verdikt — yordamsiz.
const HELP_T = ['mc', 'tf', 'num', 'err', 'ev'];
function helpPlan(q, kind) {
  if (!q || q.g || !HELP_T.includes(q.typ)) return null;
  const n = q.typ === 'err' ? [...String(q.t).matchAll(/\[\[(.+?)\]\]/g)].length : (q.o || []).length,
    c = Number(q.c);
  const wrong = q.typ === 'num' ? [] : [...Array(n).keys()].filter(i => i !== c);
  if (kind === '50')
    return q.typ === 'mc' && n >= 4
      ? {
          hide: shuf(wrong)
            .slice(0, 2)
            .sort((a, b) => a - b),
        }
      : null;
  const art = String(MANBA[q.id] || (DQA[q.id] ? '' : q.src) || '')
      .split(/[;:]/)[0]
      .trim(),
    ttl = JK[art]?.[0];
  const right =
    q.typ === 'num'
      ? String(q.c)
      : q.typ === 'err'
        ? (String(q.t).match(/\[\[(.+?)\]\]/g) || [])[c] || ''
        : q.typ === 'ev'
          ? ''
          : String(q.o?.[c] ?? '');
  const low = x =>
    String(x)
      .toLowerCase()
      .replace(/[[\]ʻʼ'‘’`]/g, '');
  if (ttl && !(right && (low(ttl).includes(low(right)) || new RegExp('(^|\\D)' + art + '(\\D|$)').test(right))))
    return { hint: '💡 JK ' + art + '-modda — «' + ttl + '». Shu modda mazmunini eslang.' };
  return wrong.length >= 2 && q.typ !== 'tf'
    ? { hint: '💡 Bitta noto‘g‘ri variant olib tashlandi', hide: [shuf(wrong)[0]] }
    : null;
}

// ================= endpointlar =================
export const PUBLIC_S33 = {
  // 9) Seminar yordami (50/50, maslahat) — do'kon inventaridan (src/v33.mjs useHelp). Qoidalar — helpPlan, docs/API-v33-S2.md §8
  async 'ses.help'(S, b) {
    const room = roomCode(b.room),
      sid = cleanSid(b.sid),
      kind = b.kind === '50' ? '50' : b.kind === 'hint' ? 'hint' : '';
    if (!kind) return { err: 'kind' };
    if (!room) return { err: 'room' };
    if (!sid) return { err: 'sid' };
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    S.cache.delete('rm_' + room);
    const r = await S.get('rm_' + room);
    if (!isOpen(r)) return { err: 'room' };
    const oid = currentId(r),
      stg = STAGES[r.si],
      t = now();
    if (r.ph !== 'q' || !oid || String(b.q || oid) !== oid || revealed(r) || r.pz || r.lk || t > (r.dl || 0))
      return { err: 'closed' };
    if ((r.kicked || []).includes(sid)) return { err: 'kicked' };
    if ((r.plan?.[stg] || stg) === 'z' && (!r.fan || r.fan === 'jh')) return { err: 'type' }; // Verdikt — yordamsiz
    const h = helpPlan(QA[oid], kind);
    if (!h) return { err: 'type' };
    // bosqichda 1 ta (har qanday turi) — talaba profili (pk) bo'yicha; atomar: shart va yozuv bitta so'rovda
    const a = JSON.stringify({ k: kind, s: stg, pk: w.pk, ...(h.hide ? { h: h.hide } : {}) });
    const row = await S.db
      .prepare(`INSERT INTO log (ts, kind, room, sid, name, team, q, a) SELECT ?1, 'help', ?2, ?3, j.name, j.team, ?4, ?5 FROM log j
      WHERE j.kind = 'join' AND j.room = ?2 AND j.sid = ?3
        AND (SELECT COUNT(*) FROM log e WHERE e.room = ?2 AND e.kind = 'exit' AND e.sid = ?3) < 3
        AND NOT EXISTS (SELECT 1 FROM log x WHERE x.room = ?2 AND x.kind = 'ans' AND x.sid = ?3 AND x.q = ?4)
        AND NOT EXISTS (SELECT 1 FROM log x WHERE x.room = ?2 AND x.kind = 'help' AND json_extract(x.a, '$.s') = ?6 AND json_extract(x.a, '$.pk') = ?7)
      RETURNING id`)
      .bind(t, room, sid, oid, a, stg, w.pk)
      .first();
    if (!row) {
      // nega rad etildi
      const [j, x] = await S.db.batch([
        S.db
          .prepare(
            "SELECT (SELECT COUNT(*) FROM log e WHERE e.room = ?1 AND e.kind = 'exit' AND e.sid = ?2) ex FROM log WHERE kind = 'join' AND room = ?1 AND sid = ?2",
          )
          .bind(room, sid),
        S.db.prepare("SELECT 1 FROM log WHERE room = ? AND kind = 'ans' AND sid = ? AND q = ?").bind(room, sid, oid),
      ]);
      const jr = j.results[0];
      return { err: !jr ? 'nojoin' : jr.ex >= 3 ? 'cheat' : x.results.length ? 'answered' : 'used' };
    }
    if (!(await useHelp(S, w.pk, kind))) {
      await S.db.prepare('DELETE FROM log WHERE id = ?').bind(row.id).run();
      return { err: 'none' };
    }
    notify(S, room, 'ans'); // pult sanog'i
    return { ok: 1, kind, q: oid, ...(h.hide ? { hide: h.hide } : {}), ...(h.hint ? { hint: h.hint } : {}) };
  },
};

export const ADMIN_S33 = {
  async 'ct.nudge'(S, b) {
    if (!b._au?.admin) return { err: 'role' };
    return contestNudge(S);
  }, // 11.10: musobaqa paytida qatnashmaganlarga eslatma (bir marta)
  // Konstruktor: turlar, chegaralar, shablonlar (taxminiy daqiqa bilan). gr yoki fan; mid (JH) / ts (arena) berilsa — mavjud elementlarga moslanadi
  async 'ses.tpl'(S, b) {
    const A = arenaOfGr(b.gr) || arenaOfFan(b.fan),
      fan = A ? A.id : 'jh',
      fk = fkOf(fan);
    const tp = A ? [...new Set((Array.isArray(b.ts) ? b.ts : []).map(String).filter(t => A.T[t]))] : null;
    const av = avail(fan, A ? '' : String(b.mid || ''), tp);
    return {
      ok: 1,
      fan,
      max: 5,
      zLast: fk === 'jh' ? 1 : 0,
      adv: ADV / 1000,
      kinds: Object.entries(LIM[fk]).map(([k, [lo, hi, d]]) => ({
        k,
        ic: KMETA[fk][k][0],
        n: KMETA[fk][k][1],
        u: KMETA[fk][k][2],
        min: lo,
        max: hi,
        def: d,
        sec: SEC[fk][k],
        ...(av[k] != null ? { av: av[k] } : {}),
      })),
      tpl: tplFor(fan, A ? '' : String(b.mid || ''), tp),
      auto: { id: 'avto', n: 'Avto' },
    };
  },
  // «Mening rejalarim» (egasi bo'yicha, ≤ 20) + har fanda oxirgi ishlatilgan reja
  async 'ses.plans'(S, b) {
    const own = ownerOf(b._au),
      L = (await S.get('spl_' + own)) || [],
      f = b.fan ? String(b.fan) : '';
    const last = {};
    for (const fan of ['jh', ...ARENAS.map(a => a.id)]) {
      const p = await S.get('lp33_' + own + '_' + fan);
      if (p) last[fan] = { plan: p, min: estMin(fan, p) };
    }
    return {
      ok: 1,
      list: L.filter(x => !f || x.fan === f).map(x => ({ ...x, min: estMin(x.fan, x.plan) })),
      last,
      max: 20,
    };
  },
  async 'ses.plan.save'(S, b) {
    const own = ownerOf(b._au),
      fan = arenaOfFan(b.fan) ? String(b.fan) : 'jh',
      plan = normPlan(fan, b.plan);
    const n = strML(b.name, 40).replace(/\n/g, ' ').trim();
    if (!n) return { err: 'name' };
    if (plan.length < (fan === 'jh' ? 2 : 1)) return { err: 'plan' };
    const L = (await S.get('spl_' + own)) || [],
      old = b.id ? L.find(x => x.id === String(b.id)) : null;
    if (old) Object.assign(old, { n, fan, plan, ts: now() });
    else {
      if (L.length >= 20) return { err: 'full' };
      L.push({ id: rnd(6), n, fan, plan, ts: now() });
    }
    await S.set('spl_' + own, L);
    const x = old || L[L.length - 1];
    return { ok: 1, plan: { ...x, min: estMin(fan, plan) } };
  },
  async 'ses.plan.del'(S, b) {
    const own = ownerOf(b._au),
      L = (await S.get('spl_' + own)) || [],
      M = L.filter(x => x.id !== String(b.id || ''));
    if (M.length === L.length) return { err: 'none' };
    await S.set('spl_' + own, M);
    return { ok: 1 };
  },

  // Pult buyrug'i — xonaning RoomHub'ida navbat bilan bajariladi
  async 'ses.cmd'(S, b) {
    const room = roomCode(b.room);
    if (!room) return { err: 'room' };
    if (S.hub && S.hub.code === room) return S.hub.lock(() => runCmd(S, { ...b, room }));
    const h = hub(S, room);
    if (!h) return runCmd(S, { ...b, room });
    const res = await h.fetch('https://hub/cmd?room=' + room, {
      method: 'POST',
      body: JSON.stringify({ c: b.c, at: b.at, v: b.v, left: b.left }),
    });
    return res.json();
  },
  // Pult ma'lumoti: holat, joriy savol (to'g'ri javob bilan — faqat ustozga), javob berganlar, javob bermaganlar (ism-ism), ilovadan chiqqanlar
  async 'ses.pult'(S, b) {
    const room = roomCode(b.room);
    S.cache.delete('rm_' + room);
    const r = await S.get('rm_' + room);
    if (!r) return { err: 'room' };
    const P = await people(S, r),
      q = QA[P.oid];
    const { results: hr } = await S.db
      .prepare("SELECT json_extract(a, '$.k') k, COUNT(*) n FROM log WHERE room = ? AND kind = 'help' GROUP BY k")
      .bind(room)
      .all();
    const hp = { hp5: hr.find(x => x.k === '50')?.n || 0, hpn: hr.find(x => x.k === 'hint')?.n || 0 };
    let bd = 0;
    try {
      const h = hub(S, room);
      if (h) bd = (await (await h.fetch('https://hub/info?room=' + room)).json()).v || 0;
    } catch {}
    const left = r.ph === 'q' && P.oid ? (r.pz ? r.pzLeft || 0 : Math.max(0, r.dl - now())) : 0;
    // 13.10 (QARORLAR-QUIZ-NURPAY 50, 82): javob berganlar — ism, vaqt, to'g'ri/xato; A/B/C/D taqsimoti
    const al = [],
      dist = {};
    if (r.ph === 'q' && P.oid) {
      const { results: ar } = await S.db
        .prepare("SELECT name, a, ms, ok FROM log WHERE room = ? AND kind = 'ans' AND q = ? ORDER BY ms LIMIT 200")
        .bind(room, P.oid)
        .all();
      for (const x of ar) {
        al.push({ n: x.name, ms: x.ms, ok: Number(x.ok) >= 0.5 ? 1 : 0 });
        const k = String(x.a);
        dist[k] = (dist[k] || 0) + 1;
      }
    }
    return {
      ok: 1,
      al,
      dist,
      lv: r.lv || 0,
      gr: r.gr,
      ...(r.odk ? { odk: r.odk, ods: r.ods ? 1 : 0, odp: r.odp || [] } : {}),
      ...(r.lec ? { lec: r.lec } : {}),
      mid: r.mid,
      mnom: MNOM[r.mid] || r.mid,
      fan: r.fan || 'jh',
      plan: r.plan || null,
      st: pstate(r),
      q: q
        ? {
            ...publicQuestion(q),
            sec: Math.round((q.sec || 60) * (q.g === 'B' ? 1 : TIME_X)),
            c: q.c,
            iz: q.iz,
            sx: q.sx || '',
            d: q.d || 0,
            left,
            bonus: P.oid === r.bonus && revealed(r) ? 1 : 0,
          }
        : null,
      cnt: { ans: P.ans, act: P.act, ok: P.ok, all: P.list.length, ...hp },
      ...(r.ph === 'q' && r.duel?.cur?.sw && r.duel.s === STAGES[r.si] ? { duel: r.duel.cur } : {}), // v33: hp5 / hpn — seminarda ishlatilgan 50/50 va maslahatlar
      miss:
        r.ph === 'q' && P.oid
          ? P.list
              .filter(p => p.ex < 3 && !p.an && !(r.duel?.cur?.on && !r.duel.cur.on.includes(p.t)))
              .map(p => ({ n: p.n, t: p.t, sids: p.sids }))
          : [],
      out: P.list
        .filter(p => p.ex > 0)
        .sort((a, b2) => b2.lt - a.lt)
        .map(p => ({ n: p.n, t: p.t, ex: p.ex, lt: p.lt, lock: p.ex >= 3 ? 1 : 0, sids: p.sids })),
      bd,
      res: r.ph === 'se' ? r.res?.[STAGES[r.si]] || null : null,
    };
  },
  // «👀 Ustoz kuzatyapti» — talaba ilovasiga ovozsiz signal (xona WebSocket'i orqali; bot xabari emas)
  async 'ses.watch'(S, b) {
    const room = roomCode(b.room),
      sids = [...new Set((Array.isArray(b.sids) ? b.sids : [b.sid]).map(cleanSid).filter(Boolean))].slice(0, 10);
    if (!room) return { err: 'room' };
    if (!sids.length) return { err: 'sid' };
    if (S.hub && S.hub.code === room) return { ok: 1, n: S.hub.signal(sids) };
    const h = hub(S, room);
    if (!h) return { err: 'hub' };
    return (await h.fetch('https://hub/sig?room=' + room, { method: 'POST', body: JSON.stringify({ sids }) })).json();
  },
  // Dars hisoboti (panel): yakunlangan xona — arxiv yozuvidan, davom etayotgan — joriy holatdan
  async 'ses.report'(S, b) {
    const r = await S.get('rm_' + roomCode(b.room));
    if (!r) return { err: 'room' };
    const rec =
      (r.ended && (await loadRecord(S, r.aid || archId(r)))) || (await buildRecord(S, r, await logRows(S.db, r.room)));
    const x = await semReport(S, rec, r);
    return { ok: 1, ...x, text: reportText(x) };
  },
  // 7) Zaif mavzular xaritasi: mavzu × guruh to'g'ri javob ulushi (oxirgi `days` kun seminarlari, log jadvalidan; 1 soat kesh)
  async 'sem.weak'(S, b) {
    const au = b._au || {},
      mine = au.admin ? [...GROUPS, ...[...SYS_GRS].filter(g => g !== 'MEHMON')] : au.groups || []; // 15.11: fan seminarlari (DHN, XOH…) — tizim kodlari, ro'yxatda yo'q
    const G = mine.filter(g => !b.gr || g === String(b.gr)),
      days = Math.max(1, Math.min(60, Number(b.days) || 14));
    if (!G.length) return { err: 'role' };
    const ck = 'swk_' + (await sha(G.join(',') + '|' + days)).slice(0, 24),
      c = await S.get(ck);
    if (c && now() - c.ts < 3600e3 && !Number(b.fresh)) return { ok: 1, ...c.d, ts: c.ts, cached: 1 };
    const rooms = new Map();
    for (let i = 0; i < G.length; i += 80) {
      const part = G.slice(i, i + 80),
        { results } = await S.db
          .prepare(
            `SELECT gr, json_extract(json, '$.room') room FROM arch WHERE ts >= ? AND gr IN (${part.map(() => '?').join(',')})`,
          )
          .bind(now() - days * 864e5, ...part)
          .all();
      for (const x of results) if (x.room) rooms.set(x.room, x.gr);
    }
    const RL = [...rooms.keys()],
      m = {};
    for (let i = 0; i < RL.length; i += 80) {
      const part = RL.slice(i, i + 80),
        { results } = await S.db
          .prepare(
            `SELECT room, q, COUNT(*) n, SUM(ok) ok FROM log WHERE kind = 'ans' AND room IN (${part.map(() => '?').join(',')}) GROUP BY room, q`,
          )
          .bind(...part)
          .all();
      for (const x of results) {
        const q = QA[x.q];
        if (!q) continue;
        const t = q.fan ? q.m : String(q.st || '').slice(0, 3),
          g = rooms.get(x.room);
        if (!t) continue;
        const cell = ((m[t] = m[t] || {})[g] = m[t][g] || [0, 0]);
        cell[0] += x.n;
        cell[1] += Number(x.ok) || 0;
      }
    }
    const tname = t => MNOM[t] || ARENAS.find(A => A.T[t])?.T[t] || t;
    const topics = Object.keys(m)
      .sort()
      .map(t => {
        const v = Object.values(m[t]),
          n = v.reduce((a, x) => a + x[0], 0),
          ok = v.reduce((a, x) => a + x[1], 0);
        return {
          id: t,
          n: tname(t),
          fan: ARENAS.find(A => A.T[t])?.id || 'jh',
          a: n,
          pct: n ? Math.round((ok / n) * 100) : null,
        };
      });
    const M = Object.fromEntries(
      Object.entries(m).map(([t, row]) => [
        t,
        Object.fromEntries(Object.entries(row).map(([g, [n, ok]]) => [g, { n, pct: Math.round((ok / n) * 100) }])),
      ]),
    );
    const weak = Object.entries(M)
      .flatMap(([t, row]) =>
        Object.entries(row)
          .filter(([, v]) => v.n >= 5)
          .map(([g, v]) => ({ t, n: tname(t), gr: g, pct: v.pct })),
      )
      .sort((a, x) => a.pct - x.pct)
      .slice(0, 3);
    const d = { groups: G, days, topics, m: M, weak, rooms: RL.length };
    await S.set(ck, { ts: now(), d });
    return { ok: 1, ...d, ts: now() };
  },
  // 8) Talabaga 1 bosishda maqtov (k:'p') / eslatma (k:'r'): dry — tayyor matn; aks holda bot DM (ustoz tahrirlagan matn)
  async 'stud.nudge'(S, b) {
    const au = b._au || {},
      own = ownerOf(au),
      gr = String(b.gr || ''),
      k = b.k === 'r' ? 'r' : 'p',
      name = String(b.name || '').trim();
    if (!name) return { err: 'name' };
    const { results } = await S.db
      .prepare("SELECT tg, name, lang FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND gr = ?")
      .bind(gr)
      .all();
    const u = results.find(x => simKey(x.name) === simKey(name));
    if (!u) return { err: 'nf' };
    const text0 = nudgeText(k, u.name, b.pct, b.topic, u.lang); // talaba tilida — ustoz oldindan ko'radi va tahrirlaydi
    if (Number(b.dry)) return { ok: 1, name: u.name, text: text0 };
    const text = strML(b.text || text0, 700).trim();
    if (text.length < 2) return { err: 'text' };
    const rk = 'ndg_' + own + '_' + u.tg,
      last = Number(await S.get(rk, 0)) || 0;
    if (now() - last < NUDGE_GAP) return { err: 'often', next: last + NUDGE_GAP };
    const dk = 'ndc_' + own + '_' + dayTK(),
      dn = Number(await S.get(dk, 0)) || 0;
    if (dn >= NUDGE_DAY) return { err: 'limit' };
    if (!hasBot(S)) return { err: 'bot' };
    if (quietTK()) return { err: 'quiet' }; // 16.11: 22:00–08:00 talabaga xabar yo'q (umumiy me'yor)
    if (!(await capTake(S, u.tg, 'norm'))) return { err: 'cap' };
    await S.set(rk, now());
    await S.set(dk, dn + 1);
    await enqueue(S, [
      {
        m: 'sendMessage',
        p: { chat_id: u.tg, text: (k === 'p' ? '👏' : '🔔') + ' ' + rtx(u.lang).from + '\n\n' + text },
      },
    ]);
    const L = (await S.get('ndl_' + gr)) || [];
    L.push({ ts: now(), by: au.admin ? 'Admin' : au.name || '', n: u.name, k, x: text.slice(0, 300) });
    await S.set('ndl_' + gr, L.slice(-100));
    return { ok: 1, name: u.name };
  },
  async 'stud.nudge.log'(S, b) {
    return { ok: 1, list: ((await S.get('ndl_' + String(b.gr || ''))) || []).slice().reverse() };
  },
};
