// 17.12 (Sultan): Doysecha — ekranda yashaydigan pet (Kimi uslubida). Gapirmaydi, faqat harakat bilan his bildiradi.
// Surib ko'chiriladi, ikki barmoq (yoki g'ildirak / ikki marta bosish) bilan kattalashadi-kichiklashadi,
// chetga surilsa yarmi yashirinib mo'ralaydi. Joyi va o'lchami localStorage'da saqlanadi.
// Boshqa sahifalar kayfiyat beradi: petKayfiyat('quvonch' | 'xafa' | 'oylayapti' | 'uyqu' | 'salom', ms)
import { h } from '../core/dom.js';
import { maskot } from './maskot.js';

const KALIT = 'dy_pet';
const MIN = 56;
const MAX = 180;
const UYQU_MS = 45_000;
// to'liq ekranli joylar (doska, jonli o'yin, test ishlash) — pet xalaqit bermasin
const YASHIR = /^\/(doska|jonli|efir|kod\/|oyin\/|imtihon\/|mashq\/|duel\/|sertifikat\/(kunlik|sinov|qonun|oyin)|kitob\/)/;

let el;
let ichi;
let holat = { x: null, y: null, o: 84, yashirin: false, ochiq: true };
let asosKay = 'salom';
let vaqtliT;
let uyquT;
let harakatT;

const saqla = () => {
  try {
    localStorage.setItem(KALIT, JSON.stringify(holat));
  } catch {}
};
const chegara = (v, a, b) => Math.min(Math.max(v, a), b);

function chiz(kay) {
  ichi.replaceChildren(maskot({ kay, o: holat.o, gapir: false, cls: 'pet__maskot' }));
}

function joylash() {
  const o = holat.o;
  const kH = Math.round((o * 210) / 220);
  const pastBosh = innerWidth <= 1023 ? 100 : 24; // telefonda pastki tab panel ustida
  if (holat.x == null) {
    holat.x = innerWidth - o - 12;
    holat.y = innerHeight - kH - pastBosh;
  }
  // yashirin: yarmi ekran chetidan tashqarida
  const chap = holat.x + o / 2 < innerWidth / 2;
  const x = holat.yashirin ? (chap ? -o * 0.55 : innerWidth - o * 0.45) : chegara(holat.x, 4, innerWidth - o - 4);
  const y = chegara(holat.y, 60, innerHeight - kH - 8);
  holat.y = y;
  el.style.transform = `translate(${x}px, ${y}px)`;
  el.classList.toggle('pet--yashirin', holat.yashirin);
  el.classList.toggle('pet--chap', chap);
}

/** Vaqtincha kayfiyat (natija, seriya). ms o'tgach asosiy holatga qaytadi; ms yo'q bo'lsa — doimiy. */
export function petKayfiyat(kay, ms) {
  if (!el) return;
  clearTimeout(vaqtliT);
  if (!ms) asosKay = kay;
  chiz(kay);
  if (holat.yashirin && (kay === 'quvonch' || kay === 'xafa')) {
    holat.yashirin = false;
    joylash();
  }
  if (ms) vaqtliT = setTimeout(() => chiz(asosKay), ms);
}

function sakra() {
  el.classList.remove('pet--sakra');
  void el.offsetWidth;
  el.classList.add('pet--sakra');
  navigator.vibrate?.(12);
}

function uygot() {
  clearTimeout(uyquT);
  if (el?.dataset.uxlaydi) {
    delete el.dataset.uxlaydi;
    chiz(asosKay);
  }
  uyquT = setTimeout(() => {
    if (!el || asosKay === 'uyqu') return;
    el.dataset.uxlaydi = '1';
    chiz('uyqu');
  }, UYQU_MS);
}

// bekorchilikda o'zicha kichik harakatlar: atrofga qarash, sakrash, qo'l silkitish
function bekorchilik() {
  clearTimeout(harakatT);
  harakatT = setTimeout(
    () => {
      if (el && !el.dataset.uxlaydi && !document.hidden) {
        const r = Math.random();
        if (r < 0.4) el.classList.add('pet--qara');
        else if (r < 0.7) sakra();
        else el.classList.add('pet--aylan');
        setTimeout(() => el?.classList.remove('pet--qara', 'pet--aylan'), 1600);
      }
      bekorchilik();
    },
    7000 + Math.random() * 9000,
  );
}

