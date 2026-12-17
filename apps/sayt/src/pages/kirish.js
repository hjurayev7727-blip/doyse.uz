// Kirish (D10): parolsiz, FAQAT Telegram bot orqali (17.12, Sultan: Google olib tashlandi). Server amallari: web.login.start/poll/once.
// Telegram mini app ichida kirish avtomatik (sessiya.js → web.login.init), bu sahifa kerak bo'lmaydi.
// Bir marta tasdiqlangach token shu brauzerda «Chiqish» bosilmaguncha saqlanadi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { tokenQoy, yuklash, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { tashqiOch, telegramdami } from '../core/tg.js';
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

/** Telegram'dan qaytganda — kirishni yakunlaydi:
 *  1) botdagi «Brauzerda davom etish» havolasi: doyse.uz/#wo=<bir martalik kalit> (boshqa brauzerda ham ishlaydi);
 *  2) botdagi «Saytga qaytish» (?wl=<kod>) yoki shu brauzerda boshlangan, sahifa qayta ochilgan kirish. */
export async function kirishgaQaytish() {
  const wo = /(?:^#|&)wo=([a-z0-9]{32})/.exec(location.hash)?.[1];
  const wl = new URLSearchParams(location.search).get('wl');
  if (wo || wl) {
    const u = new URL(location.href);
    u.hash = '';
    u.searchParams.delete('wl');
    history.replaceState(history.state, '', u.pathname + u.search);
  }
  if (wo) {
    const r = await api('web.login.once', { t: wo });
    if (r.token) {
      tokenQoy(r.token);
      try {
        localStorage.removeItem(K_WL);
      } catch {}
      return;
    }
  }
  let x;
  try {
    x = (localStorage.getItem(K_WL) || '').split('|');
  } catch {
    return;
  }
  const [code, t, k] = x;
  if (!code || Date.now() - Number(t) > 10 * 60e3) return;
  const r = await api('web.login.poll', { code, k });
  if (r.token) tokenQoy(r.token);
  if (r.token || (r.err && r.err !== 'slow' && r.err !== 'net')) localStorage.removeItem(K_WL);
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
  const qr = kompyuter() ? h('div.kirish__qr', { hidden: true }) : null;

  tgTugma.addEventListener('click', () => telegramBilan({ tgTugma, holat, raqam, manzil, qr }));
  if (qr) queueMicrotask(() => telegramBilan({ tgTugma, holat, raqam, manzil, qr, ochish: false }));

  return {
    title: 'Kirish',
    node: h(
      'div.sahifa.kirish',
      h(
        'div.karta.kirish__karta',
        sarlavha({ nom: "Doyse'ga kirish", izoh: 'Parol va ro‘yxat kerak emas: botda bir marta «Tasdiqlash» ni bosing — shu qurilma sizni eslab qoladi.' }),
        qr,
        qr && h('div.kirish__yoki', h('span', 'yoki')),
        tgTugma,
        raqam,
        holat,
        h('p.kichik', 'Kirish orqali siz ', h('a', { href: '/shartlar' }, 'foydalanish shartlari'), ' va ', h('a', { href: '/maxfiylik' }, 'maxfiylik siyosati'), 'ga rozilik bildirasiz.'),
      ),
    ),
  };
}

// 17.12 (Sultan, kirish 5-karta): kompyuterda QR ham — telefon kamerasi bilan skanerlansa bot ochiladi, «Tasdiqlash» dan keyin kompyuter o'zi kiradi
const kompyuter = () => !telegramdami() && matchMedia('(min-width: 768px) and (pointer: fine)').matches;

async function telegramBilan({ tgTugma, holat, raqam, manzil, qr, ochish = true, qayta = 0 }) {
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
  if (qr) {
    const { renderSVG } = await import('uqr');
    const rasm = h('span.kirish__qr-rasm', { role: 'img', 'aria-label': 'Telegram orqali kirish uchun QR kod' });
    rasm.innerHTML = renderSVG(url, { border: 1 });
    mount(qr, rasm, h('p.kichik', 'Telefon kamerasi bilan skanerlang va botda «Tasdiqlash» ni bosing'));
    qr.hidden = false;
  }
  if (ochish) {
    holat.textContent = 'Telegram ochildi. Botda «Tasdiqlash» tugmasini bosing…';
    tashqiOch(url);
    tgTugma.querySelector('span').textContent = 'Telegramni qayta ochish';
  } else holat.textContent = '';
  const t0 = Date.now();
  let band = false;
  const tekshir = async () => {
    if (band) return;
    if (!holat.isConnected) return clearInterval(soroq); // sahifadan chiqildi
    if (Date.now() - t0 > 5 * 60e3) {
      clearInterval(soroq);
      // kompyuterda QR o'zi yangilanadi (30 daqiqagacha), aks holda — tugmani qayta bosish
      if (qr && qayta < 6) return telegramBilan({ tgTugma, holat, raqam, manzil, qr, ochish: false, qayta: qayta + 1 });
      if (qr) qr.hidden = true;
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
      if (qr) qr.hidden = true;
      holat.textContent = x.err === 'cancel' ? 'Kirish botda bekor qilindi.' : 'Kod eskirdi. Tugmani qayta bosing.';
    }
  };
  soroq = setInterval(tekshir, 2000);
  // telefonda Telegram'dan qaytganda darhol tekshirish (fon rejimida taymer to'xtaydi)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && tekshir(), { once: true });
}

export { ikon };
