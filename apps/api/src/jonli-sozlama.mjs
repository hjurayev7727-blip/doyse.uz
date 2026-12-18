// N-tur (14.12): jonli savol-javob xonasi — yaratuvchi sozlamalari, 7 savol turi, laqablar, jamoa hamkorligi, savol taxtasi.
// Sof mantiq (bazasiz). Saqlash va amallar — sayt3.mjs (web.live.new, web.live.cfg, web.live.pick, live.ans, live.state).
import { wkey } from './jonli.mjs';
import { sozFiltr } from './soz-filtr.mjs';
export { sozFiltr };

const butun = (v, a, b, d) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : d;
};
const matn = (v, n) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const kalit = v => (/^[a-z0-9-]{1,20}$/.test(String(v || '')) ? String(v) : '');

// N8: «N ta savoldan keyin» maqsadi — mavzu bankidan ham shuncha savol olinadi
export const savolSoni = v => butun(v, 3, 200, 10);

// N4: vaqt 0 (vaqtsiz) yoki 5-240 soniya
export const vaqt = (v, d = 20) => (v === 0 || v === '0' ? 0 : butun(v, 5, 240, d));

/* Yaratuvchi sozlamalari (N4, N7, N8, N10-N17). Berilmaganlari — eski xona xulqi. */
export function sozlama(o = {}, tmStd = 20) {
  o = o && typeof o === 'object' ? o : {};
  const mk = ['q', 't', 's'].includes(o.mk) ? o.mk : '';
  const mv =
    mk === 'q'
      ? savolSoni(o.mv)
      : mk === 't'
        ? butun(o.mv, 1, 90, 10)
        : mk === 's'
          ? butun(o.mv, 500, 200000, 10000)
          : 0;
  return {
    tm: o.tm == null ? tmStd : vaqt(o.tm, tmStd), // umumiy savol vaqti
    pt: [0, 1, 2].includes(+o.pt) ? +o.pt : 1, // ball: ballsiz / oddiy / ikki baravar
    tz: o.tz === 0 || o.tz === '0' ? 0 : 1, // tezlik bonusi
    sr: o.sr ? 1 : 0, // seriya bonusi
    ...(mk ? { mk, mv } : {}), // o'yin maqsadi: savol soni / daqiqa / ball
    lb: [0, 1, 2, 3, 5].includes(+o.lb) ? +o.lb : 1, // to'liq reyting: har savol / har 2, 3, 5 savolda / faqat oxiri (16.12: creator tanlaydi)
    ism: o.ism === 'laqab' ? 'laqab' : 'haq',
    late: o.late === 0 || o.late === '0' ? 0 : 1, // kech qo'shilish
    tel: o.tel === 0 || o.tel === '0' ? 0 : 1, // telefonda savol matni
    pu: o.pu === 0 || o.pu === '0' ? 0 : 1, // kuchaytirgichlar
    ul: o.ul === 0 || o.ul === '0' ? 0 : 1, // 17.12: talabalarning do'kon transporti poygada (ustoz o'chira oladi)
    // 15.12: dars doskasida (12 katak, arqon) jamoa shart — tanlanmasa 2 ta; telefonda ham jamoasi ko'rinadi
    jam: [2, 3, 4].includes(+o.jam) ? +o.jam : o.rj === 'dg' ? 2 : 0,
    hk: +o.jam && o.hk ? 1 : 0, // jamoa hamkorligi (Quizlet Live)
    rj: ['oddiy', 'self', 'tx', 'dg'].includes(o.rj) ? o.rj : 'oddiy', // birga / o'z tezligida / savol taxtasi / dars doskasi (B-tur)
    hodisa: o.hodisa === 0 || o.hodisa === '0' ? 0 : 1, // B20: tasodifiy hodisa kartalari
    tel0: o.tel0 ? 1 : 0, // B21: faqat doska (telefonsiz)
    tema: kalit(o.tema) || 'doyse',
    mus: o.mus === '' ? '' : (/^y-[\w-]{11}$/.test(String(o.mus)) ? String(o.mus) : kalit(o.mus)) || 'kutish', // 16.12: '' — «Musiqasiz» tanlovi
  };
}
// O'yin paytida o'zgartirsa bo'ladigan sozlamalar (N9): rejim va jamoalar emas
export const OZGARUVCHAN = ['tm', 'pt', 'tz', 'sr', 'lb', 'tel', 'pu', 'ul', 'tema', 'mus', 'hodisa'];
// O'yinchiga ko'rinadigan qismi
export const ochiq = o =>
  o
    ? {
        tm: o.tm,
        pt: o.pt, // 16.12: sozlama paneli va «2x» belgisi haqiqiy holatni ko'rsatsin
        tz: o.tz,
        sr: o.sr,
        ism: o.ism,
        lb: o.lb,
        tel: o.tel,
        pu: o.pu,
        ul: o.ul,
        jam: o.jam,
        hk: o.rj === 'self' ? 0 : o.hk, // o'z tezligida har kim o'zi javob beradi
        rj: o.rj,
        tema: o.tema,
        mus: o.mus,
        hodisa: o.hodisa,
        tel0: o.tel0,
        ...(o.mk ? { mk: o.mk, mv: o.mv } : {}),
      }
    : {};

