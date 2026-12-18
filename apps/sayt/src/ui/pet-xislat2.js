// 18.12 (Sultan, 16–28 kartalar — «Ha, hammasi birga», «18. Ikkalasi ham»): Doysechaning yangi xislatlari.
// 16 AI ustoz o'ylayotganda o'ylaydi · 17 yozganda birga «yozadi» · 18 kunlik testdan keyin kitob berish + coin bilan ovqat ·
// 19 o'z ismi · 20 uzoq bosish — aylana menyu · 21 savollar AI ustozga · 23 boshini silash · 24 5 bayram kiyimi ·
// 25 Profil «Doysecha bilan birga» · 26 Duelda ikki Doysecha · 27 sahifa sekin yuklansa yuguradi.
// 22 (tepadan osilish) pet.js joylash() ichida.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { bor } from '../core/router.js';
import { S, kirganmi } from '../core/sessiya.js';
import { maskot } from './maskot.js';
import { petGap, taymerBoshla, taymerBuz, taymerBormi, BOSQICH, bosqichOl, statQosh, ismli } from './pet-xislat.js';
export { petStat, petIsm, petIsmQoy } from './pet-xislat.js';

let P; // pet.js: { el, chiz, asos, sakra, salto, saqla, holat, joylash, kiyimOch }
const ol = (k, a = null) => {
  try {
    return localStorage.getItem(k) ?? a;
  } catch {
    return a;
  }
};
const yoz = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
const korinadi = () => !!P?.el() && !P.el().hidden;
const qaytar = (ms = 2400) => setTimeout(() => P.chiz(P.asos()), ms);
// Toshkent sanasi
export const bugun = () => new Date(Date.now() + (5 * 60 + new Date().getTimezoneOffset()) * 60e3).toISOString().slice(0, 10);

function birgaVaqt() {
  // pet ekranda va sahifa ochiq bo'lsa — «birga o'tgan vaqt» (har 5 daqiqada yoziladi: hisobga sinx kam bo'lsin)
  let daq = 0;
  setInterval(() => {
    if (!document.hidden && korinadi()) daq++;
    if (daq >= 5) (statQosh('daq', daq), (daq = 0));
  }, 60_000);
  addEventListener('pagehide', () => daq && (statQosh('daq', daq), (daq = 0)));
}

