// v15 (05.10.2026): talabalar faolligi + liga tiklash (o'qituvchi qarori: «arxiv + serverdan hammaning natijasini tiklang,
// kim faol, kim yo'qligini ko'ray»). Manbalar:
//   arch  — seminar yozuvlari (studs[{n,tm,p,ok,mvp?,ex?}], void, adj, att)
//   log   — jonli xona jurnali (join/ans, har javob: q, ok, ms, ts). Arxivga tushmay qolgan xonalar ham shu yerda
//   prog  — yakka mashq (xp), act — kunlik faollik (bot quiz, kunlik 5 savol, mashq, imtihon, musobaqa, duel, detektiv)
//   qans  — bot quiz javoblari (tg -> tg_user.pk), cres — yakshanba musobaqasi, duel
//   cfg_<gr>.rosterList — o'qituvchi tasdiqlagan ro'yxat (ism variantlari shu ro'yxatga birlashtiriladi)
//
// ===== FORMULALAR (shtabda ham «ℹ Usul» ostida ko'rsatiladi: METHOD) =====
// Seminar balli (100 ballik shkala, 05.10 qarori):
//   har bosqich (BLITS a, BRIFING b, EKSPERTIZA c, KARTOTEKA d, VERDIKT z) = 20 × Σ(to'g'ri javob × (1 + 0,1 × tezlik)) / ko'rilgan savollar
//   tezlik = 1 − ms / (savol vaqti), 0..1 — ya'ni tezlik bonusi ≤ +10% (bosqich maksimal 22).
//   «ko'rilgan savollar» — talaba qo'shilgandan KEYIN berilgan (yoki u javob bergan) savollar; bekor qilingan (void) savollar hisobga olinmaydi.
//   seminar = 5 × (talaba qatnashgan bosqichlar ballarining o'rtachasi) → 0..100 (tezlik bonusi ichida: bosqich ÷ 1,1).
//   Bir kunda bir guruhda bir nechta xona bo'lsa (qayta ochilgan/ikki mavzu) — bitta seminar (sessiya); ball = talaba qatnashgan xonalar o'rtachasi.
//   Arxivda bor, lekin jurnali (log) yo'q yozuvlar uchun taxminiy: ok-satr (1/0/-) bosqichlarga qs[].t matni orqali savol id ga moslanadi;
//   «ko'rilgan» = birinchi javob berilgan pozitsiyadan keyingi barcha savollar; tezlik eski ball p dan tiklanadi:
//   p = Σ asos×(1+0,5×tezlik)/10 (asos 10/20/30 qiyinlik bo'yicha) ⇒ o'rtacha tezlik = (10p/Σasos − 1)/0,5.
// Jamoa ligasi: har seminarda jamoa balli = a'zolar seminar ballarining o'rtachasi (+ arxivdagi qo'lda tuzatish adj); cum = yig'indi.
// Shaxsiy liga: LP = Σ seminar ballari + 3 × MVP (eng yaxshi ishtirokchi, studs[].mvp) + 1 × mustaqil ishdagi har to'g'ri javob (act.ok).
//   (prog.xp alohida ko'rsatiladi, LP ga qo'shilmaydi: 03.10 dan beri mashq javoblari act ga ham yoziladi — ikki marta sanalmasin.)
// Holat:
//   nofaol — oxirgi 2 seminarni o'tkazib yuborgan VA 7 kundan beri hech qanday faollik yo'q (seminar, quiz, mashq, musobaqa);
//   sust   — yuqoridagilardan bittasi, yoki seminarlarga qatnashish < 50%;
//   faol   — qolganlar. Faqat mashq guruhi (cfg.ponly, masalan MEHMON): 7 kun faolliksiz — sust, 14 kun — nofaol.
import { simKey, canonName, translit } from './names.mjs';
import { QA as Q, GROUPS, isGroup, MNOM, TIME_X } from './game.mjs';
import { groupCfg, resolveTeam } from './group.mjs';
import { now, dayTK, miniUrl } from './util.mjs';
import { enqueue } from './outbox.mjs';
import { capTake } from './engage.mjs';
import { contentGr, grMems, grSql, memCond, legacyName } from './mem.mjs';

const DAY = 864e5,
  MIN_PEOPLE = 5,
  MIN_Q = 5,
  MIN_ANS = 0.3,
  MVP_PTS = 3,
  STAGE_MAX = 20,
  SPEED_BONUS = 0.1;
const STG = ['a', 'b', 'c', 'd', 'z', 'T', 'J', 'D']; // v15: o'yin bosqichlari (tasnif, juftlash, duel) — alohida guruh
const XPD = { 1: 10, 2: 20, 3: 30 };
const r1 = x => Math.round(x * 10) / 10;
const iso = s => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? String(s) : '');

export const METHOD = {
  seminar:
    'Har bosqich 20 ball = 20 × Σ(to‘g‘ri × (1 + 0,1 × tezlik)) / ko‘rilgan savollar ÷ 1,1; eng tez va to‘liq to‘g‘ri — 20; seminar = 5 × qatnashgan bosqichlar o‘rtachasi (0–100). Kech qo‘shilgan — faqat qo‘shilgandan keyingi savollar. Jurnali yo‘q arxiv yozuvi — ok-satr va eski balldan taxminiy.',
  team: 'Jamoa balli seminarda = a’zolar seminar ballari o‘rtachasi (+ qo‘lda tuzatish); liga = yig‘indi.',
  personal:
    'Shaxsiy liga = Σ seminar ballari + 3 × eng yaxshi ishtirokchi + mustaqil ishdagi har to‘g‘ri javob (bot quiz, kunlik savollar, mashq, imtihon, musobaqa, duel).',
  status:
    'nofaol — oxirgi 2 seminarda yo‘q VA 7 kun faolliksiz; sust — shulardan biri yoki qatnashish < 50%; faol — qolganlar. Faqat mashq guruhi: 7 kun — sust, 14 kun — nofaol.',
};