/* N6: 7 savol turi. Yaratuvchi qo'shgan savol tekshiriladi; noto'g'ri bo'lsa null. */
export const TURLAR = ['test', 'tf', 'yoz', 'sl', 'tr', 'so', 'bu', 'og'];
export function savolTekshir(x) {
  if (!x || typeof x !== 'object') return null;
  const q = matn(x.q, 240);
  if (q.length < 3) return null;
  const qo = {
    ...(x.t != null ? { t: vaqt(x.t) } : {}),
    ...([0, 1, 2].includes(+x.p) && x.p != null ? { p: +x.p } : {}),
    ...(x.k ? { k: matn(x.k, 40) } : {}),
    ...(x.e ? { e: matn(x.e, 300) } : {}),
  };
  const ops = (n, m) =>
    (Array.isArray(x.o)
      ? x.o
          .map(v => matn(v, 120))
          .filter(Boolean)
          .slice(0, m)
      : []
    ).filter((_, i, a) => a.length >= n);
  switch (x.tur || (x.w ? 'yoz' : 'test')) {
    case 'test': {
      const o = ops(2, 6);
      const c = Number(x.c);
      return o.length >= 2 && Number.isInteger(c) && c >= 0 && c < o.length ? { q, o, c, ...qo } : null;
    }
    case 'tf':
      return { q, o: ['To‘g‘ri', 'Noto‘g‘ri'], c: +x.c ? 1 : 0, ...qo };
    case 'yoz': {
      const w = wkey(x.w);
      return w.length ? { q, w, ...qo } : null;
    }
    case 'sl': {
      const mn = Number(x.mn),
        mx = Number(x.mx),
        v = Number(x.v),
        tol = Math.abs(Number(x.tol) || 0);
      return [mn, mx, v].every(Number.isFinite) && mn < mx && v >= mn && v <= mx
        ? { q, tur: 'sl', mn, mx, v, tol, ...qo }
        : null;
    }
    case 'tr': {
      const o = ops(3, 6);
      return o.length >= 3 ? { q, tur: 'tr', o, ...qo } : null;
    }
    case 'so': {
      const o = ops(2, 6);
      return o.length >= 2 ? { q, tur: 'so', o, p: 0, ...qo } : null;
    }
    case 'bu':
      return { q, tur: 'bu', p: 0, ...qo };
    // 15.12: og'zaki savol — faqat doskada (g'ildirak), ball ustoz tomonidan qo'yiladi
    case 'og':
      return { q, tur: 'og', p: 0, ...qo };
  }
  return null;
}
export const ballsiz = Q => Q.tur === 'so' || Q.tur === 'bu' || Q.p === 0;

// tartiblash savoli: o'yinchiga aralash tartib (sh — asl indekslar), har savol ochilganda bir marta
export function aralash(Q, rnd = Math.random) {
  if (Q.tur !== 'tr' || Q.sh) return;
  const a = Q.o.map((_, i) => i);
  for (let n = 0; n < 8 && a.every((v, i) => v === i); n++)
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  Q.sh = a;
}

// Savolning o'yinchiga ko'rinadigan qismi (rev — javob ham)
export function savolKorinish(Q, rev) {
  if (!Q) return null;
  const tq = { ...(Q.t != null ? { t: Q.t } : {}), ...(Q.p != null ? { p: Q.p } : {}), ...(Q.k ? { k: Q.k } : {}) };
  if (Q.w) return { q: Q.q, len: Q.w.length, ...tq, ...(rev ? { w: Q.w } : {}) };
  if (Q.tur === 'sl') return { q: Q.q, tur: 'sl', mn: Q.mn, mx: Q.mx, ...tq, ...(rev ? { v: Q.v, tol: Q.tol } : {}) };
  if (Q.tur === 'tr')
    return {
      q: Q.q,
      tur: 'tr',
      o: (Q.sh || Q.o.map((_, i) => i)).map(i => Q.o[i]),
      ...tq,
      ...(rev ? { to: Q.o } : {}),
    };
  if (Q.tur === 'so') return { q: Q.q, tur: 'so', o: Q.o, ...tq };
  if (Q.tur === 'bu') return { q: Q.q, tur: 'bu', ...tq };
  if (Q.tur === 'og') return { q: Q.q, tur: 'og', ...tq, ...(rev && Q.e ? { e: Q.e } : {}) };
  return { q: Q.q, o: Q.o, ...(Q.pts ? { pts: Q.pts } : {}), ...tq, ...(rev ? { c: Q.c, e: Q.e } : {}) };
}

