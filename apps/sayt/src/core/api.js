// Server bilan aloqa. Mavjud API o'zgarmaydi (K2): POST /api, tanasi { a: 'amal', ...parametrlar }.
// Xato bo'lsa istisno otilmaydi — { err } qaytadi (eski kod bilan bir xil shartnoma), tarmoq xatosi — { err: 'net' }.

const KESH = new Map(); // GET so'rovlari uchun qisqa muddatli xotira (bitta sahifa ochilishi davomida)

export async function api(a, body = {}, { signal } = {}) {
  try {
    const r = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a, ...body }),
      signal,
      credentials: 'same-origin',
    });
    if (r.status === 429) return { err: 'slow' };
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? j : { err: 'srv' };
  } catch (e) {
    if (e?.name === 'AbortError') return { err: 'abort' };
    return { err: 'net' };
  }
}

/** GET /api?action=… (edge keshlangan ochiq ma'lumotlar: oyinlar, stats, jonli…). */
export async function apiGet(action, params = {}, { ttl = 60_000 } = {}) {
  const q = new URLSearchParams({ action, ...params }).toString();
  const k = q;
  const hit = KESH.get(k);
  if (hit && Date.now() - hit.t < ttl) return hit.v;
  try {
    const r = await fetch('/api?' + q, { credentials: 'same-origin' });
    const j = await r.json().catch(() => ({ err: 'srv' }));
    if (!j.err) KESH.set(k, { t: Date.now(), v: j });
    return j;
  } catch {
    return { err: 'net' };
  }
}

/** Foydalanuvchiga tushunarli xato matni. */
export function xatoMatni(err) {
  return (
    {
      net: "Internet bilan aloqa yo'q. Tarmoqni tekshirib, qayta urinib ko'ring.",
      slow: "Juda ko'p so'rov yuborildi. Bir daqiqadan keyin qayta urinib ko'ring.",
      auth: 'Davom etish uchun hisobingizga kiring.',
      srv: "Serverda vaqtinchalik nosozlik. Birozdan keyin qayta urinib ko'ring.",
      off: "Bu bo'lim vaqtincha o'chirilgan.",
    }[err] || "Nimadir xato ketdi. Qayta urinib ko'ring."
  );
}
