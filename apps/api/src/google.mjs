// 14.11 (24-poll 4/23): Google bilan kirish. Google Identity Services ID tokeni (JWT, RS256) serverda tekshiriladi.
// Telegrami yo'q foydalanuvchi — alohida veb-hisob: manfiy tg (-1e12 dan), Telegram ID lari bilan to'qnashmaydi.
// Telegram bilan kirgan foydalanuvchi Profilda Google ulasa — keyingi Google kirishlar shu Telegram hisobiga olib boradi.
// Kalit: env.GOOGLE_CLIENT_ID (ochiq qiymat). Bo'lmasa — Google kirish o'chiq, tugma ko'rinmaydi.
import { who } from './sayt.mjs';
import { now } from './util.mjs';

const ISS = ['accounts.google.com', 'https://accounts.google.com'];
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const b64u = s =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c =>
    c.charCodeAt(0),
  );
const json64 = s => JSON.parse(new TextDecoder().decode(b64u(s)));

let JW = null; // { keys, exp } — izolyat xotirasida 1 soat
async function jwks() {
  if (JW && JW.exp > Date.now()) return JW.keys;
  const r = await fetch(JWKS_URL);
  if (!r.ok) throw new Error('jwks');
  JW = { keys: (await r.json()).keys || [], exp: Date.now() + 3600e3 };
  return JW.keys;
}

// Sof tekshiruv (test uchun keys tashqaridan beriladi). To'g'ri bo'lsa — payload, aks holda null.
export async function verifyGoogle(tok, aud, keys, t = Math.floor(now() / 1000)) {
  const p = String(tok || '').split('.');
  if (p.length !== 3 || !aud) return null;
  let h, pl;
  try {
    h = json64(p[0]);
    pl = json64(p[1]);
  } catch {
    return null;
  }
  const k = h.alg === 'RS256' && keys.find(x => x.kid === h.kid);
  if (!k) return null;
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: k.kty, n: k.n, e: k.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const ok = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    b64u(p[2]),
    new TextEncoder().encode(`${p[0]}.${p[1]}`),
  );
  if (!ok || !ISS.includes(pl.iss) || pl.aud !== aud || !(pl.exp > t) || !pl.sub || pl.email_verified === false)
    return null;
  return pl;
}

const cred = async (S, c) => verifyGoogle(c, S.env?.GOOGLE_CLIENT_ID, await jwks());

export const PUBLIC_GOOGLE = {
  // 17.12 (Sultan, kirish 1-karta): kirish faqat Telegram orqali — Google bilan kirish o'chirildi
  'web.google.cfg'(S) {
    return { ok: 1, id: '' };
  },
  'web.login.google'() {
    return { err: 'off' };
  },
  // Telegram hisobiga Google ulash: shundan keyin Google bilan kirish shu hisobga olib boradi
  async 'web.google.link'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (!(s.tg > 0)) return { err: 'tg' }; // faqat Telegram hisobi asosiy bo'la oladi
    const p = await cred(S, b.cred);
    if (!p) return { err: 'sign' };
    await S.set(`gg_${p.sub}`, s.tg);
    await S.set(`ggr_${s.tg}`, { sub: p.sub, email: p.email || '', t: now() });
    return { ok: 1, email: p.email || '' };
  },
};
