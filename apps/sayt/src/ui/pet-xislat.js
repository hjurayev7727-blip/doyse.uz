// 17.12 22:35 (Sultan, 15 karta — «Hammasi birga»): Doysechaning aqlli xislatlari. pet.js asosiy harakatlarni boshqaradi,
// bu yerda — o'sish bosqichlari, «Sog'indim», xatolar/imtihon/tug'ilgan kun gaplari, seriya bayrami, 25 daqiqalik
// diqqat taymeri, 3 tez bosishda yashirin savol, bir martalik tanishtiruv va bosh sahifada sayr.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { bor } from '../core/router.js';
import { S, kirganmi, jimKuzat } from '../core/sessiya.js';
import { takrorHolat } from '../core/takrorlash.js';
import { statistika, imtihongacha } from '../core/malumot.js';
import { gapirt, konfetti } from './maskot.js';
import { petOvoz } from './pet-ovoz.js';

let P; // pet.js beradi: { el, chiz, asos, sakra, salto, saqla, holat, joylash }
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

// ---------- 25. Birga statistikasi ----------
export function petStat() {
  try {
    return { daq: 0, kitob: 0, ovqat: 0, taymer: 0, savol: 0, silash: 0, ...JSON.parse(ol('dy_pet_st') || '{}') };
  } catch {
    return { daq: 0, kitob: 0, ovqat: 0, taymer: 0, savol: 0, silash: 0 };
  }
}
export function statQosh(k, n = 1) {
  const s = petStat();
  s[k] = (Number(s[k]) || 0) + n;
  yoz('dy_pet_st', JSON.stringify(s));
}
// ---------- 19. O'z ismi ----------
export const petIsm = () => (ol('dy_pet_ism') || '').trim() || 'Doysecha';
export const petIsmQoy = v => {
  const t = String(v || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 16);
  t ? yoz('dy_pet_ism', t) : localStorage.removeItem('dy_pet_ism');
  return t || 'Doysecha';
};
/** Gaplardagi «Doysecha» → foydalanuvchi qo'ygan ism */
export const ismli = matn => (petIsm() === 'Doysecha' ? matn : String(matn).replace(/Doysecha/g, petIsm()));

/** Pufak: matn + ixtiyoriy tugma (masalan, «Xatolarni ko'rish») */
export function petGap(matn, { ms = 3400, kay = 'salom', tugma = null } = {}) {
  const el = P?.el();
  if (!el || el.hidden) return;
  const m = el.querySelector('.maskot');
  if (!m) return;
  matn = ismli(matn);
  gapirt(m, matn, tugma ? Math.max(ms, 5600) : ms);
  const pufak = document.querySelector('.maskot__pufak');
  pufak?.classList.toggle('maskot__pufak--tugma', !!tugma);
  if (tugma && pufak) {
    const t = h(
      'button.maskot__pufak-tugma',
      {
        type: 'button',
        onclick: () => {
          pufak.classList.remove('maskot__pufak--bor');
          tugma.url ? bor(tugma.url) : tugma.onclick?.();
        },
      },
      tugma.matn,
    );
    const oldin = pufak.offsetHeight;
    pufak.append(t);
    // gapirt pufakni matn balandligiga qarab joylagan — tugma qo'shilgach tepaga suriladi
    if (!pufak.classList.contains('maskot__pufak--past')) pufak.style.top = parseFloat(pufak.style.top) - (pufak.offsetHeight - oldin) + 'px';
  }
  petOvoz(matn, kay);
}

