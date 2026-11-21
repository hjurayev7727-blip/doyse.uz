// ================== DOYSE · yadro (v9) ==================
// Backend: Cloudflare Worker + D1 + Durable Objects (doyse.uz/api, jonli seminar — doyse.uz/api/ws)
// Ball va to'g'rilik faqat serverda hisoblanadi.
const API = (/(^|\.)doyse\.uz$|^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '' : 'https://doyse.uz') + '/api';
const BRAND = 'DOYSE';
// v10: ilova tili — foydalanuvchi tanlovi (dy_lang) yoki 'uz'; Telegramdan kelganda bot tili (talaba.html)
const LANG = (() => {
  try {
    const l = localStorage.getItem('dy_lang');
    return l === 'en' ? 'ru' : ['uz', 'ru'].includes(l) ? l : 'uz';
  } catch (e) {
    return 'uz';
  }
})(); // v30: ingliz tili olib tashlandi — en → ru
// v10: guruhlar serverdan (shtabda qo'shiladi); oxirgi ma'lum ro'yxat brauzerda saqlanadi
const GROUPS = (() => {
  try {
    const g = JSON.parse(localStorage.getItem('dy_groups') || 'null');
    if (Array.isArray(g) && g.length) return g;
  } catch (e) {}
  return ['105', '104', '103'];
})();
// v10: TG — Telegram sozlamalari: tgreq (bot majburiy), bot (username)
const TG = { req: 0, bot: '' };
try {
  Object.assign(TG, JSON.parse(localStorage.getItem('dy_tg') || '{}'));
} catch (e) {}
async function groupsSync() {
  try {
    const k = (typeof ME !== 'undefined' && ME && ME.stok) || '';
    const r = await api(k ? { a: 'groups', stok: k } : { a: 'groups' }, 8000, 0, true);
    if (r && r.ok && Array.isArray(r.groups) && r.groups.length) {
      GROUPS.splice(0, GROUPS.length, ...r.groups);
      TG.req = r.tgreq ? 1 : 0;
      TG.bot = r.bot || '';
      try {
        localStorage.setItem('dy_groups', JSON.stringify(r.groups));
        localStorage.setItem('dy_tg', JSON.stringify(TG));
      } catch (e) {}
      return true;
    }
  } catch (e) {}
  return false;
}
function botLink(room) {
  return TG.bot ? 'https://t.me/' + TG.bot + (room ? '?startapp=r_' + room : '?startapp') : '';
}
const DEFAULT_TEAMS = ['BAYT', 'LOGOS', 'SIGMA', 'QALQON', 'AMID'];
const UNLOCK_PCT = 60; // dalil ochilishi uchun guruh natijasi (%)

// ---- Unvonlar ----
const RANKS = [
  [0, 'Stajyor', '🎖'],
  [300, 'Tergovchi', '🥉'],
  [1000, 'Katta tergovchi', '🥈'],
  [2500, 'Muhim ishlar bo‘yicha tergovchi', '🥇'],
  [5000, 'Prokuror', '🏅'],
  [10000, 'Bosh prokuror', '⭐'],
  [20000, 'Sudya', '⚖️'],
  [40000, 'Oliy sud sudyasi', '🏛'],
  [75000, 'Huquq ustozi', '👑'],
]; // 06.10: +3 yuqori unvon
function rankOf(xp) {
  let r = RANKS[0],
    next = null;
  for (const R of RANKS) {
    if (xp >= R[0]) r = R;
    else {
      next = R;
      break;
    }
  }
  return { r, next };
}

// ---- Savol banki (serverdan yuklanadi: talabaga ochiq missiyalar, shtabga — hammasi) ----
const Q = {}; // id -> {id,m,st,typ,t,o,c,u,iz,sec,d}

