// Jonli savol-javob xonasi (13.11 4-poll): kuchaytirgich, seriya, aniqlik, yakuniy hisobot — sof mantiq (bazasiz).
// Xona saqlash va amallar — sayt3.mjs (live.ans, live.pu, live.exit, live.state).
export const PU = ['ff', 'x2', 'sh']; // 50/50, ikki karra ball, ikkinchi imkon
export const NARX = 15,
  SERIYA = 3; // coin narxi; ketma-ket shuncha to'g'ri javob — sovg'a
// N6 (14.12): yangi turlar — slayder (yaqinlik), tartiblash (1/0), so'rovnoma va so'z buluti (javob berilgani — xato emas)
export const right = (Q, a) =>
  Q.w
    ? a === 1
    : Q.tur === 'sl'
      ? a != null && Math.abs(a.v - Q.v) <= Q.tol
      : Q.tur === 'tr'
        ? a === 1
        : Q.tur === 'so' || Q.tur === 'bu'
          ? a != null
          : a === Q.c;
export const fresh = () => ({ pu: { ff: 1, x2: 0, sh: 0 }, st: 0 }); // boshlang'ich: bitta 50/50 — tugma nima qilishini ko'rsatadi

// Berilgan savollar (indeks): doska o'yini va savol taxtasida — faqat tanlanganlari (used), boshqa xonada — boshidan R.i gacha
export const berilgan = R =>
  (R.used
    ? [...new Set(R.used)]
    : Array.from({ length: R.o?.rj === 'self' ? R.qs.length : R.i + 1 }, (_, i) => i)
  ).filter(
    i => R.qs[i] && R.qs[i].tur !== 'og' && !(R.skip || []).includes(i), // og'zaki va ustoz o'tkazib yuborgan savol hisobga kirmaydi
  );
// Yakuniy natija: [to'g'ri, jami, xato qilingan savollar]; so'rovnoma va so'z buluti hisobga kirmaydi
export function hisob(R, p) {
  const L = berilgan(R).filter(i => R.qs[i].tur !== 'so' && R.qs[i].tur !== 'bu');
  const xato = L.filter(i => !right(R.qs[i], p.a?.[i]));
  return [L.length - xato.length, L.length, xato.map(i => [R.qs[i].q, togriMatn(R.qs[i])])];
}
const togriMatn = Q => String(Q.w || (Q.tur === 'sl' ? Q.v : Q.tur === 'tr' ? Q.o.join(' → ') : (Q.o?.[Q.c] ?? '')));

// [to'g'ri, xato]: ochilgan savollar bo'yicha; javobsiz qolgan savol — xato, hozir ochiq turgan javobsiz savol sanalmaydi
export function acc(R, p) {
  let ok = 0,
    no = 0;
  for (const i of berilgan(R)) {
    const a = p.a?.[i];
    if (a == null && i === R.i && R.ph === 'q') continue;
    if (right(R.qs[i], a)) ok++;
    else no++;
  }
  return [ok, no];
}

// Kuchaytirgichni shu savolga yoqish: p ni o'zgartiradi. { err } yoki { ok, cut } (cut — olib tashlangan variantlar)
export function activate(p, k, i, Q, rnd = Math.random) {
  if (!PU.includes(k) || !Q?.o || p.a?.[i] != null) return { err: 'pu' };
  if (!(p.pu?.[k] > 0)) return { err: 'none' };
  const u = p.u?.i === i ? p.u : { i, cut: [] };
  if (u[k]) return { err: 'dup' };
  if (k === 'ff') {
    const w = Q.o.map((_, j) => j).filter(j => j !== Q.c && !u.cut.includes(j));
    if (w.length < 2) return { err: 'pu' }; // ikki variantli savolda 50/50 ma'nosiz
    for (let n = 0; n < 2; n++) u.cut.push(w.splice(Math.floor(rnd() * w.length), 1)[0]);
  }
  u[k] = 1;
  p.u = u;
  p.pu[k]--;
  return { ok: 1, cut: u.cut };
}

// 16.12: shu o'yinchiga berilgan oldingi savol raqami (seriya uchun) yoki -1. Doska o'yinida savollar tartibsiz ochiladi;
// og'zaki, so'rovnoma, o'tkazib yuborilgan va boshqa jamoa navbatidagi savol seriyani uzmaydi.
export function oldingi(R, i, tm) {
  const L = R.used ? R.used.slice(0, R.used.lastIndexOf(i)) : Array.from({ length: i }, (_, k) => k);
  return (
    L.findLast(
      k =>
        R.qs[k] && !['og', 'so', 'bu'].includes(R.qs[k].tur) && !(R.skip || []).includes(k) && (R.nq?.[k] ?? tm) === tm,
    ) ?? -1
  );
}
// Variantli savolga javob: p ni o'zgartiradi. { again, cut } — «Ikkinchi imkon» ishladi (javob yozilmadi); aks holda { right, d, gift? }
export function answer(p, i, Q, j, pts, rnd = Math.random, { old = i - 1, sovga = true } = {}) {
  const u = p.u?.i === i ? p.u : {};
  if (old >= 0 && p.a[old] == null) p.st = 0; // oldingi savol javobsiz qolgan — seriya uziladi
  if (j !== Q.c && u.sh && !u.shd) {
    u.shd = 1;
    u.cut.push(j);
    return { again: 1, cut: u.cut };
  }
  p.a[i] = j;
  if (j !== Q.c) {
    p.st = 0;
    return { right: 0, d: 0 };
  }
  const d = pts * (u.x2 ? 2 : 1);
  p.s += d;
  p.st = (p.st || 0) + 1;
  if (p.st % SERIYA || !sovga) return { right: 1, d }; // 16.12: kuchaytirgich o'chiq — sovg'a ham yo'q
  const gift = PU[Math.floor(rnd() * PU.length)];
  p.pu = { ...fresh().pu, ...p.pu, [gift]: (p.pu?.[gift] || 0) + 1 };
  p.g = { i, k: gift };
  return { right: 1, d, gift };
}

// Xost hisoboti: talaba × savol (1 to'g'ri, 0 xato, null javobsiz), ilovadan chiqishlar, eng qiyin 3 savol
export function report(R, P) {
  const I = berilgan(R),
    qs = I.map(i => R.qs[i]);
  const rows = P.map(p => ({
    n: p.n,
    s: p.s,
    f: p.f || 0,
    a: I.map(i => (p.a?.[i] == null ? null : right(R.qs[i], p.a[i]) ? 1 : 0)),
  }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 60);
  const hard = qs
    .map((Q, i) => ({
      i,
      q: Q.q,
      p: rows.length ? Math.round((100 * rows.filter(r => r.a[i] === 1).length) / rows.length) : 0,
    }))
    .sort((a, b) => a.p - b.p)
    .slice(0, 3);
  return { n: qs.length, rows, hard };
}
// Talabaning o'z xatolari (yakunda): qayta mashq uchun savol to'liq beriladi
export const mistakes = (R, p) =>
  berilgan(R)
    .filter(i => R.qs[i].tur !== 'so' && R.qs[i].tur !== 'bu' && !right(R.qs[i], p.a?.[i]))
    .map(i => R.qs[i])
    .slice(0, 20)
    .map(Q =>
      Q.w
        ? { q: Q.q, w: Q.w }
        : Q.tur === 'sl'
          ? { q: Q.q, w: String(Q.v) }
          : Q.tur === 'tr'
            ? { q: Q.q, w: Q.o.join(' → ') }
            : { q: Q.q, o: Q.o, c: Q.c, e: Q.e || '' },
    );
