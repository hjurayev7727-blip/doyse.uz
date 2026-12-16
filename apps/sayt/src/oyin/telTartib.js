// 17.12 (Sultan: «yashil deb aytib qo'yishi mumkin»): har telefonda javoblar tartibi va rangi o'zicha.
/** 17.12: telefon uchun javoblar tartibi — urug' (pid+savol) bo'yicha doimiy aralash; «hammasi/hech biri» kabi variant o'z joyida qoladi. */
export function telTartib(o, urug) {
  let x = 2166136261;
  for (let i = 0; i < urug.length; i++) x = Math.imul(x ^ urug.charCodeAt(i), 16777619);
  const tasodif = () => ((x = Math.imul(x ^ (x >>> 15), 2246822507) ^ Math.imul(x ^ (x >>> 13), 3266489909)), (x >>> 0) / 4294967296);
  const qotgan = j => /hammasi|barchasi|^barcha |hech (biri|qaysi)|yuqoridagi/i.test(String(o[j]));
  const erkin = o.map((_, j) => j).filter(j => !qotgan(j));
  for (let i = erkin.length - 1; i > 0; i--) {
    const k = Math.floor(tasodif() * (i + 1));
    [erkin[i], erkin[k]] = [erkin[k], erkin[i]];
  }
  return o.map((_, j) => (qotgan(j) ? j : erkin.shift()));
}
