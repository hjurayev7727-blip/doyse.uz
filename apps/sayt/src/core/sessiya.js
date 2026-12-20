// Kim kirgan: sessiya tokeni, profil, rollar. K22 — eski sayt bilan bir xil kalit (localStorage «dy_web»), hech kim qayta kirmaydi.
// Oqim (eski real.js bilan bir xil): token → web.fans (fanlar, Premium/VIP) → web.use(fan) → stok → v33.home (XP, tanga, seriya).
import { api } from './api.js';
import { initData, telegramdami } from './tg.js';
import { sinxBoshla } from './sinx.js';

const K_TOKEN = 'dy_web';
const K_FAN = 'dy_fan';

const ol = k => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const yoz = (k, v) => {
  try {
    v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  } catch {}
};

/** Hamma sahifalar o'qiydigan holat. */
export const S = {
  token: ol(K_TOKEN),
  tayyor: false, // birinchi yuklash tugadimi
  ism: '',
  rol: 'mehmon', // mehmon | talaba | ustoz | admin
  premium: false,
  yo: '', // 18.12: Premium yo'nalishi — 's' (Sertifikat) | 'f' (Fanlar); '' — ikkalasi (VIP, sinov, eski obuna)
  vip: false,
  fanlarim: [], // [{ fan, gr, sgr }]
  joriyFan: ol(K_FAN) || '',
  stok: null,
  ustoz: false, // Creator / seminar ustozi (web.who)
  guruhlar: [], // ustoz guruhlari
  xp: 0,
  tanga: 0,
  seriya: 0,
  orin: 0,
  aniq: null,
  uy: null, // v33.home javobi (Bugungi vazifa va boshqalar)
};

let tayyorOk;
const tayyorP = new Promise(ok => (tayyorOk = ok));
/** Birinchi yuklash tugashini kutadi (sahifalar kim kirganini bilib chizilsin). */
export const tayyorKut = () => tayyorP;

const tinglovchi = new Set();
export const kuzat = f => (tinglovchi.add(f), () => tinglovchi.delete(f));
const xabar = () => tinglovchi.forEach(f => f(S));
// 12.12 (Y1): mini app tezligi — oxirgi holat (ism, fan, stok, coin…) saqlanadi; keyingi ochilishda sahifa darhol chiziladi,
// server javobi orqadan keladi. Muhim narsa o'zgarsa (rol, fan, stok, Premium) — sahifa qayta chiziladi, aks holda faqat tepa panel.
const K_SNAP = 'dy_s';
const SNAP = ['ism', 'premium', 'yo', 'vip', 'fanlarim', 'rol', 'ustoz', 'guruhlar', 'stok', 'joriyFan', 'xp', 'tanga', 'seriya', 'orin', 'aniq', 'uy'];
const MUHIM = ['rol', 'stok', 'joriyFan', 'premium', 'vip', 'ism'];
const jimTinglovchi = new Set();
/** Faqat tepa panel uchun: sahifani qayta chizmasdan coin, seriya kabi raqamlarni yangilash. */
export const jimKuzat = f => (jimTinglovchi.add(f), () => jimTinglovchi.delete(f));
function snapOl() {
  try {
    const o = JSON.parse(ol(K_SNAP) || 'null');
    return o && o.token === S.token && o.stok ? o : null;
  } catch {
    return null;
  }
}
function snapYoz() {
  const o = { token: S.token };
  for (const k of SNAP) o[k] = S[k];
  try {
    yoz(K_SNAP, JSON.stringify(o));
  } catch {}
}

const cookieBor = () => {
  try {
    return /(?:^|;\s*)dy_k=1(?:;|$)/.test(document.cookie);
  } catch {
    return false;
  }
};
// tirik token cookie'ga ham yoziladi: cookie yo'q bo'lsa darhol, bor bo'lsa 30 kunda bir marta (400 kunlik muddat uzayadi)
const K_CK = 'dy_ck';
function cookieYangila() {
  if (cookieBor() && Date.now() - (Number(ol(K_CK)) || 0) < 30 * 864e5) return;
  api('web.login.cookie', { token: S.token }).then(r => r.ok && yoz(K_CK, String(Date.now())));
}

export const kirganmi = () => !!S.token && S.rol !== 'mehmon';
// 18.12 (Sultan, 15 karta): Premium — bitta yo'nalish; VIP va ustoz/admin — hammasi
export const ochiq = y => S.rol === 'admin' || S.vip || (S.premium && (!S.yo || S.yo === y));

