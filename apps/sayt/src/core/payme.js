// 19.12: Payme havolasidagi qaytish manzili (c=) — sof funksiya (test: test/payme.test.mjs)
export const PAYME = /^https:\/\/(checkout|test)\.paycom\.uz\/([A-Za-z0-9+/=]+)$/;

// Payme havolasidagi qaytish manzilini (c=) joriy domenga moslash: doyse.uz → mini.doyse.uz
export function paymeShuYerga(url, origin = location.origin) {
  const m = PAYME.exec(String(url || ''));
  if (!m || !/^https:\/\/([a-z0-9-]+\.)?doyse\.uz$/.test(origin)) return url;
  let q;
  try {
    q = atob(m[2]);
  } catch {
    return url;
  }
  const yangi = q.replace(/;c=https:\/\/([a-z0-9-]+\.)?doyse\.uz(?=\/)/, ';c=' + origin);
  return yangi === q ? url : 'https://' + m[1] + '.paycom.uz/' + btoa(yangi);
}