// ---- Missiyalar ----
// bosqichlar: a=BLITS, b=BRIFING, c=EKSPERTIZA, d=KARTOTEKA, z=VERDIKT
const MISSIONS = [
  {
    id: 'm01',
    n: '01',
    nom: 'Jinoyat qonunchiligining vazifalari va prinsiplari',
    mavzu: 'Prinsiplar',
    mod: 'JK 1–10',
    ikon: '🧭',
  },
  {
    id: 'm02',
    n: '02',
    nom: 'Jinoyat qonunining vaqt va hudud bo‘yicha amal qilishi',
    mavzu: 'Qonunning amal qilishi',
    mod: 'JK 11–13',
    ikon: '🌐',
  },
  {
    id: 'm03',
    n: '03',
    nom: 'Jinoyat tushunchasi va tasnifi',
    mavzu: 'Jinoyat tushunchasi va tasnifi',
    mod: 'JK 14–16',
    ikon: '⚛️',
  },
  {
    id: 'm04',
    n: '04',
    nom: 'Jinoyat tarkibi: obyekt va obyektiv tomon',
    mavzu: 'Obyekt va obyektiv tomon',
    mod: 'Nazariya · JK 169',
    ikon: '🔍',
  },
  { id: 'm05', n: '05', nom: 'Jinoyatning subyektiv tomoni', mavzu: 'Subyektiv tomon', mod: 'JK 20–24', ikon: '🎚️' },
  { id: 'm06', n: '06', nom: 'Jinoyat subyekti', mavzu: 'Jinoyat subyekti', mod: 'JK 17–19', ikon: '🚪' },
  { id: 'm07', n: '07', nom: 'Tamom bo‘lmagan jinoyat', mavzu: 'Tamom bo‘lmagan jinoyat', mod: 'JK 25–26', ikon: '🎬' },
  { id: 'm08', n: '08', nom: 'Jinoyatda ishtirokchilik', mavzu: 'Ishtirokchilik', mod: 'JK 27–31', ikon: '🕸️' },
  {
    id: 'm09',
    n: '09',
    nom: 'Qilmishning jinoiyligini istisno qiluvchi holatlar',
    mavzu: 'Jinoiylikni istisno qiluvchi holatlar',
    mod: 'JK 35–41¹',
    ikon: '🛡️',
  },
  { id: 'm10', n: '10', nom: 'Jinoyatlar ko‘pligi', mavzu: 'Jinoyatlar ko‘pligi', mod: 'JK 32–34', ikon: '🗂️' },
  {
    id: 'm11',
    n: '11',
    nom: 'Jazo tushunchasi, maqsadi va turlari',
    mavzu: 'Jazolar tizimi',
    mod: 'JK 42–52',
    ikon: '⚖️',
  },
  { id: 'm12', n: '12', nom: 'Jazo tayinlash', mavzu: 'Jazo tayinlash', mod: 'JK 54–63', ikon: '🔨' },
  {
    id: 'm13',
    n: '13',
    nom: 'Jinoiy javobgarlikdan ozod qilish',
    mavzu: 'Javobgarlikdan ozod etish',
    mod: 'JK 64–68',
    ikon: '🗝️',
  },
  { id: 'm14', n: '14', nom: 'Jazodan ozod qilish', mavzu: 'Jazodan ozod qilish', mod: 'JK 69–76', ikon: '🕊️' },
  {
    id: 'm15',
    n: '15',
    nom: 'Sudlanganlik. Voyaga yetmaganlar javobgarligi',
    mavzu: 'Sudlanganlik · voyaga yetmaganlar',
    mod: 'JK 77–90',
    ikon: '🔒',
  },
];
const STAGES = ['a', 'b', 'c', 'd', 'z'];
const STAGE_META = {
  a: ['BLITS', '⚡'],
  b: ['BRIFING', '🧩'],
  c: ['EKSPERTIZA', '🕳️'],
  d: ['KARTOTEKA', '🗃️'],
  z: ['VERDIKT', '👁️'],
  T: ['TASNIF', '🗂'],
  J: ['JUFTLASH', '🔗'],
  D: ['DUEL', '⚔️'],
  Q: ['QUIZ', '🎯'],
  M: ['MOSLASHTIRISH', '🧩'],
  N: ['NURPAY', '🕵️'],
}; // 13.10: Quiz (darslik), Moslashtirish   // v15: o'yin bosqichlari (src/gameq.mjs)
// v15: seminar rejasi — bosqich o'rni (a..z) qaysi tur bilan o'tadi; reja yo'q bo'lsa — o'zi
function stKind(plan, s) {
  return (plan && plan[s]) || s;
}
function stMeta(plan, s) {
  return STAGE_META[stKind(plan, s)] || STAGE_META[s] || ['—', ''];
}
const GAME_INTRO = {
  T: 'Kartochkani to‘g‘ri toifaga! Har kartochka — 15 soniya.',
  J: '4 juftni toping! Chapni bosing, so‘ng mos o‘ngni — 60 soniya.',
  D: 'Jamoalar bellashuvi! 1–2, 3–4 va final — har raund 3 savol.',
  a: 'Tez savollar — tez javoblar!',
  b: 'Vaziyatni o‘qing, to‘g‘ri yechimni tanlang.',
  c: 'Chuqur tahlil: ekspert ko‘zi bilan.',
  d: 'Kartotekadagi faktlarni tekshiring.',
  z: 'Yakuniy kazus — verdikt sizda!',
};
// Bosqich yutilganda ochiladigan dalil (e1 — kirishda ochiq)
const STAGE_EV = { a: 2, b: 3, c: 4 };
function stageQ(mid, s) {
  return Object.keys(Q)
    .filter(k => Q[k].st === mid + s)
    .sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1]));
}
function missionStages(mid) {
  const out = [];
  STAGES.forEach(s => {
    const ids = stageQ(mid, s);
    if (ids.length) out.push({ s, ids, meta: STAGE_META[s] });
  });
  return out;
}
const TYPN = {
  tf: 'TO‘G‘RI / NOTO‘G‘RI',
  err: 'XATONI TOP',
  mc: 'TEST',
  multi: 'BIR NECHTA TO‘G‘RI',
  num: 'RAQAM KIRITING',
  ev: 'DALILNI TANLANG',
  sort: 'SARALASH',
  pair: 'JUFTLASH',
};