// ---------------- ismlar: variantlarni bitta talabaga birlashtirish ----------------
const DROP_W = new Set(['ogli', 'ugli', 'qizi', 'kizi', 'o‘g‘li']);
// Solishtirish uchun so'z: lotin, kichik, tutuqsiz; h→x (sh/ch dan tashqari), qo'sh harflar bitta
export const normWord = w =>
  translit(w)
    .toLowerCase()
    .replace(/[ʻʼ'‘’`´.]/g, '')
    .replace(/(^|[^sc])h/g, '$1x')
    .replace(/(.)\1+/g, '$1');
export const nameWords = s =>
  String(s || '')
    .trim()
    .split(/[\s-]+/)
    .map(normWord)
    .filter(w => w.length >= 2 && !DROP_W.has(w));
function lev(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++)
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}
export function wordEq(x, y) {
  if (x === y) return true;
  const m = Math.min(x.length, y.length);
  if (m < 4) return false;
  const d = Math.abs(x.length - y.length) <= 2 ? lev(x, y) : 9;
  if (d <= 1 || (m >= 7 && d <= 2)) return true;
  return m >= 5 && (x.startsWith(y) || y.startsWith(x)); // Jasur ~ Jasurbek, Jamshid ~ Jamshidbek
}
// Ikki to'liq ism bir kishimi: qisqasidagi har so'z uzunidagi alohida so'zga mos (tartib muhim emas; ota ismi qo'shimcha bo'lishi mumkin)
export function nameMatch(a, b) {
  const A = Array.isArray(a) ? a : nameWords(a),
    B = Array.isArray(b) ? b : nameWords(b);
  const [s, l] = A.length <= B.length ? [A, B] : [B, A];
  if (s.length < 2) return false;
  const used = new Set();
  for (const w of s) {
    const j = l.findIndex((v, k) => !used.has(k) && wordEq(w, v));
    if (j < 0) return false;
    used.add(j);
  }
  return true;
}

// raw: [{name, src, pk?, tg?, team?}] ; roster: [{name, team}] | [] → { people[], of(name) -> person }
export function buildPeople(roster, raw) {
  const byKey = new Map(),
    people = [];
  const mk = (name, team, inRoster) => {
    const p = {
      id: people.length,
      name: canonName(name),
      team: team || '',
      inRoster,
      keys: new Set(),
      words: nameWords(name),
      variants: new Map(),
      pks: new Set(),
      tgs: new Set(),
      src: new Set(),
      tgName: '',
    };
    people.push(p);
    return p;
  };
  for (const r of roster || []) {
    const k = simKey(r.name);
    if (!k || byKey.has(k)) continue;
    const p = mk(r.name, r.team, true);
    p.keys.add(k);
    byKey.set(k, p);
  }
  const rosterP = people.slice();
  // noyob kalitlar
  const ent = new Map();
  for (const x of raw) {
    const nm = String(x.name || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!nm) continue;
    const k = simKey(nm);
    if (!k) continue;
    const e = ent.get(k) || { k, names: new Map(), items: [] };
    e.names.set(nm, (e.names.get(nm) || 0) + 1);
    e.items.push(x);
    ent.set(k, e);
  }
  const attach = (p, e) => {
    p.keys.add(e.k);
    byKey.set(e.k, p);
    for (const [n, c] of e.names) p.variants.set(n, (p.variants.get(n) || 0) + c);
    for (const x of e.items) {
      p.src.add(x.src);
      if (x.pk) p.pks.add(x.pk);
      if (x.tg) p.tgs.add(x.tg);
      if (x.tgName && !p.tgName) p.tgName = x.tgName;
    }
  };
  const single = [],
    rest = [];
  for (const e of ent.values()) {
    if (byKey.has(e.k)) {
      attach(byKey.get(e.k), e);
      continue;
    }
    const w = nameWords([...e.names.keys()][0]);
    if (w.length < 2) {
      single.push(e);
      continue;
    }
    const hit = rosterP.filter(p => nameMatch(w, p.words));
    if (hit.length === 1) {
      attach(hit[0], e);
      continue;
    }
    rest.push({ e, w });
  }
  // ro'yxatda yo'q ismlar: o'zaro birlashtirish (ko'p uchragan variant birinchi)
  rest.sort(
    (a, b) => [...b.e.names.values()].reduce((s, c) => s + c, 0) - [...a.e.names.values()].reduce((s, c) => s + c, 0),
  );
  for (const { e, w } of rest) {
    const hit = people.filter(p => !p.inRoster && nameMatch(w, p.words));
    if (hit.length === 1) {
      attach(hit[0], e);
      continue;
    }
    const p = mk([...e.names.entries()].sort((a, b) => b[1] - a[1])[0][0], '', false);
    p.words = w;
    attach(p, e);
  }
  // bitta so'zli ism (masalan «Shohrux», «жамшидбек»): faqat bitta talabaning so'ziga mos kelsa
  for (const e of single) {
    const w = nameWords([...e.names.keys()][0]);
    const hit = w.length === 1 ? people.filter(p => p.words.length >= 2 && p.words.some(v => wordEq(w[0], v))) : [];
    if (hit.length === 1) {
      attach(hit[0], e);
      continue;
    }
    const p = mk([...e.names.keys()][0], '', false);
    p.one = 1;
    attach(p, e);
  }
  // ko'rinadigan ism: ro'yxat > Telegram > eng ko'p uchragan (kamida 2 so'zli)
  for (const p of people) {
    if (p.inRoster) continue;
    const best = [...p.variants.entries()].filter(([n]) => n.split(' ').length >= 2).sort((a, b) => b[1] - a[1])[0];
    p.name = canonName(p.tgName || (best ? best[0] : p.name));
  }
  const of = name => byKey.get(simKey(name)) || null;
  return { people, of };
}

// ---------------- seminar balli (100 ballik) ----------------
const qStage = id => {
  const q = Q[id];
  return q ? String(q.st || '').slice(3) || 'a' : null;
};
const qLim = id => (Q[id]?.sec || 45) * 1000 * TIME_X; // 23.10: jonli dars vaqti ×1,5
const spdOf = (id, ms) => {
  ms = Number(ms) || 0;
  const lim = qLim(id);
  return ms > 0 && ms < lim ? 1 - ms / lim : 0;
};

// Bitta xona jurnali bo'yicha: rows [{kind, sid, name, team, q, ok, ms, ts}] (id tartibida); of(name) → person
// → Map(personId → {score, st:{a:{seen,ok,pts}}, n, ok, team, join, ex})
export function roomScores(rows, of, voidIds = []) {
  const vd = new Set(voidIds),
    first = new Map(),
    per = new Map();
  const P = x => {
    const p = of(x.name);
    if (!p) return null;
    let s = per.get(p.id);
    if (!s) per.set(p.id, (s = { p, join: Infinity, team: '', ans: new Map(), ex: 0 }));
    return s;
  };
  for (const x of rows) {
    const s = P(x);
    if (!s) continue;
    if (x.kind === 'join') {
      s.join = Math.min(s.join, x.ts);
      if (x.team) s.team = x.team;
      continue;
    }
    if (x.kind === 'exit') {
      s.ex++;
      continue;
    }
    if (x.kind !== 'ans' || !Q[x.q] || vd.has(x.q)) continue;
    if (!first.has(x.q)) first.set(x.q, x.ts);
    s.join = Math.min(s.join, x.ts);
    if (!s.team && x.team) s.team = x.team;
    const a = s.ans.get(x.q); // bir kishi ikki qurilmadan — to'g'risi hisoblanadi
    const o = Math.max(0, Math.min(1, Number(x.ok) || 0)); // v15: juftlash — qisman
    if (!a || a.ok < o) s.ans.set(x.q, { ok: o, ms: x.ms });
  }
  const byStage = {};
  for (const [q, t] of first) (byStage[qStage(q)] = byStage[qStage(q)] || []).push({ q, t });
  const out = new Map();
  for (const s of per.values()) {
    const st = {};
    let sum = 0,
      np = 0,
      n = 0,
      ok = 0;
    for (const g of STG) {
      const L = byStage[g];
      if (!L) continue;
      const seen = L.filter(x => s.ans.has(x.q) || x.t >= s.join - 3000);
      if (!seen.length) continue;
      let w = 0,
        k = 0;
      for (const x of seen) {
        const a = s.ans.get(x.q);
        if (a) n++;
        if (a?.ok) {
          k += a.ok;
          w += a.ok * (1 + SPEED_BONUS * spdOf(x.q, a.ms));
        }
      }
      const pts = (STAGE_MAX * w) / seen.length / (1 + SPEED_BONUS);
      st[g] = { seen: seen.length, ok: k, pts: r1(pts) };
      sum += pts;
      np++;
      ok += k;
    }
    out.set(s.p.id, { score: np ? r1((5 * sum) / np) : null, st, n, ok, team: s.team, join: s.join, ex: s.ex });
  }
  return out;
}

// Arxiv yozuvi (jurnalsiz): ok-satr + qs matnlari → taxminiy ball. Map(personId → {...})
const TX = new Map();
function textIdx(mid) {
  if (TX.has(mid)) return TX.get(mid);
  const m = new Map();
  for (const id in Q) {
    const q = Q[id];
    if (q.m === mid)
      m.set(
        String(q.t || '')
          .replace(/\[\[(.+?)\]\]/g, '$1')
          .slice(0, 120),
        id,
      );
  }
  TX.set(mid, m);
  return m;
}
export function archScores(rec, of) {
  const idx = textIdx(rec.mid),
    ids = (rec.qs || []).map(q => idx.get(q.t) || null),
    vd = new Set(rec.void || []);
  const out = new Map();
  for (const s of rec.studs || []) {
    const p = of(s.n);
    if (!p) continue;
    const ok = String(s.ok || ''),
      f = ok.search(/[01]/);
    if (f < 0) {
      out.set(p.id, {
        score: null,
        st: {},
        n: 0,
        ok: 0,
        team: s.tm,
        ex: Number(s.ex) || 0,
        mvp: Number(s.mvp) || 0,
        est: 1,
      });
      continue;
    }
    let base = 0;
    for (let i = 0; i < ok.length; i++) if (ok[i] === '1') base += XPD[Q[ids[i]]?.d] || 30;
    const spd = base ? Math.max(0, Math.min(1, (((Number(s.p) || 0) * 10) / base - 1) / 0.5)) : 0,
      mult = 1 + SPEED_BONUS * spd;
    const st = {};
    let sum = 0,
      np = 0,
      n = 0,
      k = 0;
    const known = ids.some(Boolean);
    for (let i = f; i < ok.length; i++) {
      if (ids[i] && vd.has(ids[i])) continue;
      const g = known ? qStage(ids[i]) || 'a' : 'a',
        x = st[g] || (st[g] = { seen: 0, ok: 0, pts: 0 });
      x.seen++;
      if (ok[i] !== '-') n++;
      if (ok[i] === '1') {
        x.ok++;
        k++;
      }
    }
    for (const g in st) {
      const x = st[g];
      x.pts = r1((STAGE_MAX * x.ok * mult) / x.seen / (1 + SPEED_BONUS));
      sum += (STAGE_MAX * x.ok * mult) / x.seen / (1 + SPEED_BONUS);
      np++;
    }
    out.set(p.id, {
      score: np ? r1((5 * sum) / np) : null,
      st,
      n,
      ok: k,
      team: s.tm,
      ex: Number(s.ex) || 0,
      mvp: Number(s.mvp) || 0,
      est: 1,
    });
  }
  return out;
}

// ---------------- ma'lumotlarni yig'ish ----------------
async function chunked(S, sql, list, n = 90) {
  const out = [];
  for (let i = 0; i < list.length; i += n) {
    const part = list.slice(i, i + n);
    const { results } = await S.db
      .prepare(sql.replace('(?)', '(' + part.map(() => '?').join(',') + ')'))
      .bind(...part)
      .all();
    out.push(...results);
  }
  return out;
}

// Har guruh uchun ism kalitlari va so'zlari (xonani guruhga bog'lash uchun)
async function groupIndex(S, cfgs) {
  const K = {},
    W = {};
  const add = (g, name) => {
    if (!g || !name) return;
    (K[g] = K[g] || new Set()).add(simKey(name));
    const w = (W[g] = W[g] || new Set());
    for (const x of nameWords(name)) if (x.length >= 4) w.add(x);
  };
  const { results: pr } = await S.db
    .prepare("SELECT k FROM prog WHERE k LIKE 'a:%' AND k NOT IN (SELECT pk FROM mem)")
    .all(); // eski (a'zolikka kirmagan) profillar
  for (const r of pr) {
    const m = r.k.match(/^a:([^:]+):(.+)$/);
    if (m) add(m[1], m[2]);
  }
  const { results: tu } = await S.db.prepare('SELECT fan, gr, name FROM mem').all(); // v31: a'zolik
  for (const r of tu) add(contentGr(r), r.name);
  for (const [g, c] of Object.entries(cfgs)) for (const x of c.rosterList || []) add(g, x.name);
  return { K, W };
}

// Barcha xonalar → guruh: arxiv > xona yozuvi (rm_) > ismlar bo'yicha taxmin
export async function roomGroups(S) {
  const cfgs = {};
  for (const g of GROUPS) cfgs[g] = await groupCfg(S, g);
  const { results: rs } = await S.db
    .prepare("SELECT room, MIN(ts) t0, MAX(ts) t1, SUM(kind = 'ans') a FROM log GROUP BY room")
    .all();
  const { results: jn } = await S.db.prepare("SELECT room, name, team FROM log WHERE kind = 'join'").all();
  const { results: ar } = await S.db.prepare("SELECT id, gr, ts, json_extract(json, '$.room') room FROM arch").all();
  const arch = new Map();
  for (const a of ar) if (a.room && !arch.has(a.room)) arch.set(a.room, a);
  const rmRows = await chunked(
    S,
    "SELECT k, json_extract(v, '$.gr') gr, json_extract(v, '$.ended') e, json_extract(v, '$.mid') mid FROM kv WHERE k IN (?)",
    rs.map(r => 'rm_' + r.room),
  );
  const rm = new Map(rmRows.map(r => [r.k.slice(3), r]));
  const names = new Map();
  for (const j of jn) {
    const m = names.get(j.room) || new Map();
    m.set(simKey(j.name), j);
    names.set(j.room, m);
  }
  const idx = await groupIndex(S, cfgs);
  const out = new Map();
  for (const r of rs) {
    const ppl = names.get(r.room) || new Map(),
      n = ppl.size;
    const x = { room: r.room, t0: r.t0, t1: r.t1, a: r.a, n, gr: '', how: '', live: 0 };
    const A = arch.get(r.room),
      R = rm.get(r.room);
    if (R && !R.e) x.live = 1;
    if (A && isGroup(A.gr)) Object.assign(x, { gr: A.gr, how: 'arch', aid: A.id });
    else if (R?.gr && isGroup(R.gr)) Object.assign(x, { gr: R.gr, how: 'room', mid: R.mid });
    else {
      let best = '',
        bs = 0,
        sec = 0;
      for (const g of GROUPS) {
        const K = idx.K[g] || new Set(),
          W = idx.W[g] || new Set(),
          c = cfgs[g];
        let s = 0;
        for (const [k, j] of ppl) {
          if (K.has(k)) s += 1;
          else if (nameWords(j.name).filter(w => W.has(w)).length >= 2) s += 0.6;
          const t = String(j.team || '').toUpperCase();
          if (
            t &&
            ((c.teams || []).includes(t) || (c.ren || {})[t]) &&
            !GROUPS.some(h => h !== g && ((cfgs[h].teams || []).includes(t) || (cfgs[h].ren || {})[t]))
          )
            s += 0.3;
        }
        if (s > bs) {
          sec = bs;
          bs = s;
          best = g;
        } else if (s > sec) sec = s;
      }
      if (best && bs >= Math.max(2, 0.3 * n))
        Object.assign(x, { gr: best, how: 'names', conf: r1(bs / Math.max(1, n)), alt: r1(sec / Math.max(1, n)) });
    }
    x.test = n < MIN_PEOPLE ? 1 : 0;
    out.set(r.room, x);
  }
  // jurnali yo'q arxiv yozuvlari ham
  for (const a of ar)
    if (a.room && !out.has(a.room) && isGroup(a.gr))
      out.set(a.room, { room: a.room, t0: a.ts, t1: a.ts, a: 0, n: 0, gr: a.gr, how: 'arch', aid: a.id, nolog: 1 });
  out.idx = idx; // guruhlar ism kalitlari (boshqa guruh mehmonlarini ajratish uchun)
  return out;
}

// Guruh hisobotining yadrosi (act.report, act.inactive, liga.rebuild, inactiveWeekly shu funksiyadan foydalanadi)
export async function groupActivity(S, gr, { from = '', to = '', rooms = null } = {}) {
  const cfg = await groupCfg(S, gr),
    roster = cfg.rosterList || [],
    t = now();
  rooms = rooms || (await roomGroups(S));
  const mine = [...rooms.values()].filter(x => x.gr === gr && !x.test);
  // xonalar → seminar sessiyalari (guruh + Toshkent kuni)
  const ses = new Map();
  for (const x of mine) {
    const d = dayTK(x.t0);
    if ((from && d < from) || (to && d > to)) continue;
    const s = ses.get(d) || { d, rooms: [] };
    s.rooms.push(x);
    ses.set(d, s);
  }
  const roomList = [...ses.values()].flatMap(s => s.rooms);
  const logRows = roomList.length
    ? await chunked(
        S,
        'SELECT room, kind, sid, name, team, q, ok, ms, ts FROM log WHERE room IN (?) ORDER BY id',
        roomList.map(x => x.room),
      )
    : [];
  const recs = new Map();
  for (const r of await chunked(
    S,
    'SELECT id, json FROM arch WHERE id IN (?)',
    roomList.filter(x => x.aid).map(x => x.aid),
  )) {
    try {
      recs.set(r.id, JSON.parse(r.json));
    } catch {}
  }
  const byRoom = new Map();
  for (const r of logRows) {
    const L = byRoom.get(r.room) || [];
    L.push(r);
    byRoom.set(r.room, L);
  }

  // ismlar: ro'yxat + seminarlar + profillar + Telegram + faollik
  const raw = [];
  for (const r of logRows) if (r.kind === 'join' || r.kind === 'ans') raw.push({ name: r.name, src: 'sem' });
  for (const rec of recs.values()) {
    for (const s of rec.studs || []) raw.push({ name: s.n, src: 'sem' });
    for (const n of Object.keys(rec.att || {})) raw.push({ name: n, src: 'sem' });
  }
  // v31: guruh a'zolari — a'zolik (mem) + hali a'zolikka kirmagan eski a:<gr>: profillar; ism — a'zolikdan
  const [gs, ...gb] = grSql('k', gr),
    [gp, ...gpb] = grSql('pk', gr),
    mems = await grMems(S, gr),
    nm = new Map(mems.map(m => [m.pk, m.name]));
  const nameOf = pk => nm.get(pk) ?? legacyName(pk);
  const { results: prog } = await S.db
    .prepare(`SELECT k, ts, json FROM prog WHERE ${gs}`)
    .bind(...gb)
    .all();
  for (const r of prog) raw.push({ name: nameOf(r.k), src: 'app', pk: r.k });
  const [mc, mb] = memCond(gr);
  const { results: tus } = await S.db
    .prepare(`SELECT u.tg, u.name, u.pk, u.blocked, m.pk mpk, m.name mname FROM tg_user u LEFT JOIN mem m ON m.tg = u.tg AND ${mc}
    WHERE u.r = 's' AND (m.pk IS NOT NULL OR (u.pk >= ? AND u.pk < ? AND u.pk NOT IN (SELECT pk FROM mem)))`)
    .bind(mb, 'a:' + gr + ':', 'a:' + gr + ';')
    .all();
  for (const u of tus)
    raw.push({
      name: u.mname || legacyName(u.pk),
      src: 'bot',
      pk: u.mpk || u.pk || undefined,
      tg: u.tg,
      tgName: u.name,
    });
  const { results: acts } = await S.db
    .prepare(`SELECT pk, day, n, ok FROM act WHERE ${gp}`)
    .bind(...gpb)
    .all();
  for (const a of acts) raw.push({ name: nameOf(a.pk), src: 'app', pk: a.pk });
  const { results: cres } = await S.db
    .prepare(`SELECT cid, pk, name, score, ts, done FROM cres WHERE ${gp}`)
    .bind(...gpb)
    .all();
  for (const c of cres) raw.push({ name: nameOf(c.pk), src: 'app', pk: c.pk });
  const { people, of } = buildPeople(roster, raw);
  // v31: talaba o'zi tanlagan / ustoz o'tkazgan jamoa (mem.team) — ro'yxatdagidan ustun
  const mt = new Map(mems.filter(m => m.team).map(m => [m.pk, m.team]));
  for (const p of people) {
    const t = [...p.pks].map(k => mt.get(k)).find(Boolean);
    if (t) {
      p.team = t;
      p.mteam = 1;
    }
  }
  // mehmon: bu guruhda profili/ro'yxati yo'q, faqat seminarga kirgan va ismi boshqa guruhda ro'yxatdan o'tgan (masalan 24.09 qo'shma seminar)
  const K = rooms.idx?.K || {};
  for (const p of people) {
    p.alsoIn = GROUPS.filter(h => h !== gr && [...p.keys].some(k => K[h]?.has(k)));
    if (!p.inRoster && !p.src.has('app') && !p.src.has('bot') && p.alsoIn.length) p.guest = p.alsoIn[0];
  }
  const pkOf = new Map();
  for (const p of people) for (const k of p.pks) pkOf.set(k, p);
  const tgOf = new Map();
  for (const p of people) for (const g of p.tgs) tgOf.set(g, p);

  // har talaba uchun yig'indi
  const A = new Map(
    people.map(p => [
      p.id,
      {
        p,
        sem: [],
        mvp: 0,
        ex: 0,
        actDays: 0,
        n: 0,
        ok: 0,
        xp: 0,
        quizN: 0,
        quizOk: 0,
        contests: 0,
        duels: 0,
        last: 0,
        lastSem: 0,
      },
    ]),
  );
  const seen = (p, ts) => {
    const a = A.get(p.id);
    if (ts > a.last) a.last = ts;
  };

  // seminarlar
  const sessions = [...ses.values()].sort((a, b) => a.d.localeCompare(b.d));
  const teamLiga = {},
    hist = [],
    sesOut = [];
  for (const s of sessions) {
    const pres = new Map(); // personId → {scores[], team, t1}
    const roomsOut = [];
    const adj = {};
    for (const x of s.rooms) {
      const rec = x.aid ? recs.get(x.aid) : null,
        rows = byRoom.get(x.room) || [],
        noT = !!(rec && (rec.solo || rec.masof || rec.ag)); // 22.10: vaqtinchalik jamoali xona — jamoa ligasiga kirmaydi
      if (rec?.adj) for (const [k, v] of Object.entries(rec.adj)) adj[k] = (adj[k] || 0) + (Number(v) || 0);
      // jonli (tugamagan) xona va deyarli o'ynalmagan xona (< 5 savol yoki javob berganlar < 30%) — faqat davomat
      const ans = x.live ? [] : rows.filter(r => r.kind === 'ans' && Q[r.q]);
      const ppl = new Set(rows.map(r => of(r.name)?.id).filter(v => v != null)),
        who = new Set(ans.map(r => of(r.name)?.id).filter(v => v != null));
      const hasAns = new Set(ans.map(r => r.q)).size >= MIN_Q && who.size >= MIN_ANS * ppl.size;
      let sc = null,
        src = 'log';
      if (hasAns) sc = roomScores(rows, of, rec?.void || []);
      else if (
        !x.live &&
        !rows.some(r => r.kind === 'ans') &&
        rec &&
        (rec.studs || []).some(z => /[01]/.test(z.ok || ''))
      ) {
        sc = archScores(rec, of);
        src = 'arch';
      } else {
        sc = new Map();
        for (const r of rows) {
          const p = of(r.name);
          if (p && !sc.has(p.id)) sc.set(p.id, { score: null, team: r.team, st: {} });
        }
        src = ans.length ? 'few' : 'join';
      }
      // arxivdagi MVP va chiqishlar (kelajak maydonlari)
      if (rec)
        for (const z of rec.studs || []) {
          const p = of(z.n);
          if (!p) continue;
          const v = sc.get(p.id);
          if (v) {
            if (z.mvp) v.mvp = Number(z.mvp) || 1;
            if (z.ex) v.ex = Math.max(v.ex || 0, Number(z.ex) || 0);
          }
        }
      // qo'lda davomat: att {ism: 1|0}
      const att = rec?.att || {};
      for (const [n, v] of Object.entries(att)) {
        const p = of(n);
        if (!p) continue;
        if (Number(v)) {
          if (!sc.has(p.id)) sc.set(p.id, { score: null, st: {}, team: '' });
        } else sc.delete(p.id);
      }
      for (const [id, v] of sc) {
        const e = pres.get(id) || { scores: [], team: '', mvp: 0, ex: 0, est: 0 };
        if (noT) e.noT = 1; // shortcut: bir kunda jamoaviy + individual xona bo'lsa, o'sha kun jamoa ligasiga butunlay kirmaydi
        if (v.score != null && (hasAns || src === 'arch')) e.scores.push(v.score);
        if (v.team) e.team = v.team;
        e.mvp += v.mvp || 0;
        e.ex += v.ex || 0;
        if (v.est) e.est = 1;
        pres.set(id, e);
      }
      roomsOut.push({
        room: x.room,
        mid: rec?.mid || x.mid || midOf(rows),
        n: sc.size,
        src,
        live: x.live || 0,
        how: x.how,
        conf: x.conf,
        arch: rec ? 1 : 0,
      });
      if (hasAns || src === 'arch') {
        const mid = roomsOut[roomsOut.length - 1].mid;
        hist.push({ d: s.d, mid: mid || '', room: x.room, rb: 1 });
      }
    }
    const scored = roomsOut.some(r => r.src === 'log' || r.src === 'arch');
    const T = {};
    for (const [id, e] of pres) {
      const a = A.get(id),
        p = a.p;
      const score = e.scores.length ? r1(e.scores.reduce((x, y) => x + y, 0) / e.scores.length) : null;
      const team =
        (p.inRoster || p.mteam) && p.team ? resolveTeam(cfg, p.team) || p.team : resolveTeam(cfg, e.team) || '';
      a.sem.push({ d: s.d, score, team, est: e.est || 0 });
      a.mvp += e.mvp;
      a.ex += e.ex;
      const ts = Math.max(...s.rooms.map(r => r.t1 || r.t0));
      seen(p, ts);
      a.lastSem = Math.max(a.lastSem, ts);
      if (team && score != null && !e.noT && !p.guest && (p.inRoster || (!roster.length && p.words.length >= 2))) {
        const x = T[team] || (T[team] = { sum: 0, n: 0 });
        x.sum += score;
        x.n++;
      }
    }
    const tsc = {};
    if (scored) {
      for (const [k, x] of Object.entries(T)) tsc[k] = r1(x.sum / x.n);
      for (const [k, v] of Object.entries(adj)) {
        const tm = resolveTeam(cfg, k);
        if (tm) tsc[tm] = r1((tsc[tm] || 0) + v);
      }
      for (const [k, v] of Object.entries(tsc)) teamLiga[k] = r1((teamLiga[k] || 0) + v);
    }
    sesOut.push({ d: s.d, rooms: roomsOut, n: pres.size, scored: scored ? 1 : 0, teams: tsc });
  }
  // davomat hisobiga kiradigan seminarlar: ball hisoblangan, jonli, yoki qatnashchilar ≥ odatiy seminarning yarmi
  // (masalan 2 kishi 5 savolga javob bergan sinov xonasi — ro'yxatda ko'rinadi, lekin «kelmadi» deb sanalmaydi)
  const med = (L => (L.length ? L[Math.floor(L.length / 2)] : 0))(
    sesOut
      .filter(s => s.scored)
      .map(s => s.n)
      .sort((a, b) => a - b),
  );
  for (const s of sesOut)
    s.counted = s.scored || s.rooms.some(r => r.live) || s.n >= Math.max(MIN_PEOPLE, 0.5 * med) ? 1 : 0;
  const counted = sesOut.filter(s => s.counted);

  // mustaqil ish
  const inR = d => (!from || d >= from) && (!to || d <= to);
  for (const r of acts) {
    const p = pkOf.get(r.pk);
    if (!p || !inR(r.day)) continue;
    const a = A.get(p.id);
    if (r.n > 0) a.actDays++;
    a.n += r.n;
    a.ok += r.ok;
    if (r.n > 0) seen(p, Date.parse(r.day + 'T07:00:00Z'));
  }
  for (const r of prog) {
    const p = pkOf.get(r.k);
    if (!p) continue;
    let xp = 0;
    try {
      xp = JSON.parse(r.json).xp || 0;
    } catch {}
    A.get(p.id).xp += xp;
    if (xp > 0 && inR(dayTK(r.ts))) seen(p, r.ts);
  }
  for (const c of cres) {
    const p = pkOf.get(c.pk);
    if (!p || !inR(dayTK(c.ts))) continue;
    A.get(p.id).contests++;
    seen(p, c.ts);
  }
  const tgList = [...tgOf.keys()];
  if (tgList.length)
    for (const q of await chunked(
      S,
      'SELECT tg, COUNT(*) n, SUM(ok) ok, MAX(ts) t FROM qans WHERE tg IN (?) GROUP BY tg',
      tgList,
    )) {
      const p = tgOf.get(q.tg);
      if (!p) continue;
      const a = A.get(p.id);
      a.quizN += q.n;
      a.quizOk += q.ok || 0;
      if (inR(dayTK(q.t))) seen(p, q.t);
    }
  const pkList = [...pkOf.keys()];
  if (pkList.length) {
    for (const d of await chunked(
      S,
      "SELECT a pk, COUNT(*) n FROM duel WHERE st <> 'wait' AND a IN (?) GROUP BY a",
      pkList,
    ))
      A.get(pkOf.get(d.pk).id).duels += d.n;
    for (const d of await chunked(
      S,
      "SELECT b pk, COUNT(*) n FROM duel WHERE st <> 'wait' AND b IN (?) GROUP BY b",
      pkList,
    ))
      A.get(pkOf.get(d.pk).id).duels += d.n;
  }

  // holat
  const doneSes = counted.filter(s => !s.rooms.every(r => r.live));
  const last2 = doneSes.slice(-2).map(s => s.d),
    ref = to ? Math.min(t, Date.parse(to + 'T23:59:59+05:00')) : t;
  const rows = [],
    guests = [];
  for (const a of A.values()) {
    const p = a.p,
      present = new Set(a.sem.map(x => x.d));
    if (p.guest) {
      guests.push({ name: p.name, gr: p.guest, att: [...present] });
      continue;
    }
    if (
      !p.inRoster &&
      !present.size &&
      !a.n &&
      !a.xp &&
      !a.quizN &&
      !a.contests &&
      p.src.size === 1 &&
      p.src.has('bot') &&
      !p.pks.size
    )
      continue; // ro'yxatdan o'tmagan bot foydalanuvchisi
    const att = counted.filter(s => present.has(s.d)).length,
      total = counted.length;
    const scores = a.sem.filter(x => x.score != null).map(x => x.score);
    const semSum = r1(scores.reduce((x, y) => x + y, 0));
    const missed2 = !cfg.ponly && last2.length > 0 && last2.every(d => !present.has(d));
    const idle = a.last ? Math.floor((ref - a.last) / DAY) : null,
      idle7 = idle == null || idle >= 7;
    const rate = total ? att / total : null;
    const why = [];
    if (missed2) why.push(last2.length === 2 ? 'oxirgi 2 seminarda yo‘q' : 'oxirgi seminarda yo‘q');
    if (idle7) why.push(idle == null ? 'hech qanday faollik yo‘q' : idle + ' kun faolliksiz');
    if (!cfg.ponly && rate != null && rate < 0.5) why.push('qatnashish ' + Math.round(rate * 100) + '%');
    let status;
    if (cfg.ponly) status = idle == null || idle >= 14 ? 'nofaol' : idle >= 7 ? 'sust' : 'faol';
    else status = missed2 && idle7 ? 'nofaol' : missed2 || idle7 || (rate != null && rate < 0.5) ? 'sust' : 'faol';
    const team =
      p.inRoster || p.mteam ? resolveTeam(cfg, p.team) || p.team : [...a.sem].reverse().find(x => x.team)?.team || '';
    rows.push({
      name: p.name,
      team,
      inRoster: p.inRoster ? 1 : 0,
      one: p.one ? 1 : 0,
      alsoIn: p.alsoIn,
      variants: [...new Set([...p.variants.keys()].map(v => canonName(v)))].filter(v => v !== p.name),
      tg: p.tgs.size ? 1 : 0,
      att,
      total,
      missed: total - att,
      rate: rate == null ? null : Math.round(rate * 100),
      sem: a.sem,
      semAvg: scores.length ? r1(semSum / scores.length) : null,
      semSum,
      est: a.sem.some(x => x.est) ? 1 : 0,
      mvp: a.mvp,
      lp: r1(semSum + MVP_PTS * a.mvp + a.ok),
      actDays: a.actDays,
      n: a.n,
      ok: a.ok,
      acc: a.n ? Math.round((a.ok / a.n) * 100) : null,
      xp: a.xp,
      quizN: a.quizN,
      quizOk: a.quizOk,
      contests: a.contests,
      duels: a.duels,
      ex: a.ex,
      last: a.last ? dayTK(a.last) : '',
      idle,
      status,
      why,
      missed2: missed2 ? 1 : 0,
      idle7: idle7 ? 1 : 0,
      _p: p,
    });
  }
  rows.sort((x, y) => y.lp - x.lp || x.name.localeCompare(y.name, 'uz'));
  return { cfg, rows, guests, sessions: sesOut, last2, teamLiga, hist, rooms: mine };
}
function midOf(rows) {
  const x = rows.find(r => r.kind === 'ans' && Q[r.q]);
  return x ? Q[x.q].m : '';
}
const pub = r => {
  const { _p, ...o } = r;
  return o;
};

// ---------------- haftalik: faol emaslar ----------------
const TXT = {
  uz: {
    tHead: '📉 <b>Faol emas talabalar — {g}</b> ({n})\nMezon: oxirgi 2 seminarda yo‘q yoki 7 kun faolliksiz.\n\n',
    tNone: '✅ <b>{g}</b>: faol emas talaba yo‘q.',
    tFoot: '\n\nTo‘liq jadval: shtab → «📊 Faollik».',
    sMiss:
      '👋 {n}, oxirgi seminarlarda sizni ko‘rmadik. Keyingi seminarni o‘tkazib yubormang — jamoangiz va shaxsiy ligangiz ballari shunga bog‘liq!',
    sIdle:
      '👋 {n}, DOYSE’da {d} kundan beri faollik yo‘q. Bugun 10 ta savol yeching — streak va ligadagi o‘rningizni qaytaring 💪',
    sBoth:
      '👋 {n}, oxirgi seminarlarda ham, mustaqil mashqda ham sizni ko‘rmadik. Bugun 10 ta savoldan boshlang — seminarga tayyor bo‘lasiz 💪',
    btn: '🎯 Mashq qilish',
  },
  ru: {
    tHead:
      '📉 <b>Неактивные студенты — {g}</b> ({n})\nКритерий: пропустил 2 последних семинара или 7 дней без активности.\n\n',
    tNone: '✅ <b>{g}</b>: неактивных студентов нет.',
    tFoot: '\n\nПолная таблица: штаб → «📊 Faollik».',
    sMiss:
      '👋 {n}, мы не видели вас на последних семинарах. Не пропустите следующий — от этого зависят баллы команды и ваша личная лига!',
    sIdle: '👋 {n}, в DOYSE нет активности уже {d} дн. Решите сегодня 10 вопросов — верните серию и место в лиге 💪',
    sBoth:
      '👋 {n}, вас не было ни на последних семинарах, ни в самостоятельной практике. Начните сегодня с 10 вопросов 💪',
    btn: '🎯 Практика',
  },
  en: {
    tHead: '📉 <b>Inactive students — {g}</b> ({n})\nRule: missed the last 2 seminars or no activity for 7 days.\n\n',
    tNone: '✅ <b>{g}</b>: no inactive students.',
    tFoot: '\n\nFull table: staff panel → «📊 Faollik».',
    sMiss:
      '👋 {n}, we missed you at the last seminars. Don’t skip the next one — your team’s points and your personal league depend on it!',
    sIdle:
      '👋 {n}, no DOYSE activity for {d} days. Solve 10 questions today to get your streak and league place back 💪',
    sBoth: '👋 {n}, we haven’t seen you at seminars or in practice lately. Start with 10 questions today 💪',
    btn: '🎯 Practice',
  },
};
const escH = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
export const atx = (L, k, v = {}) =>
  ((TXT[L] || TXT.uz)[k] ?? TXT.uz[k]).replace(/\{(\w+)\}/g, (_, x) => escH(v[x] ?? ''));
export const inactiveOf = R =>
  R.rows.filter(r => (r.inRoster || !R.cfg.rosterList?.length) && !r.one && (r.missed2 || r.idle7));

// Haftada bir marta (chaqiruvchi jadval bo'yicha chaqiradi; kv qulfi bilan takrorlanmaydi).
// O'qituvchilarga — har guruh ro'yxati; talabalarga (Telegram, «eslatma» yoqilgan) — eslatma.
export async function inactiveWeekly(S, { force = false } = {}) {
  if (!S.env?.BOT_TOKEN || !S.env?.OUTBOX) return { ok: 0, err: 'nobot' };
  const tk = new Date(now() + 5 * 3600e3),
    mon = dayTK(now() - ((tk.getUTCDay() + 6) % 7) * DAY);
  if (!force) {
    const r = await S.db
      .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
      .bind('inact_sent_' + mon, String(now()))
      .run();
    if (!r.meta.changes) return { ok: 1, dup: 1 };
  }
  const { results: teachers } = await S.db.prepare("SELECT tg, lang FROM tg_user WHERE r = 't' AND blocked = 0").all();
  const rooms = await roomGroups(S),
    items = [],
    rep = {};
  const app = miniUrl(S.env, '?hub=daily');
  for (const g of GROUPS) {
    const R = await groupActivity(S, g, { rooms }),
      list = inactiveOf(R);
    rep[g] = list.length;
    for (const tc of teachers) {
      if (!list.length) continue; // v32: «nofaol talaba yo'q» — har guruh uchun alohida bo'sh xabar yuborilmaydi
      const L = tc.lang;
      const body = list.length
        ? atx(L, 'tHead', { g, n: list.length }) +
          list
            .slice(0, 60)
            .map(
              (r, i) =>
                i +
                1 +
                '. ' +
                escH(r.name) +
                (r.team ? ' <i>(' + escH(r.team) + ')</i>' : '') +
                ' — ' +
                escH(r.why.join(', ')),
            )
            .join('\n') +
          (list.length > 60 ? '\n…' : '') +
          atx(L, 'tFoot')
        : atx(L, 'tNone', { g });
      items.push({
        m: 'sendMessage',
        p: { chat_id: tc.tg, text: body.slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true },
      });
    }
    if (!list.length) continue;
    const tgs = list.flatMap(r => [...r._p.tgs].map(tg => ({ tg, r })));
    const us = tgs.length
      ? await chunked(
          S,
          'SELECT tg, lang, opt, blocked FROM tg_user WHERE tg IN (?)',
          tgs.map(x => x.tg),
        )
      : [];
    const um = new Map(us.map(u => [u.tg, u]));
    for (const { tg, r } of tgs) {
      const u = um.get(tg);
      if (!u || u.blocked) continue;
      let opt = {};
      try {
        opt = JSON.parse(u.opt || '{}') || {};
      } catch {}
      if (opt.rem === 0 || opt.rem === false) continue;
      if (!(await capTake(S, tg, 'imp'))) continue;
      const k = r.missed2 && r.idle7 ? 'sBoth' : r.missed2 ? 'sMiss' : 'sIdle';
      items.push({
        m: 'sendMessage',
        p: {
          chat_id: tg,
          text: atx(u.lang, k, { n: r.name, d: r.idle ?? 7 }),
          parse_mode: 'HTML',
          reply_markup: { inline_keyboard: [[{ text: atx(u.lang, 'btn'), web_app: { url: app } }]] },
        },
      });
    }
  }
  enqueue(S, items);
  return { ok: 1, sent: items.length, groups: rep };
}

// ---------------- shtab amallari ----------------
export const ADMIN_ACTIVITY = {
  // To'liq faollik hisoboti
  async 'act.report'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const R = await groupActivity(S, g, { from: iso(b.from), to: iso(b.to) });
    const base = (R.cfg.rosterList || []).length ? R.rows.filter(r => r.inRoster) : R.rows.filter(r => !r.one);
    const cnt = k => base.filter(r => r.status === k).length;
    const L = await S.get('lg_' + g, { cum: {}, hist: [] });
    return {
      ok: 1,
      gr: g,
      from: iso(b.from),
      to: iso(b.to),
      at: now(),
      roster: (R.cfg.rosterList || []).length,
      sessions: R.sessions.map(s => ({ ...s, mnom: s.rooms.map(r => MNOM[r.mid] || r.mid).filter(Boolean)[0] || '' })),
      last2: R.last2,
      liga: { cur: L.cum || {}, rebuilt: R.teamLiga },
      counts: { faol: cnt('faol'), sust: cnt('sust'), nofaol: cnt('nofaol') },
      // ro'yxat bor guruhda: jadvalda faqat ro'yxatdagilar; qolganlari (mehmon, sinov profillar, boshqa guruhdan kelganlar) — alohida
      rows: base.length && (R.cfg.rosterList || []).length ? base.map(pub) : R.rows.map(pub),
      guests: (R.cfg.rosterList || []).length
        ? R.guests.concat(R.rows.filter(r => !r.inRoster).map(r => ({ name: r.name, gr: 'ro‘yxatda yo‘q', att: [] })))
        : R.guests,
      method: METHOD,
    };
  },

  // Faol emaslar: oxirgi 2 seminarda yo'q YOKI 7 kun faolliksiz
  async 'act.inactive'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const R = await groupActivity(S, g);
    return {
      ok: 1,
      gr: g,
      last2: R.last2,
      list: inactiveOf(R).map(r => ({
        name: r.name,
        team: r.team,
        why: r.why,
        last: r.last,
        idle: r.idle,
        missed2: r.missed2,
        idle7: r.idle7,
        tg: r.tg,
        status: r.status,
      })),
    };
  },

  // Jamoa ligasini arxiv + jurnal bo'yicha yangi (100 ballik) shkalada qayta hisoblash. Standart — faqat ko'rish (dry).
  // dry: false — lg_<gr> yoziladi (eski qiymat lg_bak_<gr>_<ts> ga), shaxsiy liga lgp_<gr> ga, arxiv yozuvlari liga = 'rb' deb belgilanadi.
  async 'liga.rebuild'(S, b) {
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const dry = b.dry !== false && b.dry !== 0 && b.dry !== '0';
    const R = await groupActivity(S, g);
    const L = await S.get('lg_' + g, { cum: {}, hist: [], seq: 0 }),
      cur = L.cum || {};
    const diff = {};
    for (const k of new Set([...Object.keys(cur), ...Object.keys(R.teamLiga)]))
      diff[k] = { old: cur[k] ?? 0, new: R.teamLiga[k] ?? 0, delta: r1((R.teamLiga[k] ?? 0) - (cur[k] ?? 0)) };
    const pers = R.rows.filter(r => r.lp > 0).map(r => ({ n: r.name, tm: r.team, p: r.lp }));
    const out = {
      ok: 1,
      dry: dry ? 1 : 0,
      gr: g,
      diff,
      cum: R.teamLiga,
      hist: R.hist,
      sessions: R.sessions.map(s => ({
        d: s.d,
        rooms: s.rooms.map(r => r.room + (r.src === 'arch' ? '*' : '')),
        teams: s.teams,
        n: s.n,
      })),
      personal: pers,
      method: METHOD,
    };
    if (dry) return out;
    const ts = now();
    await S.set('lg_bak_' + g + '_' + ts, L);
    await S.set('lg_' + g, { cum: R.teamLiga, hist: R.hist.slice(-150), seq: ts, rb: ts });
    await S.set('lgp_' + g, { ts, list: pers });
    const inH = new Set(R.hist.map(h => h.room)),
      ids = R.sessions
        .flatMap(s => s.rooms)
        .filter(r => r.arch && inH.has(r.room))
        .map(r => r.room);
    for (const r of await chunked(S, "SELECT id, json FROM arch WHERE json_extract(json, '$.room') IN (?)", ids)) {
      let rec;
      try {
        rec = JSON.parse(r.json);
      } catch {
        continue;
      }
      if (rec.gr !== g) continue;
      rec.liga = rec.liga || 'rb';
      rec.ligaRb = ts;
      await S.db.prepare('UPDATE arch SET json = ? WHERE id = ?').bind(JSON.stringify(rec), r.id).run();
    }
    return { ...out, written: 1, backup: 'lg_bak_' + g + '_' + ts };
  },

  // Xonalar qaysi guruhga bog'langani (tekshirish uchun)
  async 'act.rooms'(S) {
    const m = await roomGroups(S);
    return { ok: 1, list: [...m.values()].sort((a, b) => b.t0 - a.t0).map(x => ({ ...x, d: dayTK(x.t0) })) };
  },
};
