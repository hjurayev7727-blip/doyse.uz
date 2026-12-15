// 16.12.2026: dars boshlanishidan oldingi tekshiruv — sof mantiq (DOM va server yo'q).
// Jiddiy xato boshlashni to'sadi, yengili ogohlantiradi. Server yaroqsiz savolni indamay tashlab yuboradi (jonli-sozlama savolTekshir),
// shuning uchun ustoz buni dars paytida emas, shu yerda ko'rishi kerak.
import { TURLAR, OYINLAR } from './darsQurish.js';

const SAVOLLI = ['zanjir', 'sorov', 'doska', 'nazorat', 'sem'];
const matn = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const norm = v => matn(v).toLowerCase().replace(/[‘’ʻʼ`']/g, '').replace(/[.?!…:;]+$/, '');
const takror = L => {
  const bor = new Set();
  return L.map(norm).some(x => x && (bor.has(x) || !bor.add(x)));
};
const bankli = x => x.t !== 'zanjir' || OYINLAR.some(([k]) => k === x.k); // savol-javob xonasida o'tadigan o'yin

/** Bitta savol: [[daraja, matn]]. yiq — yuklanmagan rasm manzillari. */
export function savolXato(x, yiq = new Set()) {
  const X = [];
  const jid = m => X.push(['jiddiy', m]);
  const yen = m => X.push(['yengil', m]);
  const tur = x.tur || (x.w != null && !x.o ? 'yoz' : 'test');
  const q = matn(x.q);
  const o = (x.o || []).map(matn);
  const tola = o.filter(Boolean);
  if (q.length < 3) {
    // hali yozilmagan bo'sh kartochka darsga kirmaydi — to'smaydi
    tola.length || matn(x.w) || x.img ? jid('savol matni yozilmagan') : yen('bo‘sh savol, darsga kirmaydi');
    return X;
  }
  if (q.length > 240) jid('savol juda uzun, oxiri kesiladi');
  else if (q.length > 180) yen('savol uzun, telefonda mayda chiqadi');
  if (['test', 'so', 'tr'].includes(tur)) {
    const kerak = tur === 'tr' ? 3 : 2;
    if (tola.length < kerak) jid('kamida ' + kerak + ' ta variant kerak');
    if (takror(o)) jid('ikki variant bir xil');
    if (tola.some(v => v.length > 120)) jid('variant juda uzun, oxiri kesiladi');
    else if (tola.some(v => v.length > 100)) yen('variant uzun, telefonda mayda chiqadi');
  }
  if (tur === 'test' && tola.length >= 2 && !(Number.isInteger(x.c) && o[x.c])) jid('to‘g‘ri javob belgilanmagan');
  if (tur === 'yoz' && !matn(x.w)) jid('to‘g‘ri javob yozilmagan');
  if (tur === 'sl' && !(Number(x.mn) < Number(x.mx) && Number(x.v) >= Number(x.mn) && Number(x.v) <= Number(x.mx))) jid('to‘g‘ri son oraliqdan tashqarida');
  if (x.img && yiq.has(x.img)) jid('rasm yuklanmadi');
  return X;
}

/** Bitta bosqich: [[daraja, matn]]. qs — darsning o'z savollari (yaroqlilari). */
export function bosqichXato(s, l, qs, yiq = new Set()) {
  const X = [];
  const jid = m => X.push(['jiddiy', m]);
  const yen = m => X.push(['yengil', m]);
  if (SAVOLLI.includes(s.t)) {
    if (!l.set && !(qs.length && bankli(s))) jid(qs.length ? 'bu o‘yin uchun mavzu tanlanmagan' : 'savol yo‘q: mavzu tanlang yoki o‘z savolingizni yozing');
    else if (qs.length && bankli(s) && s.t !== 'doska' && s.n > qs.length) yen(s.n + ' ta savol kerak, yozilgani ' + qs.length + ' ta');
    return X;
  }
  // savoli alohida maydonda: nomi o'zgartirilgan bo'lsa, doskada nomi savol o'rnida chiqadi
  if (['ochiq', 'ovoz', 'bulut', 'belgi', 'jadval'].includes(s.t)) {
    if (!matn(s.q) && norm(s.name) === norm(TURLAR[s.t][0])) jid('savol matni yozilmagan');
    else if (matn(s.q).length > 180) yen('savol uzun, telefonda mayda chiqadi');
  }
  if (s.t === 'ovoz') {
    if ((s.o || []).filter(matn).length < 2) jid('kamida 2 ta variant kerak');
    if (takror(s.o || [])) jid('ikki variant bir xil');
  }
  if (s.t === 'belgi') {
    if (!matn(s.txt)) jid('matn yozilmagan');
    else if (!s.ok?.length) jid('to‘g‘ri gaplar belgilanmagan');
  }
  if (s.t === 'jadval') {
    if (!s.it?.some(y => matn(y.x))) jid('bandlar yozilmagan');
    else if (s.it.some(y => !(y.c < (s.cats || []).length))) jid('bandning ustun raqami noto‘g‘ri');
    if (takror(s.cats || [])) jid('ikki ustun bir xil');
  }
  if (s.t === 'kazus' && !matn(s.txt) && !s.ref) jid('kazus matni yozilmagan');
  if (s.t === 'notes' && !matn(s.txt) && !l.set) jid('qoidalar yozilmagan');
  if (s.t === 'video' && !s.yt && !l.set) jid('video havolasi yo‘q');
  if (s.t === 'uy' && !l.set) yen('mavzu tanlanmagan, vazifa yuborilmaydi');
  if (s.t === 'taqdim') {
    const sl = s.sl || [];
    if (!sl.some(g => g.k === 'q' || g.k === 'p' || g.img || matn(g.h) || matn(g.txt))) jid('slaydlar bo‘sh');
    else
      sl.forEach((g, j) => {
        const N = j + 1 + '-slayd: ';
        if (g.k === 'q') for (const [d, m] of savolXato({ ...g, tur: 'test' }, yiq)) matn(g.q).length < 3 ? jid(N + 'savol matni yozilmagan') : d === 'jiddiy' ? jid(N + m) : yen(N + m);
        if (g.k === 'q' && (g.o || []).length > 4) jid(N + 'variant 4 tadan ko‘p');
        if (g.k === 't' && !g.img && !matn(g.h) && !matn(g.txt)) yen(N + 'bo‘sh');
        if (g.img && yiq.has(g.img)) jid(N + 'rasm yuklanmadi');
      });
  }
  return X;
}

/** Darsdagi hamma rasmlar (yuklanishini sahifa tekshiradi). */
export const rasmlar = l => [...new Set([...(l.qs || []).map(x => x.img), ...(l.sg || []).flatMap(s => (s.sl || []).map(g => g.img))].filter(Boolean))];

/** Butun dars → [{ daraja, joy: 'savol' | 'bosqich', i, matn }], jiddiylari tepada. l.qs — muharrirdagi tartibda, bo'shlari ham. */
export function darsTekshir(l, yiq = new Set()) {
  const R = [];
  const qs = l.qs || [];
  const bor = new Map();
  const yaroqli = [];
  qs.forEach((x, i) => {
    const X = savolXato(x, yiq);
    if (matn(x.q).length >= 3) {
      if (!X.some(([d]) => d === 'jiddiy')) yaroqli.push(x);
      const k = norm(x.q);
      if (bor.has(k)) X.push(['yengil', bor.get(k) + 1 + '-savol bilan bir xil']);
      else bor.set(k, i);
    }
    for (const [daraja, m] of X) R.push({ daraja, joy: 'savol', i, matn: i + 1 + '-savol: ' + m });
  });
  const test = yaroqli.filter(x => x.tur !== 'og'); // og'zaki savol faqat g'ildirakda aytiladi, telefonga chiqmaydi
  (l.sg || []).forEach((s, i) => {
    for (const [daraja, m] of bosqichXato(s, l, test, yiq)) R.push({ daraja, joy: 'bosqich', i, matn: i + 1 + '-bosqich «' + s.name + '»: ' + m });
  });
  if (!l.sg?.length) R.push({ daraja: 'jiddiy', joy: 'bosqich', i: 0, matn: 'Darsda bosqich yo‘q' });
  return R.sort((a, b) => (a.daraja === 'yengil') - (b.daraja === 'yengil'));
}