// ---------- 18a. Kitob berish (kunlik testdan keyin) ----------
let kitobEl = null;
function kitobTaklif() {
  if (!korinadi() || kitobEl || ol('dy_pet_kitob') === bugun()) return;
  const el = P.el();
  const r = el.getBoundingClientRect();
  kitobEl = h('button.pet-kitob', { type: 'button', 'aria-label': 'Kitobni Doysechaga berish' }, '📘');
  const x0 = Math.max(12, Math.min(innerWidth - 64, r.left - 70));
  const y0 = Math.max(70, r.top + 6);
  kitobEl.style.transform = `translate(${x0}px, ${y0}px)`;
  document.body.append(kitobEl);
  P.chiz('quvonch');
  petGap('Test tugadi! Menga kitob ber — o‘qib o‘saman 📘 (kitobni menga sur)', { ms: 5200, kay: 'quvonch' });
  let bosh = null;
  kitobEl.addEventListener('pointerdown', e => {
    kitobEl.setPointerCapture(e.pointerId);
    bosh = { x: e.clientX, y: e.clientY, x0, y0, sur: false };
    kitobEl.classList.add('pet-kitob--ushlandi');
  });
  kitobEl.addEventListener('pointermove', e => {
    if (!bosh) return;
    const dx = e.clientX - bosh.x;
    const dy = e.clientY - bosh.y;
    if (Math.hypot(dx, dy) > 6) bosh.sur = true;
    kitobEl.style.transform = `translate(${bosh.x0 + dx}px, ${bosh.y0 + dy}px) rotate(-8deg)`;
  });
  const qoy = e => {
    if (!bosh) return;
    const p = P.el().getBoundingClientRect();
    const tegdi = e.clientX > p.left - 20 && e.clientX < p.right + 20 && e.clientY > p.top - 20 && e.clientY < p.bottom + 20;
    const sur = bosh.sur;
    bosh = null;
    kitobEl.classList.remove('pet-kitob--ushlandi');
    if (tegdi || !sur) return kitobBer();
    kitobEl.style.transform = `translate(${x0}px, ${y0}px)`;
  };
  kitobEl.addEventListener('pointerup', qoy);
  kitobEl.addEventListener('pointercancel', qoy);
  // e'tibor berilmasa 40 s dan keyin yo'qoladi (ertaga yana)
  setTimeout(() => kitobEl?.isConnected && !kitobEl.matches('.pet-kitob--ushlandi') && (kitobEl.remove(), (kitobEl = null)), 40_000);
}
function kitobBer() {
  if (!kitobEl) return;
  kitobEl.remove();
  kitobEl = null;
  yoz('dy_pet_kitob', bugun());
  const oldin = bosqichOl();
  yoz('dy_pet_ob', String((Number(ol('dy_pet_ob', 0)) || 0) + 1));
  statQosh('kitob');
  const el = P.el();
  el.classList.add('pet--oqiyapti');
  const k = h('span.pet__kitob', '📖');
  el.append(k);
  P.chiz('oylayapti');
  petGap('Mmm... o‘qiyapman 📖', { ms: 2600, kay: 'oylayapti' });
  setTimeout(() => {
    k.remove();
    el.classList.remove('pet--oqiyapti');
    P.salto();
    P.chiz('quvonch');
    const b = bosqichOl();
    petGap(b > oldin ? `Rahmat! Men o‘sdim: ${b}-bosqich — ${BOSQICH[b - 1].nom} 🌱` : 'Rahmat! +50 o‘sish ochkosi 📚 Ertaga yana kitob ber', { ms: 4200, kay: 'quvonch' });
    qaytar(2600);
  }, 3200);
}

// ---------- 18b. Coin bilan ovqat ----------
const OVQAT = ['🍎', '🍪', '🍩', '🍌', '🥐'];
export async function ovqatBer() {
  if (!korinadi()) return;
  if (!kirganmi()) return petGap('Ovqat uchun avval kir 🔐', { tugma: { matn: 'Kirish', url: '/kirish' } });
  const r = await api('pet.ovqat', { stok: S.stok }).catch(() => ({}));
  if (!r.ok) {
    P.chiz(r.err === 'toq' ? 'kuladi' : 'uyaladi');
    petGap(r.err === 'toq' ? 'To‘qman! Bugun 3 marta yedim, ertaga 😋' : r.err === 'coin' ? 'Coin yetmaydi... Test ishlab coin topamizmi? 🪙' : 'Hozir ovqat yo‘q, keyinroq 🙈', { kay: 'uyaladi' });
    return qaytar(3000);
  }
  if (Number.isFinite(r.coins)) S.tanga = r.coins;
  statQosh('ovqat');
  const el = P.el();
  const o = h('span.pet__ovqat', OVQAT[Math.floor(Math.random() * OVQAT.length)]);
  el.append(o);
  P.chiz('kuladi');
  setTimeout(() => {
    o.remove();
    el.classList.remove('pet--yeydi');
    void el.offsetWidth;
    el.classList.add('pet--yeydi');
    navigator.vibrate?.([8, 40, 8, 40, 8]);
    petGap(`Yum-yum! Rahmat 😋${r.qoldi != null ? ` (bugun yana ${r.qoldi} marta)` : ''}`, { ms: 3400, kay: 'quvonch' });
    setTimeout(() => el.classList.remove('pet--yeydi'), 1300);
    qaytar(2600);
  }, 700);
}

