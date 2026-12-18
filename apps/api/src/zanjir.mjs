// Zanjir xonasi (13.11 24-poll): bitta kod — bir nechta o'yin ketma-ket; vaqt yo'q, har o'yinga savol soni; o'yinlar orasida 1 daqiqa reyting.
// Bu fayl — sof mantiq (bazasiz). Saqlash va amallar — sayt3.mjs (live.hit, live.fin, web.live.next).
// O'yin mijozda o'ynaladi (oyin3core.js mexanikalari), server faqat hisobni yuritadi.
// shortcut: to'g'ri/xato belgisi mijozdan keladi (18 mexanikaning javobini server tekshira olmaydi) — baho jiddiy nazoratga ishlatilsa, savol-javob xonasi (live.ans) kerak.
export const ZK = [
  'quiz',
  'juft',
  'xot',
  'tas',
  'ana',
  'mill',
  'mole',
  'bal',
  'plane',
  'maze',
  'hang',
  'ord',
  'norma',
  'gold',
  'race',
  'byuro',
  'tower',
  'fish',
  'court',
  'surv',
  'yol',
  'dalil',
  'kodeks',
]; // 15.11: +3 (oyin4g_e.js)
export const GAP = 60e3,
  HIT_MAX = 90,
  AWAY = 120e3; // oraliq reyting; bir bosqichda qabul qilinadigan javoblar chegarasi; shuncha jim turgan o'yinchi kutilmaydi
const PUK = ['ff', 'x2', 'sc']; // 50/50, ikki karra, ikkinchi imkon

export const cleanChain = c =>
  (Array.isArray(c) ? c : [])
    .slice(0, 40)
    .map(x => ({ k: String(x?.k || ''), n: Math.max(1, Math.min(200, Math.round(Number(x?.n)) || 5)) }))
    .filter(x => ZK.includes(x.k));
export const teamsOf = v => ([2, 4].includes(Number(v)) ? Number(v) : 0);
export const total = R => R.chain.reduce((a, x) => a + x.n, 0);
// yangi o'yinchi: st — hozirgi bosqich (kech qo'shilgan shu yerdan, 0 balldan), counts — jamoalardagi odamlar soni
export const zfresh = (st, counts) => ({
  s: 0,
  ok: 0,
  no: 0,
  st: 0,
  cs: st,
  ss: 0,
  d: 0,
  h: 0,
  pu: { ff: 1, x2: 1, sc: 1 },
  ...(counts?.length ? { t: counts.indexOf(Math.min(...counts)) } : {}),
});
// bosqich almashganda o'yinchining bosqich hisobi nollanadi (umumiy ball qoladi)
export function sync(p, st) {
  if (p.cs !== st) {
    p.cs = st;
    p.ss = 0;
    p.d = 0;
    p.h = 0;
    p.so = 0;
    p.x2 = 0;
  }
  return p;
}

// javob: to'g'ri — 100 ball + seriya uchun 10 dan (50 gacha), ikki karra yoqilgan bo'lsa ×2; har 3-ketma-ket to'g'ri javob — kuchaytirgich sovg'asi
export function zhit(p, right, q, rnd = Math.random) {
  p.h = (p.h || 0) + 1;
  if (!right) {
    p.no++;
    p.st = 0;
    p.x2 = 0;
    if (q) p.w = [...(p.w || []), q].slice(-30);
    return { d: 0 };
  }
  p.ok++;
  p.so = (p.so || 0) + 1;
  p.st++;
  let d = 100 + 10 * Math.min(p.st - 1, 5);
  if (p.x2) {
    d *= 2;
    p.x2 = 0;
  }
  p.s += d;
  p.ss += d;
  if (p.st % 3) return { d };
  const gift = PUK[Math.floor(rnd() * 3)];
  p.pu = { ...p.pu, [gift]: (p.pu?.[gift] || 0) + 1 };
  return { d, gift };
}
export function zpu(p, k) {
  if (!PUK.includes(k) || !(p.pu?.[k] > 0)) return false;
  p.pu[k]--;
  if (k === 'x2') p.x2 = 1;
  return true;
}

// bosqich tugadi: kamida bittasi tugatgan va qolganlar yo tugatgan, yo ketib qolgan (AWAY dan beri javob yo'q)
export const stageDone = (P, st, t) =>
  P.some(p => p.cs === st && p.d) && P.every(p => (p.cs === st && p.d) || t - (p.lt || 0) > AWAY);
// bosqichni yopish: g'olib jurnalga, keyin oraliq reyting yoki yakun
export function advance(R, P, t) {
  const w = P.filter(p => p.cs === R.st && p.ss > 0).sort((a, b) => b.ss - a.ss)[0];
  R.log = [...(R.log || []), { k: R.chain[R.st].k, w: w?.n || '' }];
  if (R.st + 1 < R.chain.length) {
    R.ph = 'gap';
    R.gapEnds = t + GAP;
  } else R.ph = 'end';
  return R;
}
// oraliq tugadi — keyingi o'yin o'zi boshlanadi (birinchi so'rov ochadi, cron kerak emas)
export function tick(R, t) {
  if (R.ph !== 'gap' || t < R.gapEnds) return false;
  R.st++;
  R.ph = 'play';
  return true;
}
export const hard = P => {
  const m = {};
  for (const p of P) for (const q of p.w || []) m[q] = (m[q] || 0) + 1;
  return Object.entries(m)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([q, n]) => ({ q, n }));
};
export const row = (p, st) => ({
  n: p.n,
  s: p.s,
  ss: p.cs === st ? p.ss : 0,
  ok: p.ok,
  no: p.no,
  st: p.st,
  d: p.cs === st && p.d ? 1 : 0,
  h: p.cs === st ? p.h || 0 : 0, // shu o'yindagi javoblar soni (doskada jonli progress)
  so: p.cs === st ? p.so || 0 : 0, // shu o'yindagi to'g'ri javoblar
  ...(p.t != null ? { t: p.t } : {}),
  ...(p.u ? { u: p.u } : {}), // 17.12: do'kon transporti
});
