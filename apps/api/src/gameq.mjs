// v15: o'yin bosqichlari (o'qituvchi qarori 05.10 — «har seminar Kahoot kabi har xil»):
//   TASNIF (T)   — kartochka → toifa tugmasi (mc: o = toifalar), har kartochka 15 s
//   JUFTLASH (J) — 4 juft, 60 s; javob "2,0,3,1" (chap i → o'ng variant indeksi); ball = to'g'ri juftlar / 4
//   DUEL (D)     — jamoalar bellashuvi (1–2, 3–4, final), har raund 3 ta tez savol, 20 s
// quiz/games banki (src/games_data.mjs) jonli seminar «savoli» ko'rinishiga keltiriladi — xona, ball (site/score.js), arxiv
// oddiy savollar bilan bir xil ishlaydi. id: g_m03_t0_5 (tasnif to'plami 0, kartochka 5), g_m03_j1, g_m03_d7.
// Variantlar tartibi id bo'yicha deterministik (server, shtab va telefon bir xil ko'radi).
import { GAMES } from './games_data.mjs';
import { OYIN } from './oyin_data.mjs'; // 13.10: yangi kontent (QARORLAR-QUIZ-NURPAY 62–65, 109–110)

export const GSEC = { T: 15, J: 60, D: 20, B: 8 };
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const shuf = (a, r = Math.random) => {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};
const perm = (n, seed) => {
  let p = shuf([...Array(n).keys()], rng(seed));
  if (n > 1 && p.every((v, i) => v === i)) p = p.slice(1).concat(p[0]);
  return p;
};

export const GQ = {};
for (const [m, g] of Object.entries(GAMES)) {
  (g.tasnif || []).forEach((s, si) => {
    s.cards.forEach((c, ci) => {
      const id = `g_${m}_t${si}_${ci}`;
      GQ[id] = {
        id,
        m,
        st: m + 'T',
        g: 'T',
        typ: 'mc',
        ttl: s.title,
        t: c.t,
        o: s.cats,
        c: c.c,
        sec: GSEC.T,
        iz: c.e || '',
        src: c.s || '',
      };
    });
  });
  (g.juft || []).forEach((j, ji) => {
    const id = `g_${m}_j${ji}`,
      p = perm(j.pairs.length, id); // p[k] — o'ngdagi k-o'rinda turgan juftning asl raqami
    GQ[id] = {
      id,
      m,
      st: m + 'J',
      g: 'J',
      typ: 'pair',
      t: j.title,
      l: j.pairs.map(x => x[0]),
      o: p.map(i => j.pairs[i][1]),
      c: j.pairs.map((_, i) => p.indexOf(i)),
      sec: GSEC.J,
      iz: j.e || '',
      src: j.s || '',
    };
  });
  (g.duel || []).forEach((d, di) => {
    const id = `g_${m}_d${di}`,
      p = perm(d.o.length, id);
    GQ[id] = {
      id,
      m,
      st: m + 'D',
      g: 'D',
      typ: 'mc',
      t: d.q,
      o: p.map(i => d.o[i]),
      c: p.indexOf(0),
      sec: GSEC.D,
      iz: d.e || '',
      src: d.s || '',
    };
  });
}
// 13.10: OYIN — Tasnif (ot*), Juftlash 3 juftdan (oj* — qoida ↔ tushuncha va atama ↔ ta'rif), ⚡ Bo'ron (B — 3 variant; vaqtni ustoz belgilaydi)
for (const [m, g] of Object.entries(OYIN)) {
  (g.tasnif || []).forEach((s, si) => {
    s.cards.forEach((c, ci) => {
      const id = `g_${m}_ot${si}_${ci}`;
      GQ[id] = {
        id,
        m,
        st: m + 'T',
        g: 'T',
        typ: 'mc',
        ttl: s.title,
        t: c.t,
        o: s.cats,
        c: c.c,
        sec: GSEC.T,
        iz: c.e || '',
        src: c.s || '',
      };
    });
  });
  const J = (g.juft || []).map(j => ({ t: j.title, p: j.pairs.slice(0, 3) })),
    M = g.mos || [];
  for (let i = 0; i + 2 < M.length; i += 3) J.push({ t: 'Atama ↔ ta’rif', p: M.slice(i, i + 3).map(x => [x.a, x.b]) });
  J.forEach((j, ji) => {
    const id = `g_${m}_oj${ji}`,
      p = perm(j.p.length, id);
    GQ[id] = {
      id,
      m,
      st: m + 'J',
      g: 'J',
      typ: 'pair',
      t: j.t,
      l: j.p.map(x => x[0]),
      o: p.map(i => j.p[i][1]),
      c: j.p.map((_, i) => p.indexOf(i)),
      sec: GSEC.J,
      iz: '',
      src: '',
    };
  });
  (g.boron || []).forEach((q, bi) => {
    const id = `g_${m}_b${bi}`,
      o3 = [q.o[0], ...q.o.slice(1, 3)],
      p = perm(o3.length, id);
    GQ[id] = {
      id,
      m,
      st: m + 'B',
      g: 'B',
      typ: 'mc',
      t: q.q,
      o: p.map(i => o3[i]),
      c: p.indexOf(0),
      sec: GSEC.B,
      iz: q.e || '',
      src: q.s || '',
    };
  });
}
export const gameIds = (m, k) => Object.keys(GQ).filter(id => GQ[id].st === m + k);
// Tasnif to'plamlari (bir xil toifalar): [[id...], ...]
export const tasnifSets = m => {
  const by = {};
  for (const id of gameIds(m, 'T')) (by[id.split('_')[2]] = by[id.split('_')[2]] || []).push(id);
  return Object.values(by);
};

// v32 (audit D): ko'rilgan savollar — kv sn_<pk> (eskidan yangiga, 300 tagacha). Tartib: avval ko'rilmaganlar (aralash), keyin eng eski ko'rilganlar
export async function seenOrder(S, pk, pool, r = Math.random) {
  const L = (pk && (await S.get('sn_' + pk))) || [],
    pos = new Map(L.map((id, i) => [id, i]));
  return shuf(
    pool.filter(q => !pos.has(q.id)),
    r,
  ).concat(pool.filter(q => pos.has(q.id)).sort((a, b) => pos.get(a.id) - pos.get(b.id)));
}
export async function seenAdd(S, pk, ids, cap = 300) {
  if (!pk || String(pk).startsWith('ko_') || !ids.length) return;
  const set = new Set(ids),
    L = ((await S.get('sn_' + pk)) || [])
      .filter(id => !set.has(id))
      .concat(ids)
      .slice(-cap);
  await S.set('sn_' + pk, L);
}
