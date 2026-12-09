/* 09.12 (20-poll, DOY-0043): Studiya AI'siz — yozilgan mavzuga bankdagi eng yaqin 3 mavzu va kazus matni. Sof funksiyalar, sinov: apps/web/test/yaqin.mjs */
const yqSoz = s =>
  yqMatn(s)
    .split(/[^\p{L}\d]+/u)
    .filter(w => w.length > 2 && !/^(dars|mavzu|haqida|uchun|bilan|mustahkamlash|tushuncha|tushunchasi)$/.test(w));
// o'zbekchada qo'shimcha oxiriga qo'shiladi: so'z boshi (5 harfgacha) mos kelsa — bitta o'zak
const yqOx = (a, b) => {
  const n = Math.min(5, a.length, b.length);
  return n > 2 && a.slice(0, n) === b.slice(0, n);
};
// institut nomi mavzu sarlavhasida yo'q («zaruriy mudofaa» → istisno qiluvchi holatlar): yozilgani → sarlavhadagi ibora (apostrofsiz, kichik harf)
const YQ_INST = [
  [/zaruriy mudofaa|oxirgi zarurat|asosli tavakkal|kam ahamiyatli/, 'istisno qiluvchi holatlar'],
  [/\bqasd|ehtiyotsizlik|\bayb\b|aybning|aybdorlik|\bmotiv/, 'subyektiv tomoni'],
  [/suiqasd|jinoyatga tayyorgarlik|ixtiyoriy qaytish/, 'tamom bolmagan'],
  [/retsidiv|jinoyatlar majmu|takroran/, 'jinoyatlar kopligi'],
  [/amnistiya|\bafv|shartli hukm/, 'jazodan ozod qilish'],
  [/dalolatchi|tashkilotchi|uyushgan guruh/, 'ishtirokchilik'],
  [/aqli noraso|maxsus subyekt/, 'jinoyat subyekti'],
  [/neustoyka|zakalat|kafillik/, 'bajarilishini taminlash'],
  [/davo muddat/, 'huquqidagi muddatlar'],
  [/unitar|federatsiya|monarxiya/, 'davlatning shakllari'],
  [/gipoteza|dispozitsiya/, 'huquq normalari'],
  [/saylov/, 'siyosiy huquqlar'],
  [/tatil/, 'dam olish vaqti'],
  [/ish haqi|maosh/, 'mehnatga haq'],
  [/ishdan bosha/, 'mehnat shartnomasini ozgartirish'],
];
const yqMatn = s =>
  String(s || '')
    .toLowerCase()
    .replace(/[ʻʼ‘’'`´]/g, '');
function yaqin3(q, L) {
  const inst = YQ_INST.filter(([r]) => r.test(yqMatn(q))).map(x => x[1]),
    W = yqSoz(q),
    T = L.map(t => yqSoz(t.title)),
    // kam mavzuda uchraydigan so'z («mudofaa») ko'p uchraydiganidan («huquq») muhimroq
    w = W.map(x => Math.log(1 + L.length / (1 + T.filter(t => t.some(y => yqOx(x, y))).length)));
  return L.map((t, i) => ({
    t,
    b: W.reduce(
      (a, x, j) => a + (T[i].includes(x) ? 1.2 : T[i].some(y => yqOx(x, y)) ? 1 : 0) * w[j],
      inst.some(x => yqMatn(t.title).includes(x)) ? 50 : 0,
    ),
    n: T[i].length,
  }))
    .filter(x => x.b > 0)
    .sort((a, c) => c.b - a.b || a.n - c.n)
    .slice(0, 3)
    .map(x => x.t);
}
// savollar bankidagi eng to'liq vaziyatli savol — doskadagi kazus matni (javobi ko'rsatilmaydi)
function yqKazus(items) {
  const q = (items || [])
    .map(y => String(y?.q || '').trim())
    .filter(x => x.length >= 110)
    .sort(
      (a, b) =>
        /[A-Z]\.\s?[A-Z]?\.?|fuqaro|sud/.test(b) - /[A-Z]\.\s?[A-Z]?\.?|fuqaro|sud/.test(a) || b.length - a.length,
    );
  return (q[0] || '').slice(0, 1500);
}