// ---------- 16. AI ustoz o'ylayotganda ----------
function aiHodisa(e) {
  if (!korinadi()) return;
  const holat = e.detail?.holat;
  const el = P.el();
  if (holat === 'boshla') {
    el.classList.add('pet--oylaydi');
    P.chiz('oylayapti');
    return;
  }
  el.classList.remove('pet--oylaydi');
  if (holat === 'xato') return qaytar(0);
  P.sakra();
  P.chiz('quvonch');
  // boshqa sahifaga o'tib ketgan bo'lsa — javob tayyorligini aytadi
  if (!/^\/chat\/ai/.test(location.pathname)) petGap('AI ustoz javob berdi! 🤖', { ms: 5600, kay: 'quvonch', tugma: { matn: 'Ko‘rish', url: '/chat/ai' } });
  qaytar(1800);
}

// ---------- 17. Yozganda birga «yozadi» ----------
const YOZ = '.kz-yoz, .chat-kirit, .mur__kirit';
let yozT;
let yozMaqtov = 0;
function yozish(e) {
  const t = e.target;
  if (!t?.matches?.(YOZ) || !korinadi()) return;
  const el = P.el();
  if (!el.classList.contains('pet--yozadi')) {
    el.classList.add('pet--yozadi');
    P.chiz('oylayapti');
  }
  clearTimeout(yozT);
  yozT = setTimeout(() => {
    el.classList.remove('pet--yozadi');
    const uzun = (t.value || '').trim().length >= 120;
    if (uzun && Date.now() - yozMaqtov > 180_000) {
      yozMaqtov = Date.now();
      P.sakra();
      P.chiz('quvonch');
      petGap(t.matches('.kz-yoz') ? 'Zo‘r yozyapsan! IRAC ni unutma ✍️' : 'Zo‘r yozyapsan! ✍️', { kay: 'quvonch' });
      qaytar(2200);
    } else P.chiz(P.asos());
  }, 2200);
}

// ---------- 23. Boshini silash ----------
let silashOxir = 0;
/** pet.js chaqiradi: barmoq/sichqon pet ustida u yoq-bu yoqqa yurdi */
export function silash() {
  if (Date.now() - silashOxir < 2500 || !korinadi()) return;
  silashOxir = Date.now();
  statQosh('silash');
  const el = P.el();
  el.classList.remove('pet--qizil', 'pet--qora', 'pet--oq');
  el.dataset.rang = '';
  el.classList.add('pet--silandi');
  P.chiz('uyaladi');
  navigator.vibrate?.([6, 30, 6, 30, 6]);
  petGap(ismli('Mmm... 😌 yoqimli'), { ms: 2600, kay: 'uyaladi' });
  setTimeout(() => {
    el.classList.remove('pet--silandi');
    P.chiz(P.asos());
  }, 2400);
}
/** Harakat izidan silashni aniqlaydi: kamida 3 marta yo'nalish o'zgargan, umumiy siljish kichik */
export function silashmi(iz, o) {
  if (iz.length < 5) return false;
  const x = iz.map(p => p.x);
  let qayt = 0;
  let yon = 0;
  let yol = 0;
  for (let i = 1; i < x.length; i++) {
    const d = x[i] - x[i - 1];
    yol += Math.abs(d);
    if (Math.abs(d) < 2) continue;
    const s = Math.sign(d);
    if (yon && s !== yon) qayt++;
    yon = s;
  }
  return qayt >= 3 && yol > o * 0.9 && Math.abs(x.at(-1) - x[0]) < o * 0.5 && iz.at(-1).t - iz[0].t < 1600;
}

