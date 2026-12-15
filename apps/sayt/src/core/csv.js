// Excel uchun CSV (16.12): «;» — o'zbek/rus Excel ustun ajratkichi, BOM — o'zbekcha harflar to'g'ri ochilishi uchun.
// Matn = + - @ bilan boshlansa Excel uni formula deb bajaradi (ism «=HYPERLINK(…)»), shuning uchun oldiga ' qo'yiladi.
const katak = v => {
  const s = String(v ?? '');
  return '"' + (typeof v !== 'number' && /^[\s​-‏﻿]*[=+\-@＝＋－＠|\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"';
};
export const csvMatn = satrlar => '﻿' + satrlar.map(L => L.map(katak).join(';')).join('\r\n');
export function csvYukla(nom, satrlar) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csvMatn(satrlar)], { type: 'text/csv;charset=utf-8' }));
  a.download = nom.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50) + '.csv';
  document.body.append(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}
