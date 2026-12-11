// Umumiy ma'lumot manbalari (keshlangan): statistika va fanlar katalogi, sertifikat, o'yinlar.
// Har funksiya bitta so'rov qiladi va natijani sahifa ochiq turganda qayta ishlatadi.
import { api, apiGet } from './api.js';
import { S } from './sessiya.js';

const bir = new Map();
const bitta = (k, f, ttl = 60_000) => {
  const x = bir.get(k);
  if (x && Date.now() - x.t < ttl) return x.p;
  const p = f().then(r => {
    if (r?.err) bir.delete(k);
    return r;
  });
  bir.set(k, { t: Date.now(), p });
  return p;
};
export const tozala = k => (k ? bir.delete(k) : bir.clear());

/** GET /api?action=stats — talabalar soni, narxlar, imtihon sanasi, fanlar katalogi (kurs, mavzular soni). */
export const statistika = () => bitta('stats', () => apiGet('stats', { k: 5 }, { ttl: 300_000 }), 300_000);

/** Fanlar: [{ id, n, kurs, st, q (savol), m (mavzu) }] */
export async function fanlar() {
  const s = await statistika();
  if (s.err) return s;
  return { ok: 1, fans: (s.fans || []).map(f => ({ ...f, kurs: f.kurs || 1 })) };
}

export const sertUy = () => bitta('sert.home:' + (S.token || ''), () => api('sert.home', { token: S.token || undefined }));

/** Milliy sertifikat imtihonigacha kunlar (serverdagi sana; bo'lmasa null). */
export function imtihongacha(sana) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(sana || ''))) return null;
  const d = Math.ceil((Date.parse(sana) - Date.now()) / 864e5);
  return d >= 0 ? d : null;
}

// «So'nggi foydalanilganlar» (G9) — qurilmada saqlanadi, sahifa ochilganda yoziladi
const K_SONGGI = 'dy_songgi';
export function songgiQosh(x) {
  try {
    const L = JSON.parse(localStorage.getItem(K_SONGGI) || '[]').filter(y => y.url !== x.url);
    L.unshift({ ...x, t: Date.now() });
    localStorage.setItem(K_SONGGI, JSON.stringify(L.slice(0, 8)));
  } catch {}
}
export function songgilar() {
  try {
    return JSON.parse(localStorage.getItem(K_SONGGI) || '[]');
  } catch {
    return [];
  }
}