function boshqaruv() {
  const nuqta = new Map();
  let bosh = null; // {x, y, hx, hy, o, d, vaqt, surildi}
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId);
    nuqta.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = el.getBoundingClientRect();
    const [a, b] = [...nuqta.values()];
    bosh = { x: e.clientX, y: e.clientY, hx: r.left, hy: r.top, o: holat.o, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, vaqt: Date.now(), surildi: false };
    el.classList.add('pet--ushlandi');
    uygot();
  });
  el.addEventListener('pointermove', e => {
    if (!bosh || !nuqta.has(e.pointerId)) return;
    nuqta.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [a, b] = [...nuqta.values()];
    if (b) {
      // ikki barmoq: kattalashtirish/kichiklashtirish
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (bosh.d) {
        holat.o = Math.round(chegara((bosh.o * d) / bosh.d, MIN, MAX));
        chiz(el.dataset.uxlaydi ? 'uyqu' : asosKay);
        joylash();
      }
      bosh.surildi = true;
      return;
    }
    const dx = e.clientX - bosh.x;
    const dy = e.clientY - bosh.y;
    if (!bosh.surildi && Math.hypot(dx, dy) < 6) return;
    bosh.surildi = true;
    holat.yashirin = false;
    holat.x = bosh.hx + dx;
    holat.y = bosh.hy + dy;
    el.classList.add('pet--suril');
    joylash();
  });
  const qoy = e => {
    nuqta.delete(e.pointerId);
    if (!bosh || nuqta.size) return;
    el.classList.remove('pet--ushlandi', 'pet--suril');
    if (bosh.surildi) {
      // chetga yaqin qo'yilsa — yarmi yashirinadi
      if (holat.x < -holat.o * 0.25 || holat.x > innerWidth - holat.o * 0.75) holat.yashirin = true;
      joylash();
      saqla();
    } else if (holat.yashirin) {
      holat.yashirin = false;
      holat.x = holat.x < innerWidth / 2 ? 8 : innerWidth - holat.o - 8;
      joylash();
      saqla();
    } else {
      sakra();
    }
    bosh = null;
  };
  el.addEventListener('pointerup', qoy);
  el.addEventListener('pointercancel', qoy);
  // ikki marta bosish: o'lchamni almashtirish (kichik ⇄ katta)
  el.addEventListener('dblclick', () => {
    holat.o = holat.o < 100 ? 140 : 72;
    chiz(el.dataset.uxlaydi ? 'uyqu' : asosKay);
    joylash();
    saqla();
  });
  // kompyuterda g'ildirak bilan o'lcham
  el.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      holat.o = Math.round(chegara(holat.o - Math.sign(e.deltaY) * 8, MIN, MAX));
      chiz(el.dataset.uxlaydi ? 'uyqu' : asosKay);
      joylash();
      saqla();
    },
    { passive: false },
  );
}

function korinish() {
  if (!el) return;
  el.hidden = !holat.ochiq || YASHIR.test(location.pathname);
}

/** Sozlamalar uchun: petni yoqish/o'chirish */
export function petOchiq(v) {
  if (v === undefined) return holat.ochiq;
  holat.ochiq = !!v;
  saqla();
  korinish();
}

export function petUrnat() {
  if (el || typeof window === 'undefined') return;
  try {
    holat = { ...holat, ...JSON.parse(localStorage.getItem(KALIT) || '{}') };
  } catch {}
  ichi = h('span.pet__ichi');
  el = h('div.pet', { 'aria-hidden': 'true' }, ichi);
  document.body.append(el);
  chiz(asosKay);
  joylash();
  boshqaruv();
  korinish();
  uygot();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) bekorchilik();
  addEventListener('resize', joylash);
  addEventListener('popstate', korinish);
  for (const t of ['pointerdown', 'keydown', 'scroll']) addEventListener(t, uygot, { passive: true });
  // SPA o'tishlari (pushState) — yengil tekshiruv
  let oxirgi = location.pathname;
  setInterval(() => {
    if (location.pathname !== oxirgi) {
      oxirgi = location.pathname;
      korinish();
    }
  }, 400);
}