// ---------- 24. 5 bayram: kiyim + gap ----------
// Ramazon hayiti sanasi har yili o'zgaradi (taxminiy, O'zbekiston musulmonlari idorasi e'lon qiladi)
const HAYIT = { 2026: '03-20', 2027: '03-10', 2028: '02-27', 2029: '02-15', 2030: '02-05' };
export function bayramKun(sana = bugun()) {
  const [y, m, d] = sana.split('-');
  const md = m + '-' + d;
  if (md >= '12-25' || md <= '01-02') return { id: 'yangiyil', libos: 'qorbobo', gap: 'Yangi yil muborak! 🎄 Yangi yilda yangi bilim!' };
  if (md >= '03-20' && md <= '03-22') return { id: 'navroz', libos: 'gul', gap: 'Navro‘z muborak! 🌷 Bahor — yangi boshlanish' };
  const hy = HAYIT[y];
  if (hy) {
    const kun = (Date.parse(`${y}-${md}`) - Date.parse(`${y}-${hy}`)) / 864e5;
    if (kun >= 0 && kun <= 2) return { id: 'hayit', libos: 'doppi', gap: 'Ramazon hayiti muborak! 🌙 Duolaringiz ijobat bo‘lsin' };
  }
  if (md === '09-01') return { id: 'mustaqillik', libos: 'bayroq', gap: 'Mustaqillik kuni muborak! 🇺🇿' };
  if (md === '09-02') return { id: 'bilim', libos: 'shapka', gap: 'Bilimlar kuni muborak! 📚 Yangi o‘quv yili boshlandi' };
  return null;
}
function bayramSalom() {
  const b = bayramKun();
  if (!b || ol('dy_pet_bk') === bugun() || !korinadi()) return false;
  yoz('dy_pet_bk', bugun());
  P.salto();
  P.chiz('quvonch');
  petGap(b.gap, { ms: 4600, kay: 'quvonch' });
  qaytar(3000);
  return true;
}

// ---------- 20, 21. Uzoq bosish — aylana menyu ----------
export function menyuOch() {
  const el = P.el();
  if (!el) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const yop = () => {
    el.classList.remove('pet--menyu');
    oyna.classList.remove('pet-menyu--ochiq');
    setTimeout(() => oyna.remove(), 220);
  };
  const tanla = fn => () => (yop(), fn());
  const BAND = [
    { b: '📝', n: 'Kunlik test', f: () => bor('/sertifikat/kunlik') },
    { b: '🤖', n: 'AI ustoz', f: () => bor('/chat/ai') },
    { b: '⏱', n: taymerBormi() ? 'To‘xtat' : 'Taymer', f: () => (taymerBormi() ? taymerBuz() : taymerBoshla()) },
    { b: '👕', n: 'Kiyimlar', f: () => P.kiyimOch() },
    { b: '🍎', n: 'Ovqat · 5', f: ovqatBer },
    { b: '🙈', n: 'Yashirish', f: yashir },
  ];
  // pet chetda bo'lsa aylana ekran ichiga siljiydi
  const R = 92;
  const mx = Math.min(Math.max(cx, R + 34), innerWidth - R - 34);
  const my = Math.min(Math.max(cy, R + 40), innerHeight - R - 40);
  const oyna = h(
    'div.pet-menyu',
    { onclick: e => e.target === oyna && yop() },
    ...BAND.map((x, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / BAND.length;
      return h('button.pet-menyu__b', { type: 'button', style: { left: mx + R * Math.cos(a) + 'px', top: my + R * Math.sin(a) + 'px', '--i': i }, onclick: tanla(x.f) }, h('span.pet-menyu__ikon', x.b), h('span.pet-menyu__nom', x.n));
    }),
  );
  document.body.append(oyna);
  el.classList.add('pet--menyu'); // pet menyu ustida aniq ko'rinib turadi
  P.chiz('quvonch');
  requestAnimationFrame(() => oyna.classList.add('pet-menyu--ochiq'));
}
function yashir() {
  const ho = P.holat();
  ho.uyda = false; // 18.12: uychadan chiqib chetga yashirinadi
  ho.yashirin = true;
  ho.tomon = ho.x + ho.o / 2 < innerWidth / 2 ? 'chap' : 'ong';
  P.joylash();
  P.saqla();
  P.chiz(P.asos());
}

