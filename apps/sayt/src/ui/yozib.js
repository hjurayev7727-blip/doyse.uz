// 18.12: placeholder yoki matnni so'zma-so'z yozib, o'chirib, keyingisiga o'tadi (AI ustoz, Studio maydoni).
/** Placeholder'ni so'zma-so'z yozib almashtiradi; element DOM'dan chiqsa to'xtaydi. */
export function yozibAlmash(el, L, { attr = 'placeholder', boshla = 600 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return attr ? el.setAttribute(attr, L[0]) : (el.textContent = L[0]);
  let i = 0,
    n = 0,
    orqaga = false;
  const qoy = t => (attr ? el.setAttribute(attr, t) : (el.textContent = t));
  const qadam = () => {
    const s = L[i % L.length];
    if (!orqaga) {
      n++;
      qoy(s.slice(0, n));
      if (n >= s.length) return ((orqaga = true), setTimeout(tik, 1800));
    } else {
      n -= 2;
      qoy(s.slice(0, Math.max(0, n)));
      if (n <= 0) return ((orqaga = false), (n = 0), i++, setTimeout(tik, 350));
    }
    setTimeout(tik, orqaga ? 22 : 55);
  };
  let boshlandi = false;
  const tik = () => {
    if (!el.isConnected) {
      if (boshlandi) return; // sahifadan chiqildi
      return setTimeout(tik, 300);
    }
    boshlandi = true;
    qadam();
  };
  setTimeout(tik, boshla);
}

