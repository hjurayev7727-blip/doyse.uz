// 18.12: faqat qo'shtirnoqlar olinadi — o‘/g‘ tutuq belgisi qoladi («Ozbekiston» emas, «O‘zbekiston»)
// P56 (12.12): savol oxiridagi «('DHA' 8-sinf darsligi, 3-dars)» kabi manba matndan ajratiladi va savol ostida kichik qatorda ko'rinadi
export function manbaAjrat(t) {
  const m = /\s*\(\s*([^()]*(darslig|dars\b|-dars|modda|kodeks|qonun)[^()]*)\)\s*\??\s*$/i.exec(String(t || ''));
  if (!m || m.index < 10) return [t, ''];
  return [t.slice(0, m.index).trim() + (/\?\s*$/.test(t) && !/\?$/.test(t.slice(0, m.index).trim()) ? '?' : ''), m[1].replace(/["“”„«»]/g, '').trim()];
}