export async function yuklash() {
  // Telegram ichida, kirilmagan bo'lsa: initData orqali kirish (qayta so'ramasdan)
  if (!S.token && telegramdami() && initData()) {
    const r = await api('web.login.init', { init: initData() });
    if (r.token) tokenQoy(r.token);
  }
  // 20.12 (Sultan: kanal havolasidan kirsa qayta kirish so'raladi): localStorage o'chgan bo'lsa (iOS Safari ITP, Telegram
  // ichki brauzeri) — server qo'ygan HttpOnly cookie'dan tiklanadi. dy_k belgisi yo'q bo'lsa so'rov yuborilmaydi (mehmonlar uchun tekin).
  if (!S.token && cookieBor()) {
    const r = await api('web.login.cookie');
    if (r.token) tokenQoy(r.token);
  }
  if (!S.token) return tugat();
  const snap = snapOl();
  let oldin = null;
  if (snap) {
    for (const k of SNAP) S[k] = snap[k];
    oldin = Object.fromEntries(MUHIM.map(k => [k, JSON.stringify(S[k])]));
    tugat();
  }
  // P3 (12.12): token bor — tarmoq xatosida darhol «mehmon» ko'rsatilmaydi: 3 marta qayta urinadi, shu payt skelet turadi
  const wP = api('web.who', { token: S.token }); // 18.12 (bot sekin): web.fans bilan parallel — bitta tarmoq aylanishi kam
  let f = await api('web.fans', { token: S.token });
  for (const ms of [600, 1500, 3000]) {
    if (!f.err || f.err === 'auth') break;
    await new Promise(r => setTimeout(r, ms));
    f = await api('web.fans', { token: S.token });
  }
  S.tarmoqXato = !!f.err && f.err !== 'auth';
  if (f.err === 'auth') {
    tokenQoy(null);
    return tugat();
  }
  if (f.err) return tugat(); // tarmoq: mehmon ko'rinishida, keyin qayta urinish (visibilitychange)
  cookieYangila();
  sinxBoshla(S.token, f.pref); // 17.12: sayt ⇄ mini app sozlamalari
  S.ism = f.name || '';
  S.ism1 = !!f.ism1; // Q7: familiya yo'q — bir marta so'raladi
  S.premium = !!f.prem;
  S.yo = f.yo === 's' || f.yo === 'f' ? f.yo : '';
  S.vip = !!f.vip;
  S.fanlarim = f.my || [];
  S.rol = f.staff ? (f.r === 'a' ? 'admin' : 'ustoz') : 'talaba';
  const fan = (S.fanlarim.find(m => m.fan === S.joriyFan) || S.fanlarim.find(m => m.fan === f.last) || S.fanlarim[0])?.fan;
  const [w, u] = await Promise.all([
    wP,
    fan ? api('web.use', { token: S.token, fan }) : Promise.resolve({}),
  ]);
  if (w.ok) {
    S.ustoz = !!(w.creator || w.staff);
    S.guruhlar = w.groups || [];
    if (w.admin) S.rol = 'admin';
    else if (S.ustoz && S.rol === 'talaba') S.rol = 'ustoz';
  }
  if (u.stok) {
    S.stok = u.stok;
    S.joriyFan = fan;
    const [uy, st] = await Promise.all([api('v33.home', { stok: S.stok }), api('me.stats', { stok: S.stok })]);
    if (uy.ok) {
      S.uy = uy;
      S.xp = uy.xp || 0;
      S.tanga = uy.coins || 0;
      S.seriya = (uy.streak && (uy.streak.cur ?? uy.streak.streak)) || 0;
    }
    if (st.ok) ((S.orin = st.place || 0), (S.aniq = st.total ? Math.round((100 * (st.correct || 0)) / st.total) : null)); // U12/U33: to'g'ri javob %
  }
  if (S.stok) snapYoz();
  else yoz(K_SNAP, null);
  if (oldin && MUHIM.every(k => oldin[k] === JSON.stringify(S[k]))) {
    jimTinglovchi.forEach(fn => fn(S));
    return S;
  }
  return tugat();
}

function tugat() {
  S.tayyor = true;
  tayyorOk();
  xabar();
  return S;
}

export function tokenQoy(t) {
  S.token = t || null;
  yoz(K_TOKEN, t || null);
  if (!t) (yoz(K_SNAP, null), yoz(K_CK, null));
  if (!t) Object.assign(S, { rol: 'mehmon', ism: '', stok: null, uy: null, fanlarim: [], premium: false, yo: '', vip: false });
}

export async function fanTanla(fan) {
  S.joriyFan = fan;
  yoz(K_FAN, fan);
  await yuklash();
}

export async function chiqish() {
  if (S.token) await api('web.logout', { token: S.token });
  tokenQoy(null);
  xabar();
}

// Boshqa oynada kirish/chiqish yoki sahifaga qaytish — holat yangilanadi (eski saytdagi 18.11 tuzatish saqlandi)
addEventListener('storage', e => {
  if (e.key !== K_TOKEN) return;
  S.token = e.newValue;
  yuklash();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const t = ol(K_TOKEN);
  if (t !== S.token) {
    S.token = t;
    yuklash();
  }
});