// Ball: savol turi, yaratuvchi tanlovi (oddiy/x2/ballsiz) va tezlik bonusi
export function ballHisob(R, Q, left) {
  const x = ballTarkib(R, Q, left);
  return (x.asos + x.tez) * x.kar;
}
// 16.12: ball nimadan yig'ilgani (asos + tezlik) × karra — o'yinchiga ko'rsatiladi
export function ballTarkib(R, Q, left) {
  const bir = v => ({ asos: v, tez: 0, kar: 1 });
  if (ballsiz(Q)) return bir(0);
  if (R.qp != null) return bir(R.qp); // B-tur: doska o'yini katak/pog'ona qiymati
  if (Q.pts) return bir(Q.pts); // millioner zinasi, savol taxtasi qiymati
  const o = R.o || {};
  const t = (Q.t ?? R.tm) * 1000;
  const kar = Q.p ?? o.pt ?? 1;
  if (o.tz === 0 || !t) return { ...bir(1000), kar };
  return { asos: 500, tez: Math.round((500 * Math.max(0, left)) / t), kar };
}

/* Yangi turlarga javob: p ni o'zgartiradi → { right, d } (so'rovnoma va so'z buluti — right: null) yoki { err } */
export function turJavob(p, i, Q, b, pts) {
  if (Q.tur === 'sl') {
    const v = Number(b.v);
    if (!Number.isFinite(v)) return { err: 'j' };
    const x = Math.min(Q.mx, Math.max(Q.mn, v));
    p.a[i] = { v: x };
    const fark = Math.abs(x - Q.v);
    const ok = fark <= Q.tol;
    const d = ok ? pts : fark <= Q.tol * 2 + (Q.mx - Q.mn) * 0.02 ? Math.round(pts / 2) : 0;
    return seriya(p, ok, d);
  }
  if (Q.tur === 'tr') {
    const sh = Q.sh || Q.o.map((_, k) => k);
    const ord = Array.isArray(b.ord) ? b.ord.map(Number) : [];
    if (ord.length !== sh.length || new Set(ord).size !== sh.length || ord.some(k => !(k >= 0 && k < sh.length)))
      return { err: 'j' };
    const ok = ord.every((k, n) => sh[k] === n);
    p.a[i] = ok ? 1 : 0;
    return seriya(p, ok, ok ? pts : 0);
  }
  if (Q.tur === 'so') {
    const j = Number(b.j);
    if (!Number.isInteger(j) || j < 0 || j >= Q.o.length) return { err: 'j' };
    p.a[i] = j;
    return { right: null, d: 0 };
  }
  if (Q.tur === 'bu') {
    const w = matn(b.txt, 30);
    if (!w) return { err: 'j' };
    p.a[i] = sozFiltr(w) ? w : '***';
    return { right: null, d: 0 };
  }
  return { err: 'j' };
}
function seriya(p, ok, d) {
  if (!ok) {
    p.st = 0;
    if (d) p.s += d; // slayderda yaqin javob — yarim ball
    return { right: 0, d };
  }
  p.s += d;
  p.st = (p.st || 0) + 1;
  return { right: 1, d };
}
// N7: seriya bonusi — ketma-ket to'g'ri javob uchun +100 (5 tagacha)
export const seriyaBonus = (R, p) => (R.o?.sr && p.st > 1 ? Math.min(5, p.st - 1) * 100 : 0);

// L6/N20: javob ochilganda doskadagi taqsimot (tur bo'yicha)
export function taqsimot(Q, P, i) {
  const A = P.map(p => p.a?.[i]).filter(a => a != null);
  if (Q.tur === 'sl') return { v: A.map(a => a.v).slice(0, 300) };
  if (Q.tur === 'bu') {
    const m = new Map();
    for (const a of A) {
      const k = String(a).toLowerCase();
      m.set(k, (m.get(k) || 0) + 1);
    }
    return {
      soz: [...m]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 40)
        .map(([w, n]) => ({ w, n })),
    };
  }
  if (Q.tur === 'tr' || Q.w) return { ok: A.filter(a => a === 1).length, no: P.length - A.filter(a => a === 1).length };
  if (Q.o) return { o: Q.o.map((_, j) => A.filter(a => a === j).length) };
  return {};
}