// ---- Javob kodlash va tekshirish (hamma joyda bitta qoida) ----
// mc/tf/err/ev/sort: asl variant indeksi; multi: "0,3" (o'sish tartibida); num: son matni
function encMulti(arr) {
  return arr
    .slice()
    .map(Number)
    .sort((a, b) => a - b)
    .join(',');
}
// v15: juftlash — "2,0,3,1" (chap i → o'ng variant); ulush = to'g'ri juftlar / 4
function pairOk(q, a) {
  const p = String(a == null ? '' : a).split(',');
  const c = q.c || [];
  return c.length ? c.filter((x, i) => p[i] !== '' && Number(p[i]) === x).length / c.length : 0;
}
function isOk(q, a) {
  if (!q || a === undefined || a === null || a === '') return false;
  if (q.typ === 'pair') return pairOk(q, a) === 1;
  if (q.typ === 'multi') {
    return String(a) === encMulti(q.c);
  }
  if (q.typ === 'num') {
    const v = Number(String(a).replace(',', '.').replace(/\s+/g, ''));
    return isFinite(v) && Math.abs(v - Number(q.c)) < 1e-9;
  }
  return Number(a) === Number(q.c);
}
function corrText(q) {
  if (q.typ === 'pair') return (q.l || []).map((l, i) => l + ' ↔ ' + (q.o || [])[q.c[i]]).join(' · ');
  if (q.typ === 'multi') return q.c.map(i => q.o[i]).join(' · ');
  if (q.typ === 'num') return q.c + ' ' + (q.u || '');
  if (q.typ === 'ev') {
    const d = evGet(q.o[q.c]);
    return d ? d.n + ' · ' + d.sarlavha : q.o[q.c];
  }
  if (q.typ === 'err') {
    const fr = errFrags(q.t);
    return '«' + (fr[q.c] || '') + '» — xato bo‘lak';
  }
  return (q.o || [])[q.c];
}
function errFrags(t) {
  const out = [];
  String(t).replace(/\[\[(.+?)\]\]/g, (m, x) => {
    out.push(x);
    return m;
  });
  return out;
}
function plainT(q) {
  return String(q.t || '').replace(/\[\[(.+?)\]\]/g, '$1');
}