// ---------- 1. O'sish: 5 bosqich (o'lcham o'zgarmaydi, bezak boyiydi) ----------
export const BOSQICH = [
  { xp: 0, nom: 'Yangi papka' },
  { xp: 300, nom: 'Talaba papkasi' },
  { xp: 1500, nom: 'Huquqshunos papkasi' },
  { xp: 5000, nom: 'Advokat papkasi' },
  { xp: 15000, nom: 'Oltin dosye' },
];
// 18.12 (karta 18): kitob berish o'sish ochkosi qo'shadi (har kitob 50)
export const kitobXp = () => (Number(ol('dy_pet_ob', 0)) || 0) * 50;
export const bosqichOl = (xp = (Number(S.xp) || 0) + kitobXp()) => BOSQICH.reduce((b, x, i) => ((Number(xp) || 0) >= x.xp ? i + 1 : b), 1);
function osishTekshir() {
  if (!kirganmi() || !S.xp) return;
  const b = bosqichOl();
  const eski = Number(ol('dy_pet_b', 0));
  if (b !== eski) yoz('dy_pet_b', String(b));
  P.chiz(P.asos());
  if (eski && b > eski) {
    setTimeout(() => {
      bayram(`Men o‘sdim! ${b}-bosqich: ${BOSQICH[b - 1].nom} 🌱`);
    }, 900);
  }
}

// ---------- 5. Bayram: seriya 7/30/100, test natijasi ----------
function bayram(matn) {
  const el = P.el();
  if (!el || el.hidden) return false;
  P.salto();
  P.chiz('quvonch');
  konfetti(el, 50);
  petGap(matn, { ms: 4200, kay: 'quvonch' });
  setTimeout(() => P.chiz(P.asos()), 2600);
  return true;
}
const SERIYA = [7, 30, 100];
function seriyaTekshir() {
  const s = Number(S.seriya) || 0;
  const bo = new Set(String(ol('dy_pet_sb', '')).split(',').filter(Boolean));
  for (const n of SERIYA)
    if (s >= n && !bo.has(String(n))) {
      // birinchi ochilishda eski yutuqlar uchun bayram qilinmaydi, faqat belgilanadi
      const birinchi = ol('dy_pet_sb') == null;
      bo.add(String(n));
      yoz('dy_pet_sb', [...bo].join(','));
      if (!birinchi && s === n) setTimeout(() => bayram(`🔥 ${n} kunlik seriya! Sen haqiqiy chempionsan!`), 1200);
    }
  if (ol('dy_pet_sb') == null) yoz('dy_pet_sb', '');
}
// test tugadi — natija sahifasidan chiqqach pet natijaga munosabat bildiradi
let natija = null;
function natijaTayyor() {
  if (!natija || !P.el() || P.el().hidden) return;
  const f = natija;
  natija = null;
  if (f >= 80) bayram(`${f}% — zo‘r natija! 🎉`);
  else if (f >= 50) (P.sakra(), petGap(`${f}%! Yana ozgina — 80% ga yetamiz 💪`, { kay: 'quvonch' }));
  else petGap(`${f}%... Xafa bo‘lma, xatolar ustida birga ishlaymiz 🤝`, { kay: 'uyaladi', tugma: { matn: 'Xatolarni ko‘rish', url: '/mashq/aqlli' } });
}

// ---------- 2. Kirmasa uxlaydi, qaytsa «Sog'indim» ----------
function sogindim() {
  const oxir = Number(ol('dy_pet_oxir', 0));
  const kun = oxir ? Math.floor((Date.now() - oxir) / 864e5) : 0;
  yoz('dy_pet_oxir', String(Date.now()));
  addEventListener('pagehide', () => yoz('dy_pet_oxir', String(Date.now())));
  if (kun < 1) return false;
  const el = P.el();
  P.chiz('uyqu');
  el.dataset.kutdi = '1';
  setTimeout(() => {
    delete el.dataset.kutdi;
    P.sakra();
    P.chiz('quvonch');
    const ism = (S.ism || '').trim().split(/\s+/)[0];
    petGap(kun === 1 ? `Sog‘indim${ism ? ', ' + ism : ''}! Kecha kelmading 🥹` : `Sog‘indim${ism ? ', ' + ism : ''}! ${kun} kun kutdim 🥹`, { ms: 4200, kay: 'uyaladi' });
    setTimeout(() => P.chiz(P.asos()), 2400);
  }, 2200);
  return true;
}