/* N15: laqablar (odobsiz so'z filtri — soz-filtr.mjs) */
const SIFAT = [
  'Adolatli',
  'Dono',
  'Chaqqon',
  'Jasur',
  'Ziyrak',
  'Bilimdon',
  'Sokin',
  'Tezkor',
  'Mard',
  'Hushyor',
  'Quvnoq',
  'Kamtar',
  'Zukko',
  'Halol',
  'Sabrli',
  'Botir',
];
const JONZOT = [
  'Burgut',
  'Lochin',
  'Sher',
  'Bars',
  'Tulpor',
  'Delfin',
  'Qoplon',
  'Tulki',
  'Ayiq',
  'Kiyik',
  'Shunqor',
  'Qaldirg‘och',
  'Bo‘ri',
  'Laylak',
  'Asalari',
  'Toshbaqa',
];
export function laqab(urug = '', band = []) {
  let h = 2166136261;
  for (const ch of String(urug)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  for (let n = 0; n < 40; n++) {
    const x = (h + n * 7919) >>> 0;
    const s = SIFAT[x % SIFAT.length] + ' ' + JONZOT[(x >>> 8) % JONZOT.length];
    if (!band.includes(s)) return s;
  }
  return SIFAT[h % SIFAT.length] + ' ' + JONZOT[(h >>> 8) % JONZOT.length] + ' ' + ((h % 90) + 10);
}

/* N11: jamoalar va hamkorlik. tms — { jamoa: [pid, …] } xonada saqlanadi (o'yinchilarni qayta o'qimaslik uchun) */
export const jamoaSoni = R => R.o?.jam || R.teams || 0; // zanjir xonasida — teams
// 16.12: o'yinchini jamoalardan olib tashlaydi; tm berilsa — shu jamoaga qo'yadi
export function jamoaKochir(R, pid, tm = null) {
  if (!R.tms && tm == null) return;
  R.tms ||= {};
  for (const k of Object.keys(R.tms)) R.tms[k] = R.tms[k].filter(x => x !== pid);
  if (tm != null) (R.tms[tm] ||= []).push(pid);
}
export function jamoagaQosh(R, pid) {
  const n = jamoaSoni(R);
  if (!n) return null;
  R.tms ||= {};
  let eng = 0;
  for (let k = 1; k < n; k++) if ((R.tms[k] || []).length < (R.tms[eng] || []).length) eng = k;
  (R.tms[eng] ||= []).push(pid);
  return eng;
}
// Hamkorlikda a'zo variantlarning faqat bir qismini ko'radi; hammasi birga hamma variantni qoplaydi
export function korinadi(R, tm, pid, Q) {
  if (!R.o?.hk || R.o.rj === 'self' || tm == null || !Q?.o || Q.tur === 'tr' || Q.tur === 'so') return null;
  const a = R.tms?.[tm] || [];
  const m = Math.min(a.length, Q.o.length);
  const k = a.indexOf(pid);
  if (m < 2 || k < 0) return null;
  return Q.o.map((_, j) => j).filter(j => j % m === k % m);
}

/* N21: savol taxtasi (Jeopardy) — mavzu × 100…500. Bitta mavzu bo'lsa savollar to'plamlarga bo'linadi. */
export function taxtaQur(qs) {
  const ok = qs.map((Q, i) => ({ Q, i })).filter(x => x.Q.o && x.Q.tur !== 'so');
  const nomlar = [...new Set(ok.map(x => x.Q.k || ''))];
  let guruh;
  if (nomlar.length >= 2)
    guruh = nomlar.slice(0, 5).map(n => ({ n: n || 'Aralash', q: ok.filter(x => (x.Q.k || '') === n).slice(0, 5) }));
  else {
    const n = Math.min(5, Math.max(2, Math.floor(ok.length / 4)));
    guruh = Array.from({ length: n }, (_, k) => ({
      n: (nomlar[0] ? nomlar[0].slice(0, 18) + ' ' : 'To‘plam ') + (k + 1),
      q: ok.filter((_, j) => j % n === k).slice(0, 5),
    }));
  }
  guruh = guruh.filter(g => g.q.length);
  for (const g of guruh)
    g.q.forEach((x, r) => {
      qs[x.i].pts = (r + 1) * 100;
    });
  return guruh.map(g => ({ n: g.n, q: g.q.map(x => x.i) }));
}

/* N8: maqsadga yetildimi (vaqt yoki ball). Savol soni — xona ochilishida qisqartiriladi. */
export function maqsadTugadi(R, P, t) {
  const o = R.o || {};
  if (o.mk === 't' && R.t0 && t >= R.t0 + o.mv * 60e3) return true;
  if (o.mk === 's' && P && P.some(p => (p.s || 0) >= o.mv)) return true;
  return false;
}

// Savol ochilganda tugash vaqti (0 — vaqtsiz)
export const savolTugash = (R, Q, t) => {
  const s = Q?.t ?? R.tm;
  return s ? t + s * 1000 : 0;
};