// ---- Tarmoq (v6 xavfsiz: barcha so'rovlar POST + JSON; shtab tokeni) ----
function rnd(n) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const u = new Uint32Array(n);
  crypto.getRandomValues(u);
  let s = '';
  for (let i = 0; i < n; i++) s += A[u[i] % A.length];
  return s;
}
function normName(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}
let NET_OK = true,
  NET_FAILS = 0;
// v6.5: qizil banner faqat 3 ta ketma-ket xatodan keyin (bitta 503 — internet uzilgani emas)
function netFail() {
  NET_FAILS++;
  if (NET_FAILS >= 3) netMark(false);
}
function netMark(ok) {
  if (ok) NET_FAILS = 0;
  NET_OK = ok;
  try {
    document.querySelectorAll('.netdot').forEach(d => {
      d.classList.toggle('off', !ok);
    });
    var b = document.getElementById('netbar');
    if (b) b.classList.toggle('on', !ok);
  } catch (e) {}
}
// tezlik-v6: tez xato — 6 s, 1 qayta urinish (avval 12 s × 3). Sahifada #netbar bo'lsa — «Qayta urinish» tugmasi;
// 20 s ichida bosilmasa, chaqiruvchi xatoni oladi (uning zaxira ko'rinishi ishlaydi). Jonli poll (noRetry) — avvalgidek darrov.
let NET_ASK = null;
function netAsk() {
  const b = document.getElementById('netbar');
  if (!b) return Promise.resolve(false);
  return (
    NET_ASK ||
    (NET_ASK = new Promise(res => {
      const old = b.innerHTML;
      b.innerHTML =
        '⚠ Aloqa yo‘q. <button type="button" style="pointer-events:auto;margin-left:8px;border:0;border-radius:8px;padding:4px 12px;font:inherit;background:#fff;color:#b3303c">Qayta urinish</button>';
      b.classList.add('on');
      const done = v => {
          clearTimeout(t);
          b.innerHTML = old;
          NET_ASK = null;
          if (NET_OK) b.classList.remove('on');
          res(v);
        },
        t = setTimeout(() => done(false), 20000);
      b.querySelector('button').onclick = () => done(true);
    }))
  );
}
async function api(obj, ms = 6000, _try = 0, noRetry = false) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(API, {
      method: 'POST',
      body: JSON.stringify(obj),
      signal: c.signal,
      headers: { 'Content-Type': 'text/plain' },
      credentials: 'omit',
    });
    if (r.status >= 500 || r.status === 404 || r.status === 429) throw new Error('http ' + r.status);
    const j = await r.json();
    netMark(true);
    return j;
  } catch (e) {
    // Tarmoq/timeout: bir martalik amallar uchun shaffof qayta urinish; poll (noRetry) darrov to'xtaydi
    if (!noRetry && _try < 1) {
      clearTimeout(t);
      await new Promise(z => setTimeout(z, 500 + Math.random() * 500));
      return api(obj, ms, _try + 1, noRetry);
    }
    netFail();
    if (!noRetry && (await netAsk())) return api(obj, ms, 0, noRetry);
    throw e;
  } finally {
    clearTimeout(t);
  }
}
// Serverdan kelgan bankni Q ga yuklash (talabaga — faqat ochiq missiyalar)
function loadBank(b) {
  Object.keys(Q).forEach(k => {
    delete Q[k];
  });
  if (b && b.Q) Object.assign(Q, b.Q);
}
function weekISO(d) {
  d = d ? new Date(d) : new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dn);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0');
}
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function esc(s) {
  return String(s == null ? '' : s).replace(
    /[<>&"']/g,
    c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

// ---- Ochiq dalillar (guruh bo'yicha; openset 'open' ro'yxatida 'ev:m01e2' ko'rinishida saqlanadi) ----
function evOpenFrom(openList) {
  const s = new Set();
  (openList || []).forEach(x => {
    if (String(x).startsWith('ev:')) s.add(String(x).slice(3));
  });
  return s;
}

// ---- XP ----
const XPD = { 1: 10, 2: 20, 3: 30 };
function qXP(q, ms, combo) {
  let x = XPD[q.d] || 30;
  const lim = (q.sec || 45) * 1000;
  if (ms > 0 && ms < lim) x += Math.round(x * 0.5 * (1 - ms / lim));
  x = Math.round(x * Math.min(2, 1 + 0.1 * Math.max(0, combo - 1)));
  return x;
}

// ---- Sinf sessiyasi ballari (har talaba o'zi; jamoa = a'zolar o'rtachasi) ----
function computeScores(answers, students, onlyIds, voidIds) {
  const vd = new Set(voidIds || []);
  const st = {};
  students.forEach(s => {
    if (!st[s.sid]) st[s.sid] = { sid: s.sid, name: s.name, team: s.team, pts: 0, ok: 0, n: 0 };
  });
  const seen = {};
  const lim = onlyIds ? new Set(onlyIds) : null;
  answers.forEach(a => {
    const k = a.sid + '|' + a.q;
    if (seen[k]) return;
    seen[k] = 1;
    const q = Q[String(a.q)];
    if (!q) return;
    if (lim && !lim.has(q.id)) return;
    if (vd.has(q.id)) return;
    const s = st[a.sid] || (st[a.sid] = { sid: a.sid, name: a.name, team: a.team, pts: 0, ok: 0, n: 0 });
    s.n++;
    if (!ansOk(a)) return;
    s.ok++;
    s.pts = Math.round((s.pts + qXP(q, Number(a.ms) || 0, 1) / 10) * 10) / 10;
  });
  const teams = {};
  Object.values(st).forEach(s => {
    const t = s.team || '—';
    if (!teams[t]) teams[t] = { name: t, sum: 0, members: 0 };
    teams[t].members++;
    teams[t].sum += s.pts;
  });
  Object.values(teams).forEach(tm => {
    tm.auto = tm.members ? Math.round((tm.sum / tm.members) * 10) / 10 : 0;
  });
  return { students: Object.values(st), teams };
}
// Server hisoblagan to'g'rilik (a.ok); bo'lmasa — mahalliy tekshiruv
function ansOk(a) {
  if (a && a.ok != null) return Number(a.ok) === 1;
  const q = Q[String(a.q)];
  return !!q && isOk(q, a.a);
}
// Bosqich bo'yicha guruh natijasi: to'g'ri javoblar / (faol talabalar × savollar)
function stagePct(answers, ids, voidIds) {
  if (voidIds && voidIds.length) ids = ids.filter(x => voidIds.indexOf(x) < 0);
  const set = new Set(ids);
  const who = {};
  let ok = 0;
  const seen = {};
  answers.forEach(a => {
    if (!set.has(String(a.q))) return;
    const k = a.sid + '|' + a.q;
    if (seen[k]) return;
    seen[k] = 1;
    who[a.sid] = 1;
    if (ansOk(a)) ok++;
  });
  const n = Object.keys(who).length;
  if (!n || !ids.length) return { pct: 0, n: 0, ok: 0 };
  return { pct: Math.round((ok / (n * ids.length)) * 100), n, ok };
}