// ---------- 27. Sahifa sekin yuklansa — Doysecha yuguradi ----------
let yugurEl = null;
function sekin(e) {
  if (e.detail) {
    if (yugurEl || P?.holat().ochiq === false) return;
    yugurEl = h('div.pet-yugur', { 'aria-hidden': 'true' }, h('div.pet-yugur__m', maskot({ kay: 'quvonch', o: 56, sodda: true, bosqich: kirganmi() ? bosqichOl() : 1 })), h('span.pet-yugur__iz'));
    document.body.append(yugurEl);
    requestAnimationFrame(() => yugurEl?.classList.add('pet-yugur--bor'));
  } else if (yugurEl) {
    const y = yugurEl;
    yugurEl = null;
    y.classList.remove('pet-yugur--bor');
    setTimeout(() => y.remove(), 300);
  }
}

// ---------- 26. Duel: ikki Doysecha yuzma-yuz ----------
/** pages/duel.js: bitta tugun (tablo qayta chizilsa ham animatsiya uzilmaydi) */
export function duelJuft() {
  const b = kirganmi() ? bosqichOl() : 1;
  const men = h('div.duel-pet__m');
  const raqib = h('div.duel-pet__m.duel-pet__m--raqib');
  const ch = (q, kay) => q.replaceChildren(maskot({ kay, o: 64, sodda: true, bosqich: q === men ? b : 1, libos: q === men ? P?.holat().libos : null }));
  ch(men, 'salom');
  ch(raqib, 'salom');
  const anim = (q, c, kay, ms = 1300) => {
    clearTimeout(q._t);
    q.classList.remove('duel-pet--sakra', 'duel-pet--xafa', 'duel-pet--raqs');
    void q.offsetWidth;
    q.classList.add(c);
    ch(q, kay);
    if (ms) q._t = setTimeout(() => (q.classList.remove(c), ch(q, 'salom')), ms);
  };
  const el = h('div.duel-pet', { 'aria-hidden': 'true' }, men, raqib);
  return {
    el,
    /** o'z javobi: to'g'ri — siznikilar sakraydi, raqibniki xafa */
    javob(togri) {
      if (togri) (anim(men, 'duel-pet--sakra', 'quvonch'), anim(raqib, 'duel-pet--xafa', 'xafa'));
      else (anim(men, 'duel-pet--xafa', 'xafa'), anim(raqib, 'duel-pet--sakra', 'kuladi'));
    },
    /** raqib to'g'ri topdi */
    raqib() {
      anim(raqib, 'duel-pet--sakra', 'quvonch');
    },
    /** yakun: 'men' | 'raqib' | null (durang) */
    yakun(kim) {
      if (kim === 'men') (anim(men, 'duel-pet--raqs', 'quvonch', 0), anim(raqib, 'duel-pet--xafa', 'xafa', 0));
      else if (kim === 'raqib') (anim(raqib, 'duel-pet--raqs', 'quvonch', 0), anim(men, 'duel-pet--xafa', 'xafa', 0));
      else (anim(men, 'duel-pet--sakra', 'kuladi', 0), anim(raqib, 'duel-pet--sakra', 'kuladi', 0));
    },
  };
}

/** pet.js petUrnat() oxirida (xislatUla dan keyin) chaqiradi */
export function xislat2Ula(kontekst) {
  P = kontekst;
  addEventListener('dy:ai', aiHodisa);
  document.addEventListener('input', yozish, true);
  addEventListener('dy:sekin', sekin);
  let kunlik = false;
  addEventListener('dy:natija', () => (kunlik = /\/kunlik/.test(location.pathname)));
  // natija ekranidan chiqib, pet qayta ko'ringach — kitob taklifi
  let oldin = true;
  setInterval(() => {
    const kor = korinadi();
    if (kor && !oldin && kunlik) {
      kunlik = false;
      setTimeout(kitobTaklif, 4800); // avval natijaga munosabat (pet-xislat), keyin kitob
    }
    oldin = kor;
  }, 700);
  birgaVaqt();
  setTimeout(bayramSalom, 9_000); // tanishtiruv/«Sog'indim» dan keyin
}