// ---------- 3, 4, 14. Aqlli gaplar: xatolar, imtihon kunlari, tug'ilgan kun ----------
let imtKun = null;
const bugunMD = () => {
  const d = new Date(Date.now() + (5 * 60 + new Date().getTimezoneOffset()) * 60e3); // Toshkent
  return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export const tugilganBugunmi = () => !!ol('dy_pet_tk') && ol('dy_pet_tk') === bugunMD();
/** pet.js aqlliGap() ga qo'shiladigan gaplar: [matn, {tugma}] */
export function xislatGaplar() {
  const L = [];
  if (kirganmi()) {
    const { n, url } = takrorHolat(S.uy?.xk);
    // ba'zida (har safar emas) xatolarni eslatadi
    if (n && Math.random() < 0.5) L.push([`${n} ta xato savol seni kutyapti. Birga tuzatamizmi? 📌`, { tugma: { matn: 'Takrorlash', url } }]);
  }
  if (imtKun != null && imtKun <= 120) L.push([imtKun === 0 ? 'Imtihon bugun! Ishonaman senga 💪' : `Imtihongacha ${imtKun} kun qoldi ⏳`, {}]);
  if (tugilganBugunmi()) L.push(['Tug‘ilgan kuning muborak! 🎂🎉', { kay: 'quvonch' }]);
  return L;
}
async function tugilganKun() {
  if (!tugilganBugunmi() || !kirganmi()) return;
  const yil = new Date().getFullYear();
  if (ol('dy_pet_tky') === String(yil)) return;
  const r = await api('pet.sovga', { stok: S.stok }).catch(() => ({}));
  if (!r.ok || !r.bugun) return;
  yoz('dy_pet_tky', String(yil));
  setTimeout(() => bayram(r.coin ? `Tug‘ilgan kuning muborak! 🎂 Sovg‘a: ${r.coin} coin` : 'Tug‘ilgan kuning muborak! 🎂'), 1500);
}
/** Sozlamalar: tug'ilgan kun (ixtiyoriy). md — 'OO-KK' yoki '' */
export async function tugilganQoy(md) {
  const r = await api('pet.tugilgan', { stok: S.stok, md });
  if (r.ok) md ? yoz('dy_pet_tk', md) : localStorage.removeItem('dy_pet_tk');
  return r;
}
export const tugilganOl = () => ol('dy_pet_tk', '');

// ---------- 10. 3 tez bosish — bitta yashirin savol (to'g'ri = 1 coin) ----------
let bosishlar = [];
let savolOchiq = false;
/** pet.js tegish() boshida chaqiradi; true — savol ochildi (oddiy reaksiya bo'lmaydi) */
export function tezBosish() {
  const t = Date.now();
  bosishlar = [...bosishlar.filter(x => t - x < 900), t];
  if (bosishlar.length < 3 || savolOchiq) return false;
  bosishlar = [];
  if (t - Number(ol('dy_pet_sv', 0)) < 45_000) return false; // ketma-ket savol emas — tez-tez bosilsa oddiy reaksiya
  yoz('dy_pet_sv', String(t));
  yashirinSavol();
  return true;
}
async function yashirinSavol() {
  if (!kirganmi()) return petGap('Menda sen uchun sirli savol bor — avval kir 🔐', { tugma: { matn: 'Kirish', url: '/kirish' } });
  savolOchiq = true;
  P.chiz('oylayapti');
  const fan = { jh1: 'jh', dhn1: 'dhn', fh1: 'fh', kh: 'kh', mah1: 'mah' }[S.joriyFan] || S.joriyFan;
  const r = await api('pet.savol', { stok: S.stok, fan });
  if (!r.ok) {
    savolOchiq = false;
    P.chiz(P.asos());
    return petGap('Hozir savol topolmadim, keyinroq 🙈');
  }
  petOvoz('Sirli savol!', 'oylayapti');
  const izoh = h('p.pet-savol__izoh');
  const tugmalar = h(
    'div.pet-savol__javoblar',
    ...r.o.map((o, i) =>
      h(
        'button.pet-savol__j',
        {
          type: 'button',
          onclick: async e => {
            const btn = e.currentTarget;
            for (const b of tugmalar.children) b.disabled = true;
            const j = await api('pet.javob', { stok: S.stok, id: r.id, j: i });
            const to = j.togri;
            btn.classList.add(to ? 'pet-savol__j--togri' : 'pet-savol__j--xato');
            if (!to && Number.isInteger(j.c)) tugmalar.children[j.c]?.classList.add('pet-savol__j--togri');
            izoh.textContent = (to ? (j.coin ? `To‘g‘ri! +${j.coin} coin 🪙 ` : 'To‘g‘ri! ') : 'Afsus, noto‘g‘ri. ') + (j.e || '');
            if (to) {
              statQosh('savol');
              P.salto();
              P.chiz('quvonch');
              if (j.coin) S.tanga = (S.tanga || 0) + j.coin;
            } else P.chiz('xafa');
            petOvoz(to ? 'Yay, to‘g‘ri!' : 'Voy-voy', to ? 'quvonch' : 'xafa');
            setTimeout(() => P.chiz(P.asos()), 2600);
          },
        },
        o,
      ),
    ),
  );
  const yop = () => {
    savolOchiq = false;
    oyna.classList.remove('pet-javon--ochiq');
    setTimeout(() => oyna.remove(), 250);
    P.chiz(P.asos());
  };
  const oyna = h(
    'div.pet-javon.pet-savol',
    { onclick: e => e.target === oyna && yop() },
    h(
      'div.pet-javon__ichi',
      h('div.pet-javon__bosh', h('h3', '🔐 Doysechaning sirli savoli'), h('button.pet-javon__yop', { type: 'button', onclick: yop, 'aria-label': 'Yopish' }, '✕')),
      h('p.kichik', r.mavzu || '', r.coin ? ` · to‘g‘ri javob = ${r.coin} coin` : ' · bugungi coinlar olingan'),
      h('p.pet-savol__q', r.q),
      tugmalar,
      izoh,
    ),
  );
  document.body.append(oyna);
  requestAnimationFrame(() => oyna.classList.add('pet-javon--ochiq'));
}

// ---------- 9. 25 daqiqalik diqqat taymeri (Forest kabi) ----------
let taymer = null; // { tugash, t, yashirinT }
const mmss = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
export const taymerBormi = () => !!taymer;
export async function taymerBoshla() {
  if (taymer) return;
  if (!kirganmi()) return petGap('Taymer uchun avval kir 🔐', { tugma: { matn: 'Kirish', url: '/kirish' } });
  const r = await api('pet.taymer', { stok: S.stok, amal: 'boshla' });
  if (!r.ok) return petGap('Taymer ishga tushmadi, keyinroq urinib ko‘r');
  const el = P.el();
  const belgi = h('span.pet__taymer', mmss(r.ms));
  el.append(belgi);
  el.classList.add('pet--taymer');
  const tugash = Date.now() + r.ms;
  taymer = { tugash, belgi, coin: r.coin };
  P.chiz('oylayapti');
  petGap(`25 daqiqa diqqat! Ilovadan chiqma — men kutib turaman 📚${r.coin ? ` Oxirida ${r.coin} coin` : ''}`, { ms: 4200, kay: 'oylayapti' });
  taymer.t = setInterval(() => {
    const q = tugash - Date.now();
    belgi.textContent = mmss(q);
    if (q <= 0) taymerTugat();
  }, 1000);
  document.addEventListener('visibilitychange', korinmay);
}
function korinmay() {
  if (!taymer) return;
  if (document.hidden) taymer.yashirinT = setTimeout(() => taymerBuz('Ketib qolding... Taymer to‘xtadi 😢'), 15_000);
  else clearTimeout(taymer.yashirinT);
}
function taymerTozala() {
  clearInterval(taymer.t);
  clearTimeout(taymer.yashirinT);
  taymer.belgi.remove();
  P.el()?.classList.remove('pet--taymer');
  document.removeEventListener('visibilitychange', korinmay);
  taymer = null;
}
export function taymerBuz(matn = 'Taymer to‘xtatildi. Keyingi safar oxirigacha boramiz 🙂') {
  if (!taymer) return;
  taymerTozala();
  api('pet.taymer', { stok: S.stok, amal: 'buz' }).catch(() => 0);
  P.chiz('xafa');
  petGap(matn, { ms: 4200, kay: 'xafa' });
  setTimeout(() => P.chiz(P.asos()), 3000);
}
async function taymerTugat() {
  taymerTozala();
  const r = await api('pet.taymer', { stok: S.stok, amal: 'tugat' }).catch(() => ({}));
  if (r.coin) S.tanga = (S.tanga || 0) + r.coin;
  statQosh('taymer');
  bayram(r.coin ? `25 daqiqa! Sen zo‘rsan! +${r.coin} coin 🪙` : '25 daqiqa! Sen zo‘rsan! 🎉');
}

// ---------- 11. Bir martalik tanishtiruv (3 qadam) ----------
const TANISH = [
  ['Salom! Men Doysecha — sening o‘quv do‘sting 📁', 'quvonch'],
  ['Meni bos — gaplashaman. Sur — ko‘chaman. Uzoq bos — menyu: test, AI ustoz, taymer, kiyim, ovqat 👆', 'salom'],
  ['Tez-tez 3 marta bossang — sirli savol beraman, to‘g‘ri javobga coin 🪙', 'kuladi'],
];
function tanishtir() {
  if (ol('dy_pet_tanish')) return false;
  yoz('dy_pet_tanish', '1');
  TANISH.forEach(([m, kay], i) =>
    setTimeout(() => {
      if (!P.el() || P.el().hidden) return;
      P.sakra();
      P.chiz(kay);
      petGap(m, { ms: 4300, kay });
      if (i === TANISH.length - 1) setTimeout(() => P.chiz(P.asos()), 4300);
    }, 1500 + i * 4600),
  );
  return true;
}

// ---------- 13. Bosh sahifada sayr ----------
/** pet.js bekorchilik() chaqiradi: bosh sahifada ba'zan bir oz yurib boradi */
export function sayr() {
  const el = P.el();
  const ho = P.holat();
  if (location.pathname !== '/' || !el || el.hidden || ho.yashirin || ho.uyda || taymer || el.matches('.pet--otirgan, .pet--suril, .pet--uchmoqda')) return false;
  if (Math.random() > 0.45 || ho.x == null) return false;
  const qadam = (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 70);
  const yangi = Math.min(Math.max(ho.x + qadam, 8), innerWidth - ho.o - 8);
  el.classList.add('pet--yur', qadam < 0 ? 'pet--yur-chap' : 'pet--yur-ong');
  ho.x = yangi;
  P.joylash();
  setTimeout(() => el.classList.remove('pet--yur', 'pet--yur-chap', 'pet--yur-ong'), 1700);
  P.saqla();
  return true;
}

/** pet.js petUrnat() oxirida chaqiradi */
export function xislatUla(kontekst) {
  P = kontekst;
  addEventListener('dy:natija', e => {
    natija = Math.round(Number(e.detail?.foiz) || 0);
  });
  let oldin = true;
  setInterval(() => {
    const kor = !P.el()?.hidden;
    if (kor && !oldin) natijaTayyor();
    oldin = kor;
  }, 700);
  statistika()
    .then(st => (imtKun = imtihongacha(st?.exam)))
    .catch(() => 0);
  // birinchi yuklash: avval tanishtiruv, bo'lmasa «Sog'indim»
  setTimeout(() => {
    if (!P.el() || P.el().hidden) return;
    (P.yangi && tanishtir()) || sogindim();
  }, 600);
  const yangilan = () => {
    osishTekshir();
    seriyaTekshir();
    tugilganKun();
  };
  jimKuzat(yangilan);
  setTimeout(yangilan, 1500);
}
