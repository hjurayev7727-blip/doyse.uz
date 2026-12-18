// 17.12 (Sultan): Doysecha — ekranda yashaydigan pet (Kimi uslubida). Bosilsa eziladi va prujinadek qaytadi;
// 17.12 21:49 (Sultan): ko'p tegilsa gapiradi, qizaradi → jahli chiqib qorayadi (shishadi) → qo'rqib oqaradi (kichrayadi).
// Surib ko'chiriladi, ikki barmoq (yoki g'ildirak / ikki marta bosish) bilan kattalashadi-kichiklashadi,
// chetga surilsa yarmi yashirinib mo'ralaydi. Joyi va o'lchami localStorage'da saqlanadi.
// Boshqa sahifalar kayfiyat beradi: petKayfiyat('quvonch' | 'xafa' | 'oylayapti' | 'uyqu' | 'salom', ms)
import { h } from '../core/dom.js';
import { gapirt, maskot } from './maskot.js';
import { S, kirganmi } from '../core/sessiya.js';
import { petOvoz } from './pet-ovoz.js';
import { bor as bor0 } from '../core/router.js';
import { bosqichOl, xislatUla, xislatGaplar, petGap, sayr, taymerBoshla, taymerBuz, taymerBormi, tugilganBugunmi, ismli, petIsm } from './pet-xislat.js';
import { xislat2Ula, menyuOch, silash, silashmi, bayramKun, bugun } from './pet-xislat2.js';

const KALIT = 'dy_pet';
const MIN = 56;
const MAX = 180;
const UYQU_MS = 45_000;
// 18.12 (Sultan): qimirlatilmasa uychasida turadi — pastki tab markazidagi uycha (ui/uycha.js). Uyda kichik o'lchamda.
const UY_O = 32;
const UYGA_MS = 45_000;
// to'liq ekranli joylar (doska, jonli o'yin, test ishlash) — pet xalaqit bermasin
const YASHIR = /^\/(doska|jonli|efir|studiya\/dars\/[a-z0-9]+\/efir|kod\/|oyin\/|sertifikat\/oyin|kitob\/|maxfiylik|shartlar|tariflar)/; // 18.12: Tariflarda toj kiygan maskot heroda turadi — ikkinchi pet chiqmaydi

let el;
let ichi;
let holat = { x: null, y: null, o: 56, yashirin: false, ochiq: true, libos: null, sotib: [], uyda: true };
let asosKay = 'salom';
let vaqtliT;
let uyquT;
let harakatT;
let uygaT;
let chizilganO = 0;

/** Uycha ekranda ko'rinib turgan bo'lsa — uning o'lchamlari (telefon, tablar ko'rinadigan sahifa) */
// 18.12 (Sultan): kompyuterda ham uycha bor — chap menyu pastida (.panel__uy). Qaysi biri ko'rinsa, o'sha.
const UY_JOY = '.tablar .tab--markaz .uy, .panel .panel__uy .uy';
function uyEl() {
  for (const u of document.querySelectorAll(UY_JOY)) {
    const r = u.getBoundingClientRect();
    if (r.width && r.bottom > 0 && getComputedStyle(u.closest('.tablar, .panel')).display !== 'none') return u;
  }
  return null;
}
function uyRect() {
  return uyEl()?.getBoundingClientRect() || null;
}
const uydami = () => !!(holat.uyda && uyRect());
const olch = () => (uydami() ? UY_O : holat.o);
const hozirKay = () => (el?.dataset.uxlaydi ? 'uyqu' : asosKay);

const saqla = () => {
  try {
    localStorage.setItem(KALIT, JSON.stringify(holat));
  } catch {}
};
const chegara = (v, a, b) => Math.min(Math.max(v, a), b);

function chiz(kay) {
  // 17.12 (Sultan karta 1, 14): o'sish bosqichi bezagi; tug'ilgan kunda kiyim tanlanmagan bo'lsa — bayram qalpog'i
  // 18.12 (karta 24): 5 bayramda o'z kiyimi — foydalanuvchi o'sha kuni o'zi kiyim almashtirmagan bo'lsa
  const bk = bayramKun();
  const libos = bk && holat.libosKun !== bugun() ? bk.libos : holat.libos || (tugilganBugunmi() ? 'bayram' : null);
  chizilganO = olch();
  document.documentElement.classList.toggle('pet-uxlaydi', kay === 'uyqu');
  ichi.replaceChildren(maskot({ kay, libos, o: chizilganO, gapir: false, cls: 'pet__maskot', sodda: true, bosqich: kirganmi() ? bosqichOl() : 1 }));
}

const TOSIQ = '.chat-qalam';

