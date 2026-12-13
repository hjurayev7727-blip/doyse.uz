// Kirish (D10): Telegram bot orqali yoki Google bilan, parolsiz. Server amallari o'zgarmagan: web.login.start/poll, web.login.google.
// Telegram mini app ichida kirish avtomatik (sessiya.js → web.login.init), bu sahifa kerak bo'lmaydi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { tokenQoy, yuklash, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { tashqiOch } from '../core/tg.js';
import { sarlavha, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import './kirish.css';

const K_WL = 'dy_wl';
let soroq = null;

const qayt = q => {
  const u = q?.get('qayt') || '/';
  return u.startsWith('/') && !u.startsWith('//') ? u : '/';
};

async function muvaffaqiyat(token, manzil) {
  tokenQoy(token);
  try {
    localStorage.removeItem(K_WL);
  } catch {}
  await yuklash();
  xabarnoma('Xush kelibsiz!');
  bor(manzil, { almashtir: true });
}

/** Telegram'dan qaytganda (sahifa qayta ochilgan bo'lsa) — boshlangan kirishni davom ettiradi. */
export async function kirishgaQaytish() {
  let x;
  try {
    x = (localStorage.getItem(K_WL) || '').split('|');
  } catch {
    return;
  }
  const [code, t, k] = x;
  if (!code || Date.now() - Number(t) > 5 * 60e3) return;
  const r = await api('web.login.poll', { code, k });
  if (r.token) {
    tokenQoy(r.token);
    localStorage.removeItem(K_WL);
  }
}

export default function kirish({ query }) {
  const manzil = qayt(query);
  if (kirganmi()) {
    queueMicrotask(() => bor(manzil, { almashtir: true }));
    return h('div');
  }
  const holat = h('p.kirish__holat', { 'aria-live': 'polite' });
  const raqam = h('p.kirish__raqam', { hidden: true });
  const tgTugma = tugma('Telegram orqali kirish', { tur: 'kok', ikonka: 'telegram', keng: true });
  const google = h('div.kirish__google');

  tgTugma.addEventListener('click', () => telegramBilan({ tgTugma, holat, raqam, manzil }));
  googleTayyorla(google, manzil);

  return {
    title: 'Kirish',
    node: h(
      'div.sahifa.kirish',
      h(
        'div.karta.kirish__karta',
        sarlavha({ nom: "Doyse'ga kirish", izoh: "Parol kerak emas. Hisobingiz Telegram va Google bilan bog'langan — qaysi biri qulay bo'lsa." }),
        tgTugma,
        raqam,
        holat,
        h('div.kirish__yoki', h('span', 'yoki')),
        google,
        h('p.kichik', 'Kirish orqali siz ', h('a', { href: '/shartlar' }, 'foydalanish shartlari'), ' va ', h('a', { href: '/maxfiylik' }, 'maxfiylik siyosati'), 'ga rozilik bildirasiz.'),
      ),
    ),
  };
}

async function telegramBilan({ tgTugma, holat, raqam, manzil }) {
  clearInterval(soroq);
  holat.textContent = 'Kod tayyorlanmoqda…';
  const r = await api('web.login.start');
  if (!r.ok) {
    holat.textContent = "Ulanib bo'lmadi. Birozdan keyin qayta urinib ko'ring.";
    return;
  }
  const url = `https://t.me/${r.bot}?start=wl_${r.code}`;
  try {
    localStorage.setItem(K_WL, `${r.code}|${Date.now()}|${r.k || ''}`);
  } catch {}
  if (r.num) {
    mount(raqam, 'Botdagi raqam bilan solishtiring: ', h('b', String(r.num)));
    raqam.hidden = false;
  }
  holat.textContent = 'Telegram ochildi. Botda «Tasdiqlash» tugmasini bosing…';
  tashqiOch(url);
  tgTugma.querySelector('span').textContent = 'Telegramni qayta ochish';
  const t0 = Date.now();
  let band = false;
  const tekshir = async () => {
    if (band) return;
    if (Date.now() - t0 > 5 * 60e3) {
      clearInterval(soroq);
      holat.textContent = 'Kod eskirdi. Tugmani qayta bosing.';
      return;
    }
    band = true;
    const x = await api('web.login.poll', { code: r.code, k: r.k });
    band = false;
    if (x.token) {
      clearInterval(soroq);
      holat.textContent = 'Tayyor';
      muvaffaqiyat(x.token, manzil);
    } else if (x.err && x.err !== 'slow' && x.err !== 'net') {
      clearInterval(soroq);
      holat.textContent = x.err === 'cancel' ? 'Kirish botda bekor qilindi.' : 'Kod eskirdi. Tugmani qayta bosing.';
    }
  };
  soroq = setInterval(tekshir, 2000);
  // telefonda Telegram'dan qaytganda darhol tekshirish (fon rejimida taymer to'xtaydi)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && tekshir(), { once: true });
}

async function googleTayyorla(joy, manzil) {
  const cfg = await api('web.google.cfg');
  if (!cfg?.id) {
    joy.append(h('p.kichik', "Google orqali kirish hozircha mavjud emas."));
    return;
  }
  await new Promise(ok => {
    if (window.google?.accounts?.id) return ok();
    const s = h('script', { src: 'https://accounts.google.com/gsi/client', async: true });
    s.onload = s.onerror = ok;
    document.head.append(s);
  });
  if (!window.google?.accounts?.id) return joy.append(h('p.kichik', "Google xizmati yuklanmadi."));
  window.google.accounts.id.initialize({
    client_id: cfg.id,
    callback: async res => {
      const x = await api('web.login.google', { cred: res.credential });
      if (x.token) muvaffaqiyat(x.token, manzil);
      else xabarnoma("Google bilan kirib bo'lmadi. Qayta urinib ko'ring.", 'xato');
    },
  });
  window.google.accounts.id.renderButton(joy, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'uz', width: Math.max(200, Math.min(320, Math.floor(joy.clientWidth || 320))) }); // 13.12: tor telefonda karta chetidan chiqmasin
}

export { ikon };