function joylash() {
  if (chizilganO !== olch()) chiz(hozirKay());
  const uy = holat.uyda && uyRect();
  document.documentElement.classList.toggle('pet-uyda', !!uy && !el.hidden);
  el.classList.toggle('pet--uyda', !!uy);
  if (holat.uyda) {
    // uyda: eshik oldida turadi; uycha ko'rinmasa (kompyuter, ichki sahifa) — pastki o'ng burchakda
    const o = uy ? UY_O : holat.o;
    const kH = Math.round((o * 210) / 220);
    const x = uy ? uy.left + uy.width / 2 - o / 2 : innerWidth - o - 12;
    const y = uy ? uy.bottom - kH - 1 : innerHeight - kH - (innerWidth <= 1023 ? 100 : 24);
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.classList.remove('pet--yashirin', 'pet--osilgan');
    el.dataset.tomon = '';
    el.classList.toggle('pet--chap', false);
    return;
  }
  const o = holat.o;
  const kH = Math.round((o * 210) / 220);
  const pastBosh = innerWidth <= 1023 ? 100 : 24; // telefonda pastki tab panel ustida
  if (holat.x == null) {
    holat.x = innerWidth - o - 12;
    holat.y = innerHeight - kH - pastBosh;
  }
  // 17.12 (Sultan): yashirin faqat foydalanuvchi o'zi chetga surganda — 4 tomonning istalganiga yopishadi, o'zicha yo'qolmaydi
  const chap = holat.x + o / 2 < innerWidth / 2;
  const tomon = holat.yashirin ? holat.tomon || (chap ? 'chap' : 'ong') : null;
  let x = tomon === 'chap' ? -o * 0.55 : tomon === 'ong' ? innerWidth - o * 0.45 : chegara(holat.x, 4, innerWidth - o - 4);
  // 18.12 (karta 22): tepaga surilsa — sarlavha chizig'idan osilib, tebranib turadi (Shimeji kabi)
  let y = tomon === 'tepa' ? (innerWidth <= 1023 ? 54 : 64) : tomon === 'past' ? innerHeight - kH * 0.5 : chegara(holat.y, 60, innerHeight - kH - 8);
  if (!tomon || tomon === 'chap' || tomon === 'ong') holat.y = chegara(holat.y, 60, innerHeight - kH - 8);
  if (tomon === 'chap' || tomon === 'ong') y = holat.y;
  // 17.12: suzuvchi tugmalarni (chat qalami va h.k.) yopmaydi — ustiga ko'tariladi (saqlanmaydi)
  if (!holat.yashirin) for (const t of document.querySelectorAll(TOSIQ)) {
    const r = t.getBoundingClientRect();
    if (r.width && x < r.right && x + o > r.left && y < r.bottom && y + kH > r.top) y = Math.max(60, r.top - kH - 6);
  }
  el.style.transform = `translate(${x}px, ${y}px)`;
  el.classList.toggle('pet--yashirin', !!tomon && tomon !== 'tepa');
  el.classList.toggle('pet--osilgan', tomon === 'tepa');
  el.dataset.tomon = tomon || '';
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

function salto() {
  el.classList.remove('pet--salto');
  void el.offsetWidth;
  el.classList.add('pet--salto');
  navigator.vibrate?.([15, 30, 15]);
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

// 18.12 (Sultan): «qimirlatmagan paytim uyda tursin» — 45 s tegilmasa sakrab uychasiga qaytadi
function uygaTaymer() {
  clearTimeout(uygaT);
  if (holat.uyda) return;
  uygaT = setTimeout(uygaQayt, UYGA_MS);
}
function uygaQayt() {
  if (!el || holat.uyda) return;
  const band = el.hidden || document.hidden || !uyRect() || el.matches('.pet--suril, .pet--uchmoqda, .pet--menyu, .pet--ushlandi') || taymerBormi?.();
  if (band) return void (uygaT = setTimeout(uygaQayt, 5000));
  otishToxtat();
  tur();
  holat.uyda = true;
  holat.yashirin = false;
  holat.tomon = null;
  el.classList.add('pet--uyga');
  joylash();
  saqla();
  setTimeout(() => el?.classList.remove('pet--uyga'), 900);
}
/** uyda turganda yangi tab tanlansa — o'sha tomonga qaraydi */
function uydaQara() {
  if (!uydami()) return;
  const f = document.querySelector('.tablar .tab.faol:not(.tab--markaz)');
  const m = el.querySelector('.maskot');
  const u = uyRect();
  if (!f || !m || !u) return;
  const fr = f.getBoundingClientRect();
  const d = Math.sign(fr.left + fr.width / 2 - (u.left + u.width / 2));
  m.style.setProperty('--kx', d * 3 + 'px');
  setTimeout(() => m.style.removeProperty('--kx'), 2500);
}

// bekorchilikda o'zicha kichik harakatlar: atrofga qarash, sakrash, qo'l silkitish
function bekorchilik() {
  clearTimeout(harakatT);
  harakatT = setTimeout(
    () => {
      if (el && !el.dataset.uxlaydi && !document.hidden && !sayr()) {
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

// 17.12 (Sultan karta): pet kartalar ustiga o'tiradi; sahifa aylantirilsa karta bilan birga yuradi
const OTIR = '.karta, .ut-asosiy, .st-hero, .sert-yol, .ut-yol__k, .ut-mehmon';
let otirgan = null; // { k: element, dx }
let otirR = 0;
function kartaTop(px, pastY, oldingiPastY) {
  // pet pastki chizig'i karta tepasidan o'tgan/yaqin bo'lsa — o'sha karta
  const o = holat.o;
  const markaz = px + o / 2;
  for (const k of document.querySelectorAll(OTIR)) {
    if (el.contains(k)) continue;
    const r = k.getBoundingClientRect();
    if (r.width < 120 || r.top < 70 || r.top > innerHeight - 110) continue;
    if (markaz < r.left + 14 || markaz > r.right - 14) continue;
    const otdi = oldingiPastY != null ? oldingiPastY <= r.top + 4 && pastY >= r.top : Math.abs(pastY - r.top) < 46;
    if (otdi) return k;
  }
  return null;
}
function otir(k) {
  const r = k.getBoundingClientRect();
  otirgan = { k, dx: holat.x - r.left };
  el.classList.add('pet--otirgan');
  const kuzatish = () => {
    if (!otirgan) return;
    const r2 = otirgan.k.getBoundingClientRect();
    const kH = Math.round((holat.o * 210) / 220);
    if (!otirgan.k.isConnected || r2.bottom < 60 || r2.top > innerHeight - 40) {
      tur(); // karta ko'rinmay qoldi — pet o'z joyiga qaytadi
      holat.x = null;
      joylash();
      return;
    }
    holat.x = r2.left + otirgan.dx;
    holat.y = r2.top - kH * 0.9;
    el.style.transform = `translate(${holat.x}px, ${holat.y}px)`;
    otirR = requestAnimationFrame(kuzatish);
  };
  cancelAnimationFrame(otirR);
  otirR = requestAnimationFrame(kuzatish);
}
function tur() {
  otirgan = null;
  cancelAnimationFrame(otirR);
  el.classList.remove('pet--otirgan');
}

// 17.12 (Sultan «vau»): otish fizikasi — chetga urilib qaytadi, jele kabi siqiladi
let otishR = 0;
function otishToxtat() {
  cancelAnimationFrame(otishR);
  otishR = 0;
}
function jele(yon) {
  el.classList.remove('pet--jele-x', 'pet--jele-y');
  void el.offsetWidth;
  el.classList.add(yon === 'x' ? 'pet--jele-x' : 'pet--jele-y');
  navigator.vibrate?.(10);
}
// 17.12 (Sultan karta 1): qiyshaysa — prujinadek tebranib tik holatga qaytadi
function prujina() {
  el.classList.remove('pet--prujina');
  void el.offsetWidth;
  el.classList.add('pet--prujina');
}
// 17.12 (Sultan karta 2): chetga yopishganda suyuqdek cho'zilib, keyin joyiga tushadi
function oqim() {
  el.classList.remove('pet--oqim');
  void el.offsetWidth;
  el.classList.add('pet--oqim');
  navigator.vibrate?.(8);
}
function otish(vx, vy) {
  otishToxtat();
  const o = holat.o;
  const kH = Math.round((o * 210) / 220);
  const pastBosh = innerWidth <= 1023 ? 100 : 24;
  let x = holat.x;
  let y = holat.y;
  let oldin = performance.now();
  el.classList.add('pet--suril', 'pet--uchmoqda');
  const qadam = t => {
    const dt = Math.min(32, t - oldin);
    oldin = t;
    vy += 0.0018 * dt; // yengil tortishish
    const oldingiPast = y + kH;
    x += vx * dt;
    y += vy * dt;
    if (vy > 0) {
      const k = kartaTop(x, y + kH, oldingiPast);
      if (k) {
        holat.x = x;
        el.classList.remove('pet--suril', 'pet--uchmoqda');
        jele('y');
        otir(k);
        otishR = 0;
        return;
      }
    }
    const [x0, x1, y0, y1] = [4, innerWidth - o - 4, 60, innerHeight - kH - pastBosh];
    if (x < x0 || x > x1) {
      x = x < x0 ? x0 : x1;
      vx = -vx * 0.62;
      jele('x');
    }
    if (y < y0 || y > y1) {
      const pastga = y > y1;
      y = pastga ? y1 : y0;
      vy = -vy * 0.55;
      if (Math.abs(vy) > 0.12) jele('y');
      if (pastga) vx *= 0.9;
    }
    vx *= 0.995;
    holat.x = x;
    holat.y = y;
    el.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-25, Math.min(25, vx * 14))}deg)`;
    const tinch = Math.abs(vx) < 0.03 && Math.abs(vy) < 0.12 && y >= y1 - 1;
    if (tinch) {
      el.classList.remove('pet--suril', 'pet--uchmoqda');
      joylash();
      prujina();
      saqla();
      otishR = 0;
      return;
    }
    otishR = requestAnimationFrame(qadam);
  };
  otishR = requestAnimationFrame(qadam);
}

// 17.12 (Sultan karta «ikkalasi»): kiyimlar — seriya bilan ochiladi yoki coin bilan olinadi. Uzoq bosilsa javon ochiladi.
let bosibT;
export const KIYIMLAR = [
  { id: 'shapka', nom: 'Bitiruv shapkasi', seriya: 3 },
  { id: 'lupa', nom: 'Tergovchi lupasi', seriya: 7 },
  { id: 'sudya', nom: 'Sudya qalpog‘i', seriya: 14 },
  { id: 'toj', nom: 'Oltin toj', seriya: 30 },
  { id: 'tayoq', nom: 'Sehrli tayoqcha', coin: 60 },
  { id: 'qorbobo', nom: 'Qorbobo qalpog‘i', coin: 30 },
];
// 17.12 (Sultan karta 12): Do'konda coin bilan olingan «Doysecha» kiyimlari (dk_*) ham javonda
const DOKON = { dk_kozoynak: 'Ko‘zoynak', dk_bolga: 'Sudya bolg‘achasi', dk_mantiya: 'Sudya mantiyasi', dk_toj: 'Doysecha toji', dk_shapka: 'Qorbobo shapkasi', dk_babochka: 'Babochka', dk_gul: 'Bahor guli', dk_sharf: 'Qishki sharf', dk_kepka: 'Talaba kepkasi', dk_naushnik: 'Quloqchin', dk_portfel: 'Advokat portfeli', dk_detektiv: 'Detektiv shlyapasi', dk_tarozi: 'Adolat tarozisi' };
const dokonKiyim = () => Object.entries(DOKON).map(([id, nom]) => ({ id, nom, dokon: true }));
const ochiqmi = k => (k.dokon ? (S.uy?.own || []).includes(k.id) : k.seriya ? (S.seriya || 0) >= k.seriya : holat.sotib.includes(k.id));
/** Do'konda «Taqish» bosilganda pet ham o'sha kiyimni kiyadi */
export function petLibos(id) {
  holat.libos = id || null;
  holat.libosKun = bugun();
  saqla();
  if (el) chiz(asosKay);
}
function kiyimOch() {
  const yop = () => {
    oyna.classList.remove('pet-javon--ochiq');
    setTimeout(() => oyna.remove(), 250);
  };
  const kiy = id => {
    holat.libos = holat.libos === id ? null : id;
    holat.libosKun = bugun();
    saqla();
    chiz(asosKay);
    sakra();
    chizRoyxat();
  };
  const royxat = h('div.pet-javon__ruyxat');
  const chizRoyxat = () =>
    royxat.replaceChildren(
      ...[...KIYIMLAR.filter(k => !k.coin), ...dokonKiyim()].sort((a, b) => ochiqmi(b) - ochiqmi(a)).map(k => {
        const bor = ochiqmi(k);
        return h(
          'button.pet-javon__k',
          { type: 'button', class: (bor ? '' : 'pet-javon__k--yopiq') + (holat.libos === k.id ? ' pet-javon__k--kiygan' : ''), onclick: () => (bor ? kiy(k.id) : k.dokon ? (yop(), bor0('/coin/shop')) : null), disabled: bor || k.dokon ? null : true },
          maskot({ kay: 'salom', libos: k.id, o: 64 }),
          h('strong', k.nom),
          h('small', bor ? (holat.libos === k.id ? 'Kiyilgan ✓' : 'Kiyish') : k.seriya ? `🔒 ${k.seriya} kunlik seriya` : '🔒 Do‘konda'),
        );
      }),
    );
  chizRoyxat();
  const oyna = h(
    'div.pet-javon',
    { onclick: e => e.target === oyna && yop() },
    h(
      'div.pet-javon__ichi',
      h('div.pet-javon__bosh', h('h3', petIsm()), h('button.pet-javon__yop', { type: 'button', onclick: yop, 'aria-label': 'Yopish' }, '✕')),
      // 17.12 (Sultan karta 9): 25 daqiqalik diqqat taymeri
      h(
        'button.pet-javon__taymer',
        { type: 'button', onclick: () => (yop(), taymerBormi() ? taymerBuz() : taymerBoshla()) },
        h('span', '⏱'),
        h('span', h('strong', taymerBormi() ? 'Taymerni to‘xtatish' : '25 daqiqa diqqat'), h('small', taymerBormi() ? 'Coin berilmaydi' : 'Ilovadan chiqmasang — coin')),
      ),
      h('h4.pet-javon__sar', 'Kiyimlar'),
      h('p.kichik', 'Seriya bilan ochiladi yoki Do‘konda coin bilan olinadi. Seriya: ' + (S.seriya || 0) + ' kun'),
      royxat,
    ),
  );
  document.body.append(oyna);
  requestAnimationFrame(() => oyna.classList.add('pet-javon--ochiq'));
}


// 17.12 21:49 (Sultan): «bossa ezilsin, joyiga qaytsin, ko'p tegsa gapirsin, qizarsin, oqarsin, qoraysin, zoom in / zoom out»
// 17.12 22:03 (Sultan): «robotdek qotib turmasin — jahli chiqsin, xursand bo'lsin, uyalsin, kulsin», ovoz bilan.
// Har teginish — ezilib qaytadi va TASODIFIY reaksiya (oz tegilsa: xursand / kuladi / gapiradi; ko'proq: uyaladi / kuladi;
// juda ko'p: jahli chiqadi va shishadi; undan ham ko'p: qo'rqib oqaradi va kichrayadi). Tinch qo'yilsa yarashadi.
const GAP = {
  xursand: ['Yay! 🥳', 'Sen bilan o‘qish zo‘r! ✨', 'Kayfiyatim a‘lo! 😄', 'Oho, salom! 👋'],
  kuladi: ['Ha-ha-ha! 😂', 'Qitiq bo‘ldi! 🤣', 'Hi-hi-hi, yana!', 'Kulgidan o‘laman 😆'],
  qizil: ['Uyalib ketdim-ku 🙈', 'Voy, sekinroq... ☺️', 'Hammaning oldida-ya 😳', 'Hihi, uyaltirma'],
  qora: ['Bo‘ldi-da! 😤', 'Men tugma emasman!', 'Hozir arazlayman 😠', 'Jahlim chiqyapti-ya!'],
  oq: ['Boshim aylandi... 😵', 'Tinch qo‘y, iltimos 🥺', 'Qo‘rqib ketdim...', 'Yordam beringlar! 😱'],
  yarash: ['Mayli, kechirdim 😊', 'Endi do‘stmiz 🤝', 'Xo‘p, tinchlandim'],
};
// reaksiya: maskot kayfiyati, rang holati (pet--qizil/qora/oq), animatsiya klassi, ovoz ohangi
const REAKSIYA = {
  xursand: { kay: 'quvonch', rang: '', anim: 'pet--sakra', ovoz: 'quvonch' },
  kuladi: { kay: 'kuladi', rang: '', anim: 'pet--kul', ovoz: 'kuladi' },
  uyaladi: { kay: 'uyaladi', rang: 'qizil', anim: '', ovoz: 'uyaladi', gap: 'qizil' },
  jahl: { kay: 'xafa', rang: 'qora', anim: '', ovoz: 'xafa', gap: 'qora' },
  qorqdi: { kay: 'qorqdi', rang: 'oq', anim: '', ovoz: 'qorqdi', gap: 'oq' },
};
const tasodif = a => a[Math.floor(Math.random() * a.length)];
// og'irlikli tasodif: [['kuladi', 3], ['xursand', 2]]
const tanla = v => {
  let r = Math.random() * v.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of v) if ((r -= w) < 0) return k;
  return v[0][0];
};
let tegSon = 0;
let tegT;
let sovuqT;
let oxirgiGap = '';
let oxirgiR = '';

function aqlliGap() {
  const ism = (S.ism || '').trim().split(/\s+/)[0];
  const soat = new Date().getHours();
  const y = location.pathname;
  const g = [];
  if (soat < 5) g.push('Hali uxlamadingmi? 🌙', 'Tun yarmi... bitta test va uyquga 😴');
  else if (soat < 11) g.push(`Xayrli tong${ism ? ', ' + ism : ''}! ☀️`, 'Ertalabki 10 ta savol — miyaga choy ☕');
  else if (soat >= 22) g.push('Kech bo‘ldi, oxirgi test va uyquga 😴');
  else g.push(`Salom${ism ? ', ' + ism : ''}! Men Doysecha 👋`);
  if (S.seriya > 1) g.push(`${S.seriya} kunlik seriya! Uzma 🔥`);
  else g.push('Bugun seriyani boshlaymizmi? 🔥');
  if (/^\/sertifikat/.test(y)) g.push('Kunlik test: 10 savol, 10 daqiqa ⏱', 'Imtihonga tayyorlanyapmiz 💪');
  else if (/^\/fanlar/.test(y)) g.push('Bitta mavzuni tanla — birga o‘qiymiz 📚');
  else if (/^\/oyinlar/.test(y)) g.push('O‘ynab o‘rganamiz! Sud zali menga yoqadi ⚖️', 'Duelga chiqamizmi? ⚔️');
  else if (/^\/studiya/.test(y)) g.push('Yangi dars yaratamizmi? ✨');
  else if (/^\/chat/.test(y)) g.push('Savoling bo‘lsa, AI ustozdan so‘ra 🤖');
  else if (/^\/kabinet/.test(y)) g.push('Natijalaring zo‘r ketyapti 📈');
  else if (/^\/coin|hamyon/.test(y)) g.push('Coinlarni tejab ishlat 💰');
  else g.push('Huquqni o‘ynab o‘rganamiz! ⚖️', 'Bilim — eng zo‘r himoya 🛡️');
  const tanlov = g.filter(x => x !== oxirgiGap);
  oxirgiGap = tasodif(tanlov.length ? tanlov : g);
  return oxirgiGap;
}

function gapir(matn, ms) {
  const m = el.querySelector('.maskot');
  if (m) gapirt(m, ismli(matn), ms);
}

function rangQoy(r) {
  el.classList.remove('pet--qizil', 'pet--qora', 'pet--oq');
  if (r) el.classList.add('pet--' + r);
  el.dataset.rang = r || '';
}

function reaksiyaTanla() {
  if (tegSon >= 9) return 'qorqdi';
  if (tegSon >= 6) return tanla([['jahl', 8], ['uyaladi', 1]]);
  if (tegSon >= 3) return tanla([['uyaladi', 4], ['kuladi', 3], ['xursand', 1], ['jahl', 1]]);
  if (tegSon === 2) return tanla([['gap', 5], ['kuladi', 2], ['xursand', 1]]);
  return tanla([['xursand', 3], ['kuladi', 3], ['gap', 2]]);
}

function tegish() {
  clearTimeout(tegT);
  clearTimeout(sovuqT);
  tegSon++;
  tegT = setTimeout(() => (tegSon = 0), 1800);
  el.classList.remove('pet--ezil', 'pet--sakra', 'pet--kul');
  void el.offsetWidth;
  el.classList.add('pet--ezil');
  navigator.vibrate?.(tegSon >= 6 ? [10, 20, 10] : 12);
  const nom = reaksiyaTanla();
  const yangi = nom !== oxirgiR;
  oxirgiR = nom;
  const xg = nom === 'gap' && Math.random() < 0.55 ? xislatGaplar() : [];
  if (xg.length) {
    // 17.12 (Sultan karta 3, 4, 14): xatolar, imtihon kunlari, tug'ilgan kun — gaplar orasida
    rangQoy('');
    const [m, o] = xg[Math.floor(Math.random() * xg.length)];
    chiz(o.kay || 'salom');
    petGap(m, o);
  } else if (nom === 'gap') {
    rangQoy('');
    chiz('salom');
    const g = aqlliGap();
    gapir(g, 3200);
    petOvoz(g, 'salom');
  } else {
    const r = REAKSIYA[nom];
    rangQoy(r.rang);
    chiz(r.kay);
    if (r.anim) setTimeout(() => el?.classList.add(r.anim), 120);
    // bir xil reaksiya takrorlansa har safar emas, ba'zida gapiradi (jim ham qoladi — jonliroq)
    if (yangi || Math.random() < 0.45) {
      const g = tasodif(GAP[r.gap || nom]);
      gapir(g);
      petOvoz(g, r.ovoz);
    }
  }
  // tinch qo'yilsa: 4 s dan keyin asliga qaytadi (jahli chiqqan / qo'rqqan bo'lsa yarashadi)
  sovuqT = setTimeout(() => {
    const edi = el.dataset.rang;
    rangQoy('');
    el.classList.remove('pet--kul');
    oxirgiR = '';
    chiz(el.dataset.uxlaydi ? 'uyqu' : asosKay);
    if (edi === 'qora' || edi === 'oq') {
      const g = tasodif(GAP.yarash);
      gapir(g);
      petOvoz(g, 'quvonch');
    }
  }, 4000);
}

function boshqaruv() {
  const nuqta = new Map();
  let bosh = null; // {x, y, hx, hy, o, d, vaqt, surildi}
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId);
    nuqta.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = el.getBoundingClientRect();
    const [a, b] = [...nuqta.values()];
    otishToxtat();
    tur();
    bosh = { x: e.clientX, y: e.clientY, hx: r.left, hy: r.top, o: holat.o, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, vaqt: Date.now(), surildi: false, iz: [] };
    el.classList.add('pet--ushlandi');
    uygot();
    clearTimeout(bosibT);
    bosibT = setTimeout(() => {
      if (bosh && !bosh.surildi && nuqta.size === 1) {
        bosh = null;
        nuqta.clear();
        el.classList.remove('pet--ushlandi');
        navigator.vibrate?.(20);
        menyuOch(); // 18.12 (karta 20): 5+ tugmali aylana menyu
      }
    }, 550);
  });
  el.addEventListener('pointermove', e => {
    if (!bosh || !nuqta.has(e.pointerId)) return;
    nuqta.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [a, b] = [...nuqta.values()];
    if (b && holat.uyda) return; // uyda — kattalashtirilmaydi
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
    // 18.12 (karta 23): barmoq u yoq-bu yoqqa yursa — bu silash, surish emas: pet joyiga qaytadi
    (bosh.sil ||= []).push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (!holat.uyda && silashmi(bosh.sil, holat.o) && Math.abs(dy) < holat.o * 0.6) {
      holat.x = bosh.hx;
      holat.y = bosh.hy;
      el.classList.remove('pet--suril', 'pet--ushlandi');
      joylash();
      bosh = null;
      nuqta.clear();
      clearTimeout(bosibT);
      silash();
      return;
    }
    if (!bosh.surildi && Math.hypot(dx, dy) < 6) return;
    clearTimeout(bosibT);
    if (holat.uyda) {
      // uychadan surib olib chiqildi — odatiy o'lchamga qaytadi, barmoq ostida markazlashadi
      holat.uyda = false;
      el.classList.remove('pet--uyda');
      chiz(hozirKay());
      const kH = Math.round((holat.o * 210) / 220);
      bosh.hx = bosh.x - holat.o / 2;
      bosh.hy = bosh.y - kH * 0.6;
    }
    bosh.surildi = true;
    holat.yashirin = false;
    holat.x = bosh.hx + dx;
    holat.y = bosh.hy + dy;
    bosh.ry = holat.y; // chegaralanmagan joy: tepa/past chetga yopishish uchun
    bosh.iz.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (bosh.iz.length > 6) bosh.iz.shift();
    el.classList.add('pet--suril');
    joylash();
  });
  const qoy = e => {
    clearTimeout(bosibT);
    nuqta.delete(e.pointerId);
    if (!bosh || nuqta.size) return;
    el.classList.remove('pet--ushlandi', 'pet--suril');
    uygaTaymer();
    if (!bosh.surildi && uydami()) {
      // 18.12 (Sultan): uychani bosish = Studio, ichida Doysecha tursa ham (Studio'ga kirish o'zgarmagan)
      bosh = null;
      uyEl()?.closest('a')?.click();
      return;
    }
    const iz = bosh.iz;
    // to'xtab qo'yib yuborilsa — otilmaydi (17.12: o'zicha uchib ketmasin)
    const v = iz.length > 2 && performance.now() - iz.at(-1).t < 90 ? { x: (iz.at(-1).x - iz[0].x) / (iz.at(-1).t - iz[0].t || 1), y: (iz.at(-1).y - iz[0].y) / (iz.at(-1).t - iz[0].t || 1) } : null;
    if (bosh.surildi && v && Math.hypot(v.x, v.y) > 0.7 && nuqta.size === 0 && !holat.yashirin) {
      // tez otildi — fizika bilan uchadi
      bosh = null;
      otish(v.x, v.y);
      return;
    }
    if (bosh.surildi) {
      // chetga yaqin qo'yilsa — o'sha tomonga yopishib, yarmi mo'ralaydi (4 tomon)
      const kH = Math.round((holat.o * 210) / 220);
      const ry = bosh.ry ?? holat.y;
      const tomon = holat.x < -holat.o * 0.25 ? 'chap' : holat.x > innerWidth - holat.o * 0.75 ? 'ong' : ry < 30 ? 'tepa' : ry > innerHeight - kH * 0.7 ? 'past' : null;
      if (tomon) ((holat.yashirin = true), (holat.tomon = tomon), oqim());
      const k = !holat.yashirin && kartaTop(holat.x, holat.y + kH);
      if (k) {
        el.classList.remove('pet--ushlandi', 'pet--suril');
        jele('y');
        otir(k);
        bosh = null;
        return;
      }
      joylash();
      if (!tomon) prujina();
      saqla();
    } else if (holat.yashirin) {
      const kH = Math.round((holat.o * 210) / 220);
      if (holat.tomon === 'tepa') holat.y = 72;
      else if (holat.tomon === 'past') holat.y = innerHeight - kH - (innerWidth <= 1023 ? 100 : 24);
      else holat.x = holat.x < innerWidth / 2 ? 8 : innerWidth - holat.o - 8;
      holat.yashirin = false;
      holat.tomon = null;
      joylash();
      prujina();
      saqla();
    } else {
      tegish();
    }
    bosh = null;
  };
  el.addEventListener('pointerup', qoy);
  el.addEventListener('pointercancel', qoy);
  // kompyuterda: sichqonni bosmasdan pet ustida u yoq-bu yoqqa yurgizish ham silash
  let hov = [];
  el.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const t = performance.now();
    hov = [...hov.filter(p => t - p.t < 1500), { x: e.clientX, y: e.clientY, t }];
    if (silashmi(hov, holat.o)) ((hov = []), silash());
  });
  // 17.12 (Sultan karta 5): ikki marta bosish — o'z joyiga (pastki o'ng burchak) qaytadi, tik turadi
  // 17.12: uchinchi bosish (yashirin savol) kelishi mumkin — joyiga qaytish biroz kutib bajariladi
  let dblT;
  el.addEventListener('pointerdown', () => clearTimeout(dblT));
  el.addEventListener('dblclick', () => (clearTimeout(dblT), (dblT = setTimeout(uyga, 380))));
  const uyga = () => {
    otishToxtat();
    tur();
    clearTimeout(uygaT);
    holat.uyda = true;
    holat.x = null;
    holat.y = null;
    holat.yashirin = false;
    holat.tomon = null;
    joylash();
    prujina();
    saqla();
  };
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

// 18.12 (Sultan, 13 kartaning 1-si): pet matn ustiga tushib qolsa — shaffof oynadek bo'ladi, matn o'qiladi.
// 18.12 kech (Sultan: «o'ziniyam yopib qolyapti»): bosiladigan narsa (tugma, havola, javob varianti, strelka) ustida ham shaffof,
// va bosish pet orqali o'sha tugmaga o'tadi.
const MATNLI = /^(P|H[1-6]|LI|TD|TH|LABEL|A|BUTTON|STRONG|SPAN|SMALL|B|I|EM|BLOCKQUOTE|INPUT|TEXTAREA|SELECT|DD|DT|FIGCAPTION)$/;
const BOSILADI = 'a[href], button, [role=button], input, select, textarea, label, summary, .btn';
function ustidami() {
  if (!el || el.hidden) return false;
  const r = el.getBoundingClientRect();
  const nuqtalar = [[0.5, 0.5], [0.25, 0.35], [0.75, 0.35], [0.25, 0.75], [0.75, 0.75]];
  for (const [fx, fy] of nuqtalar) {
    for (const e of document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy)) {
      if (el.contains(e) || e.closest?.('.maskot__pufak, .pet-menyu, .pet-javon, .uy, .tablar')) continue;
      if (e === document.body || e === document.documentElement || e.id === 'app') break;
      if (e.closest?.(BOSILADI)) return 'tugma';
      const matn = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
      if ((matn && MATNLI.test(e.tagName)) || (matn && e.childElementCount === 0)) return 'matn';
      break; // faqat eng ustki (pet ostidagi) element tekshiriladi
    }
  }
  return false;
}
// 18.12 kech (Sultan karta: «Surganda shaffof bo'lsin»): sahifa surilayotganda pet joyida qoladi, lekin xira va «o'tkazuvchan» —
// ostidagi tugma bosiladi; surish to'xtagach 1,2 s o'tib yana to'liq. Tugma ustida turib qolsa — shaffof va o'tkazuvchan qoladi.
let surishT = 0;
function surildi() {
  if (!el || el.hidden || holat.uyda || el.matches('.pet--suril, .pet--uchmoqda, .pet--ushlandi, .pet--menyu')) return;
  el.classList.add('pet--skroll');
  clearTimeout(surishT);
  surishT = setTimeout(() => (el.classList.remove('pet--skroll'), shaffofTekshir()), 1200);
}
function shaffofTekshir() {
  if (!el) return;
  const band = holat.uyda || holat.yashirin || el.matches('.pet--suril, .pet--uchmoqda, .pet--ushlandi, .pet--menyu, .pet--osilgan') || el.matches(':hover');
  const u = band ? '' : ustidami();
  el.classList.toggle('pet--shaffof', !!u);
  el.classList.toggle('pet--otkaz', u === 'tugma');
}

function korinish() {
  if (!el) return;
  el.hidden = !holat.ochiq || YASHIR.test(location.pathname) || !!document.querySelector('.imt-natija');
  if (el.hidden) document.documentElement.classList.remove('pet-uyda');
  if (!el.hidden && !el.matches('.pet--suril, .pet--uchmoqda, .pet--otirgan')) joylash();
}

/** Sozlamalar uchun: petni yoqish/o'chirish */
export function petOchiq(v) {
  if (v === undefined) return holat.ochiq;
  holat.ochiq = !!v;
  saqla();
  korinish();
}

// 17.12 (Sultan karta): test ichida — 3 ta ketma-ket to'g'rida salto, xatoda boshini chayqaydi
let ketma = 0;
function javobga(ok) {
  if (!el || el.hidden) return;
  if (ok) {
    ketma++;
    if (ketma % 3 === 0) {
      salto();
      chiz('quvonch');
      setTimeout(() => chiz(asosKay), 1400);
    } else sakra();
  } else {
    ketma = 0;
    el.classList.remove('pet--chayqa');
    void el.offsetWidth;
    el.classList.add('pet--chayqa');
    chiz('xafa');
    setTimeout(() => chiz(asosKay), 1200);
  }
}

// 17.12 (Sultan karta): giroskop — telefon qiyshaysa pet og'adi, ko'zlari ergashadi, silkitilsa boshi aylanadi
let giroYoq = false;
function giroUrnat() {
  if (giroYoq || typeof DeviceOrientationEvent === 'undefined') return;
  const boshla = () => {
    giroYoq = true;
    addEventListener('deviceorientation', e => {
      if (!el || el.hidden || e.gamma == null) return;
      const g = Math.max(-30, Math.min(30, e.gamma));
      const b = Math.max(-30, Math.min(30, (e.beta || 45) - 45));
      const m = el.querySelector('.maskot');
      m?.style.setProperty('--kx', (g / 30) * 4 + 'px');
      m?.style.setProperty('--ky', (b / 30) * 4 + 'px');
    });
    let oxirgiSilk = 0;
    addEventListener('devicemotion', e => {
      const a = e.acceleration || {};
      const kuch = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      if (kuch > 22 && el && !el.hidden && Date.now() - oxirgiSilk > 2500) {
        oxirgiSilk = Date.now();
        el.classList.remove('pet--aylanib');
        void el.offsetWidth;
        el.classList.add('pet--aylanib');
        navigator.vibrate?.([20, 40, 20]);
      }
    });
  };
  // iOS ruxsat so'raydi — faqat foydalanuvchi bosganda
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    el.addEventListener('click', () => DeviceOrientationEvent.requestPermission().then(r => r === 'granted' && boshla()).catch(() => 0), { once: true });
  } else boshla();
}

export function petUrnat() {
  if (el || typeof window === 'undefined') return;
  let yangi = false;
  try {
    yangi = !localStorage.getItem(KALIT);
    holat = { ...holat, ...JSON.parse(localStorage.getItem(KALIT) || '{}') };
    if (holat.o === 84 && !holat.o56) ((holat.o = 56), (holat.o56 = 1)); // eski odatiy o'lcham → yangi kichik (karta 4)
    holat.o56 = 1;
    if (!holat.uy1) ((holat.uyda = true), (holat.uy1 = 1)); // 18.12: hamma pet bir marta uychasiga ko'chadi
  } catch {}
  ichi = h('span.pet__ichi');
  // 17.12 (Sultan: «kattalashtirish, kichiklashtirish bo'lsin»): kompyuterda ustiga kelganda − / + tugmalari
  const olcham = d => e => {
    e.stopPropagation();
    holat.o = Math.round(chegara(holat.o + d, MIN, MAX));
    chiz(el.dataset.uxlaydi ? 'uyqu' : asosKay);
    joylash();
    saqla();
  };
  const tug = (t, d, nom) => h('button.pet__ol', { type: 'button', title: nom, 'aria-label': nom, onpointerdown: e => e.stopPropagation(), onclick: olcham(d) }, t);
  el = h('div.pet', { 'aria-hidden': 'true' }, ichi, h('span.pet__olcham', tug('−', -16, 'Kichiklashtirish'), tug('+', 16, 'Kattalashtirish')));
  document.body.append(el);
  chiz(asosKay);
  joylash();
  boshqaruv();
  korinish();
  uygot();
  uygaTaymer();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) bekorchilik();
  addEventListener('resize', joylash);
  addEventListener('dy:javob', e => javobga(e.detail?.ok));
  if (matchMedia('(pointer: coarse)').matches) giroUrnat();
  addEventListener('popstate', korinish);
  // 17.12: boshqa qurilma/manzildagi (sayt ⇄ mini app) maskot sozlamasi kelsa — darhol qo'llanadi
  addEventListener('dy:pref', e => {
    const v = e.detail?.[KALIT];
    if (!v) return;
    try {
      holat = { ...holat, ...JSON.parse(v) };
    } catch {
      return;
    }
    chiz(el.dataset.uxlaydi ? 'uyqu' : asosKay);
    joylash();
    korinish();
  });
  for (const t of ['pointerdown', 'keydown', 'scroll']) addEventListener(t, uygot, { passive: true });
  const P = { el: () => el, chiz, asos: () => asosKay, sakra, salto, saqla, holat: () => holat, joylash, yangi, kiyimOch };
  xislatUla(P);
  xislat2Ula(P);
  // SPA o'tishlari (pushState) — yengil tekshiruv
  let oxirgi = location.pathname;
  addEventListener('scroll', () => (surildi(), requestAnimationFrame(shaffofTekshir)), { passive: true });
  setInterval(() => {
    korinish();
    shaffofTekshir();
    if (location.pathname !== oxirgi) {
      oxirgi = location.pathname;
      setTimeout(uydaQara, 120);
      if (otirgan) {
        tur();
        holat.x = null;
        joylash();
      }
      korinish();
    }
  }, 400);
}
