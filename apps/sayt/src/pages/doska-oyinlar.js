// B-tur (14.12): «Dars doskasi» — elektron doskada sinf bilan birga o'ynaladigan o'yinlar, bitta PIN ichida.
// Holat serverda (R.dgs, web.live.cfg) — doska ham, ustoz telefoni (pult) ham bir xil ko'rinadi va boshqaradi.
// Savol telefonlarga web.live.pick bilan ketadi (yoki «Faqat doska»da og'zaki); natija ball o'zgarishidan hisoblanadi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { ikon } from '../ui/ikon.js';
import { chal } from '../core/ovoz.js';
import { shakl } from '../oyin/shakl.js';
import { avatar, avatarRang, konfetti } from './doska-sahna.js';

/* ---------- jamoalar (B15) ---------- */
export const JAMOA = [
  ['Prokurorlar', '#e5323c', 'tarozi'],
  ['Advokatlar', '#1f6fd6', 'maqola'],
  ['Sudyalar', '#7b3fbf', 'kubok'],
  ['Notariuslar', '#2c9a3e', 'qalam'],
];
const hash = s => {
  let x = 7;
  for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return x;
};
const jamoaSoni = s => Math.max(2, s.o?.jam || 2);
const jamoaOf = (s, x) => (x.tm != null ? x.tm : hash(x.n) % jamoaSoni(s));
export const jNom = (s, t) => s.dgs?.jn?.[t] || JAMOA[t % 4][0];
export const jRang = t => JAMOA[t % 4][1];
export function jamoaBallari(s) {
  const n = jamoaSoni(s);
  const b = Array.from({ length: n }, (_, t) => s.tp?.[t] || 0);
  for (const x of s.board || []) b[jamoaOf(s, x)] += x.s || 0;
  return b;
}
// Keyingi savollar: avval berilmaganlari; hammasi berilgan bo'lsa — eng oldin berilganidan boshlab qaytadan (15.12: o'yin savolsiz to'xtab qolmasin)
const berilgan = s => [...(s.used || []), ...(s.dgs?.ou || [])];
const yangilari = s => (s.savol || []).filter(i => !berilgan(s).includes(i));
const bosh = s => {
  const y = yangilari(s);
  if (y.length) return y;
  const B = berilgan(s);
  return [...(s.savol || [])].sort((a, b) => B.lastIndexOf(a) - B.lastIndexOf(b));
};
// og'zaki (variantsiz) savol — qo'shimcha: ustoz o'zi baholaydi
const ogzakiSavol = s => (s.ogzaki || []).find(i => !berilgan(s).includes(i));
// Navbat bitta: g'ildirak, og'zaki savol va bomba hamma kelguncha bir kishini qayta tanlamaydi (D.chiq)
const navbat = (s, L = (s.board || []).map(x => x.n)) => {
  const q = L.filter(n => !(s.dgs?.chiq || []).includes(n));
  return q.length ? q : L;
};
const chiqdi = (s, n, L) => [...(navbat(s, L).length === 1 || L.every(x => (s.dgs?.chiq || []).includes(x)) ? [] : s.dgs?.chiq || []), n];
const tasodif = a => a[Math.floor(Math.random() * a.length)];
const aralash = a => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ---------- o'yinlar katalogi ---------- */
export const DOSKA_OYIN = {
  omad: { nom: 'Omad g‘ildiragi', izoh: 'G‘ildirak kimni tanlasa — o‘sha javob beradi', ik: 'yangila', rang: '#ff8a00', rasm: 'race' },
  gildirak: { nom: 'Savol g‘ildiragi', izoh: 'G‘ildirak savol raqamini tanlaydi', ik: 'qr', rang: '#e5323c', rasm: 'quiz' },
  katak: { nom: '12 katak', izoh: 'Jamoalar navbat bilan katak ochadi', ik: 'grafik', rang: '#1f6fd6', rasm: 'tas', jamoa: 1 },
  quti: { nom: 'Sirli quti', izoh: 'Qutini oching, savolga javob bering', ik: 'qulf', rang: '#7b3fbf', rasm: 'gold' },
  bahs: { nom: 'Bahs', izoh: 'Ovoz bering, bahslashing, yana ovoz bering', ik: 'chat', rang: '#0e8f8f', rasm: 'court' },
  millioner: { nom: 'Millioner', izoh: 'Sinf birga 12 savolni yengadi', ik: 'tanga', rang: '#d99a00', rasm: 'mill' },
  tergov: { nom: 'Tergov', izoh: 'To‘g‘ri javob — yangi dalil', ik: 'qidiruv', rang: '#52202a', rasm: 'dalil', jamoa: 1 },
  arqon: { nom: 'Arqon tortish', izoh: 'To‘g‘ri javob arqonni jamoangizga tortadi', ik: 'odamlar', rang: '#2c9a3e', rasm: 'tower', jamoa: 1 },
  bomba: { nom: 'Qaynoq bomba', izoh: 'To‘g‘ri javob bering va bombani uzating', ik: 'olov', rang: '#ff3d3d', rasm: 'mole' },
  rasm: { nom: 'Rasm ochish', izoh: 'To‘g‘ri javoblar rasmni ochadi', ik: 'oyna', rang: '#3d7bff', rasm: 'maze' },
  konvert: { nom: 'Muhrlangan konvert', izoh: 'Bashorat qiling, natija dars oxirida', ik: 'maqola', rang: '#8a5a2b', rasm: 'norma' },
};

/* ---------- hodisa kartalari (B20) ---------- */
const HODISA = [
  ['x2', 'Ikki baravar', 'Keyingi savol ×2', 'tanga'],
  ['bonus', '+300', 'Navbatdagi jamoaga sovg‘a', 'kubok'],
  ['otkaz', 'Navbat o‘tadi', 'Keyingi jamoa boshlaydi', 'strelka'],
  ['hamma', 'Hammaga +100', 'Barcha jamoalarga', 'odamlar'],
  ['almash', 'Almashish', 'Yetakchi bilan ball almashadi', 'yangila'],
];

let halQilingan = ''; // bitta natija ikki marta hisoblanmasin
let arqonTugadi = 0;
// Yangi xona — yangi savollar: dars bosqichlari bitta sahifada almashadi, raqami bir xil savol eskisi bilan adashmasin
export function dgTozala() {
  halQilingan = '';
  arqonTugadi = 0;
  savolKesh.clear();
  dalilKesh.clear();
}
const dg = s => s.dgs || {};
// Savol berish: telefonlarga (pick) yoki «Faqat doska»da og'zaki oyna
async function savolBer(s, ctx, i, { pts, nav, x, og } = {}) {
  const D = dg(s);
  const k = { i, pts: pts ?? null, nav: nav ?? null, x: x || {}, ts: Date.now() };
  if (s.o?.tel0 || og) {
    await ctx.dgs({ ...D, k: { ...k, og: 1 }, ou: [...(D.ou || []), i].slice(-80) });
    return;
  }
  // avval savol ochiladi, keyin holat yoziladi: aks holda markaz «natija»ni savol ochilmasdan hisoblab yuborardi
  halQilingan = D.g + k.ts;
  await ctx.pick(i, { ...(pts != null ? { pts } : {}), ...(nav != null ? { nav } : {}) });
  await ctx.dgs({ ...D, k: { ...k, q: 1 } });
  halQilingan = '';
}
// Natija: kim to'g'ri topdi (server ro'yxati), jamoalar bo'yicha
function natija(s) {
  const T = new Set(s.togri || []);
  const ok = (s.board || []).filter(p => T.has(p.n));
  const tj = Array.from({ length: jamoaSoni(s) }, () => 0);
  const jn = Array.from({ length: jamoaSoni(s) }, () => 0);
  for (const p of s.board || []) jn[jamoaOf(s, p)]++;
  for (const p of ok) tj[jamoaOf(s, p)]++;
  return { ok, n: (s.board || []).length, tj, jn, ulush: ok.length / Math.max(1, (s.board || []).length) };
}

/* ================= Markaz ================= */
export function dgHub(s, ctx) {
  const D = dg(s);
  const O = DOSKA_OYIN[D.g];
  if (D.g && !D.o && OYINLAR[D.g] && s.ph === 'dg') queueMicrotask(() => ctx.dgs({ ...D, o: boshlang(D.g, s) })); // dars bosqichidan ochilgan o'yin
  // savoldan qaytdik — natijani o'yinga qo'llaymiz
  if (D.k?.q && !D.k.og && O) {
    const kalit = D.g + D.k.ts;
    if (halQilingan !== kalit) {
      halQilingan = kalit;
      queueMicrotask(() => qolla(s, ctx, natija(s)));
    }
  }
  // Y3/Y7 (15.12): bitta tartib — tepada (faqat o'yin ichida) orqaga + nom, o'rtada o'yin, pastda keng jamoa tablosi
  const tepa = D.g
    ? h(
        'div.dg-tepa',
        ctx.bitta ? null : h('button.dg-orqa', { type: 'button', 'aria-label': 'O‘yinlar', onclick: () => ctx.dgs({ ...D, g: null, o: null, k: null }) }, ikon('chap', { o: 22 })),
        h('h1.dg-nom', { style: { '--r': O?.rang } }, ikon(O?.ik || 'oyinlar', { o: 26 }), O?.nom),
        royxatTugma(s, ctx),
      )
    : s.o?.tel0
      ? h('div.dg-tepa', h('h1.dg-nom', ikon('oyinlar', { o: 26 }), 'O‘yinni tanlang'), royxatTugma(s, ctx))
      : null;
  let tana;
  if (!D.g) tana = katalog(s, ctx);
  else if (!D.o) tana = null; // boshlang'ich holat yozilmoqda (bir lahza): erta bosilgan tugma uni bosib yozmasin
  else tana = (OYINLAR[D.g] || (() => h('p', D.g)))(s, ctx, D.o || {});
  return h('div.dg', { class: 'dg--' + (D.g || 'markaz') }, tepa, h('div.dg-tana', tana), jamoaQator(s, ctx), D.k?.og ? ogzaki(s, ctx) : null, D.hd ? hodisaKarta(s, ctx) : null);
}

/** Telefonsiz doska: talabalar ro'yxati (g'ildirak, bomba, jamoalar va yakuniy ball shu ismlar bilan). */
const ROYXAT_K = 'dy_dg_royxat';
export function dgRoyxat(s, ctx, yopildi) {
  const L = (s.board || []).map(x => x.n);
  const m = h('textarea.kiritma', { rows: 10, 'aria-label': 'Talabalar ro‘yxati', placeholder: 'Har qatorda bitta ism' }, L.length ? L.join('\n') : localStorage.getItem(ROYXAT_K) || '');
  const saqla = async () => {
    localStorage.setItem(ROYXAT_K, m.value.trim());
    await ctx.ism(m.value.split('\n').map(x => x.trim()).filter(Boolean));
    yopildi?.();
  };
  return h('div.dg-royxat', h('strong', 'Talabalar ro‘yxati'), m, h('button.dg-katta', { type: 'button', onclick: saqla }, ikon('tasdiq', { o: 24 }), 'Saqlash'));
}
function royxatTugma(s, ctx) {
  if (!s.o?.tel0) return null;
  return h('button.dg-royxat-t', { type: 'button', onclick: () => { const o = h('div.dg-oyna', { onclick: e => e.target === o && o.remove() }, dgRoyxat(s, ctx, () => o.remove())); ctx.ildiz().append(o); } }, ikon('odamlar', { o: 22 }), 'Ro‘yxat · ' + (s.board || []).length);
}
/** Telefonsiz ovoz berish: ustoz ko'tarilgan qo'llarni sanaydi. */
function qolSanash(V, tayyor) {
  const d = V.map(() => 0);
  return h(
    'div.dg-qol',
    V.map((v, j) => {
      const b = h('b', '0');
      const q = k => () => (b.textContent = String((d[j] = Math.max(0, d[j] + k))));
      return h('div.dg-qol__q', h('span', v), h('button', { type: 'button', 'aria-label': v + ': kamaytirish', onclick: q(-1) }, '−'), b, h('button', { type: 'button', 'aria-label': v + ': qo‘shish', onclick: q(1) }, '+'));
    }),
    h('button.dg-katta', { type: 'button', onclick: () => d.some(Boolean) && tayyor(d) }, ikon('tasdiq', { o: 24 }), 'Tayyor'),
  );
}
/** Savol paytida orqada o'yinning o'zi turadi (savol o'yin ustida chiqadi); bosilmaydi. */
export function dgFon(s, ctx) {
  const D = dg(s);
  return OYINLAR[D.g] ? h('div.dg.dg--fon', { class: 'dg--' + D.g, inert: true, 'aria-hidden': 'true' }, h('div.dg-tana', OYINLAR[D.g](s, ctx, D.o || {}))) : null;
}

function jamoaQator(s, ctx) {
  const D = dg(s);
  if (D.g && !DOSKA_OYIN[D.g]?.jamoa) return null; // jamoa tablosi — markazda va jamoaviy o'yinlarda
  const B = jamoaBallari(s);
  return h(
    'div.dg-jamoalar',
    B.map((b, t) =>
      h(
        'div.dg-jamoa' + (D.o?.nav === t ? '.on' : ''),
        { style: { '--j': jRang(t) } },
        h('i', ikon(JAMOA[t % 4][2], { o: 18 })),
        h('input.dg-jamoa__nom', {
          value: jNom(s, t),
          'aria-label': 'Jamoa nomi',
          maxlength: 20,
          onchange: e => {
            const jn = [...(D.jn || JAMOA.map(x => x[0]))];
            jn[t] = e.target.value.slice(0, 20) || JAMOA[t % 4][0];
            ctx.dgs({ ...D, jn });
          },
        }),
        h('strong', b.toLocaleString('ru-RU')),
        D.o?.nav === t && D.o?.ne ? navTaymer(s, ctx, D.o.ne) : null,
      ),
    ),
  );
}
// B14: navbat taymeri — vaqt tugasa navbat keyingi jamoaga o'tadi
function navTaymer(s, ctx, ends) {
  const el = h('span.dg-nt');
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    if (ctx.pauza()) return;
    const q = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
    el.textContent = q + 's';
    if (q <= 0) {
      clearInterval(t);
      const D = dg(s);
      if (D.o?.ne === ends) ctx.dgs({ ...D, o: { ...D.o, nav: (D.o.nav + 1) % jamoaSoni(s), ne: Date.now() + 30000 } });
    }
  }, 250);
  return el;
}

function katalog(s, ctx) {
  const D = dg(s);
  const pl = D.pl || [];
  const boshla = g => ctx.dgs({ ...D, g, o: boshlang(g, s), k: null, pl: pl.filter((x, i) => !(x === g && i === 0)) });
  return h(
    'div.dg-markaz',
    pl.length
      ? h(
          'div.dg-reja',
          h('span', ikon('kalendar', { o: 18 })),
          pl.map((g, i) => h('span.dg-reja__q', { style: { '--r': DOSKA_OYIN[g].rang } }, i + 1 + '. ' + DOSKA_OYIN[g].nom, h('button', { type: 'button', 'aria-label': 'Olib tashlash', onclick: () => ctx.dgs({ ...D, pl: pl.filter((_, j) => j !== i) }) }, '×'))),
          h('button.btn.btn--sariq', { type: 'button', onclick: () => boshla(pl[0]) }, ikon('strelka', { o: 18 }), 'Boshlash'),
        )
      : null,
    h(
      'div.dg-oyinlar',
      Object.entries(DOSKA_OYIN).map(([k, x], i) =>
        h(
          'div.dg-oyin',
          { style: { '--r': x.rang, '--d': String(i) } },
          h('button.dg-oyin__asosiy', { type: 'button', onclick: () => boshla(k) }, h('img', { src: '/rasm/oyin/' + x.rasm + '.webp', alt: '', loading: 'lazy' }), h('i', ikon(x.ik, { o: 28 })), h('b', x.nom)),
          h('button.dg-oyin__qosh', { type: 'button', 'aria-label': x.nom + ' — dars rejasiga qo‘shish', title: 'Dars rejasiga', onclick: () => ctx.dgs({ ...D, pl: [...pl, k].slice(0, 12) }) }, ikon('plus', { o: 18 })),
          D.kv && k === 'konvert' ? h('span.dg-muhr', '●') : null,
        ),
      ),
      // Y5 (15.12): 4×3 to'r to'liq bo'lsin — 12-karta: tasodifiy o'yin
      h(
        'div.dg-oyin.dg-oyin--tasodif',
        { style: { '--r': '#3b3f4a', '--d': '11' } },
        h(
          'button.dg-oyin__asosiy',
          {
            type: 'button',
            onclick: () => {
              const L = Object.keys(DOSKA_OYIN);
              boshla(L[Math.floor(Math.random() * L.length)]);
            },
          },
          h('span.dg-tasodif', '?'),
          h('i', ikon('yangila', { o: 28 })),
          h('b', 'Tasodifiy o‘yin'),
        ),
      ),
    ),
  );
}

function boshlang(g, s) {
  const B = bosh(s);
  switch (g) {
    case 'katak': {
      const qiy = aralash([100, 100, 200, 200, 300, 300, 400, 400, 500, 500, 'x', 'a']);
      return { c: qiy.map((v, j) => ({ v, i: B[j] ?? null })), nav: 0, ne: Date.now() + 30000 };
    }
    case 'quti':
      return { c: aralash([0, 0, 0, 0, 0, 0, 0, 0, 1]).map((g1, j) => ({ g: g1, i: B[j] ?? null })) };
    case 'millioner':
      return { p: 0, yo: {} };
    case 'arqon':
      return { p: 0, rej: s.o?.tel0 ? 'doska' : 'tel', dq: 5 };
    case 'rasm':
      return { r: tasodif(['auditoriya', 'kutubxona', 'imtihon', 'kinozal', 'bosh']), och: [] };
    case 'tergov':
      return { c: B.slice(0, 6).map(i => ({ i })), gum: ['A shaxs', 'B shaxs', 'C shaxs'] };
    case 'omad':
      return { src: 'oyin', ol: 1 };
    case 'bomba':
      return {};
    default:
      return {};
  }
}

/* natijani o'yinga qo'llash */
async function qolla(s, ctx, N) {
  const D = dg(s);
  const k = D.k;
  const o = { ...(D.o || {}) };
  let hd = null;
  switch (D.g) {
    case 'katak': {
      const c = o.c[k.x.c];
      const t = k.nav ?? 0;
      c.o = N.tj[t] > 0 ? t + 1 : -1; // ochildi: jamoa rangi yoki kulrang
      if (k.x.xavf && !N.tj[t]) await ctx.ball({ tm: t, d: -300, kk: 'k' + k.ts });
      o.nav = (t + 1) % jamoaSoni(s);
      o.ne = Date.now() + 30000;
      o.x2 = 0;
      if (s.o?.hodisa && Math.random() < 0.3) hd = tasodif(HODISA)[0];
      break;
    }
    case 'quti':
      o.c[k.x.c].o = N.ok.length ? 1 : -1;
      break;
    case 'millioner': {
      const yut = N.ulush >= 0.5;
      if (yut) o.p = (o.p || 0) + 1;
      else o.p = o.p >= 10 ? 10 : o.p >= 5 ? 5 : 0;
      o.tug = !yut || o.p >= ZINA.length ? (yut ? 'g' : 'x') : 0;
      break;
    }
    case 'arqon': {
      const [a = 0, b = 0] = N.tj;
      const [na = 1, nb = 1] = N.jn;
      const f = a / Math.max(1, na) - b / Math.max(1, nb);
      const oldin = o.p || 0;
      o.p = Math.max(-5, Math.min(5, oldin + (f > 0.05 ? -1 : f < -0.05 ? 1 : 0) * (Math.abs(f) > 0.5 ? 2 : 1)));
      if (o.p !== oldin) chal('arqon');
      o.s = (o.s || 0) + 1;
      if (k.nav != null) o.nav = 1 - k.nav; // doskada jamoalar navbat bilan javob beradi
      // g'olib: arqon chiziqqa yetdi yoki yangi savollar tugadi; vaqt — arqonOyin da
      if (Math.abs(o.p) >= 5 || (o.ys && o.s >= o.ys)) return arqonYakun(s, ctx, o);
      if (s.o?.hodisa && Math.random() < 0.25) hd = tasodif(HODISA)[0];
      break;
    }
    case 'rasm': {
      const yop = [...Array(16).keys()].filter(j => !o.och.includes(j));
      o.och = [...o.och, ...aralash(yop).slice(0, N.ok.length ? Math.max(1, Math.round(N.ulush * 4)) : 0)];
      break;
    }
    case 'tergov':
      o.c[k.x.c].o = N.ok.length ? 1 : -1;
      break;
    case 'bahs':
      break;
  }
  await ctx.dgs({ ...D, o, k: null, ...(hd ? { hd } : {}) });
}

async function arqonYakun(s, ctx, o) {
  const yut = o.p < 0 ? 1 : o.p > 0 ? 2 : 3; // 3 — durang
  if (yut < 3) await ctx.ball({ tm: yut - 1, d: 1000, kk: 'a' + o.te });
  chal('goliblar');
  return ctx.dgs({ ...dg(s), o: { ...o, yut }, k: null });
}

/* ================= O'yinlar ================= */
const OYINLAR = {
  omad: omadOyin,
  gildirak: gildirakOyin,
  katak: katakOyin,
  quti: qutiOyin,
  bahs: bahsOyin,
  millioner: millionerOyin,
  tergov: tergovOyin,
  arqon: arqonOyin,
  bomba: bombaOyin,
  rasm: rasmOyin,
  konvert: konvertOyin,
};

/* ---- g'ildirak chizish (SVG) ---- */
const korilganAylanish = new Map();
function gildirakSvg(items, spin, ranglar) {
  const n = Math.max(1, items.length);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-110 -110 220 220');
  let ich = '';
  items.forEach((t, j) => {
    const a0 = (j / n) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((j + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const katta = a1 - a0 > Math.PI ? 1 : 0;
    const p = n === 1 ? 'M0 -100 A100 100 0 1 1 -0.1 -100Z' : `M0 0 L${100 * Math.cos(a0)} ${100 * Math.sin(a0)} A100 100 0 ${katta} 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)}Z`;
    const am = (a0 + a1) / 2;
    const deg = (am * 180) / Math.PI;
    const matn = String(t).length > 14 ? String(t).slice(0, 13) + '…' : String(t);
    ich += `<path d="${p}" fill="${ranglar[j % ranglar.length]}" stroke="#fff" stroke-width="1.5"/>`;
    ich += `<text x="${62 * Math.cos(am)}" y="${62 * Math.sin(am)}" transform="rotate(${deg} ${62 * Math.cos(am)} ${62 * Math.sin(am)})" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="${n > 16 ? 7 : n > 10 ? 9 : 11}" font-weight="700">${matn.replace(/[<&]/g, '')}</text>`;
  });
  ich += '<circle r="14" fill="#fff"/><circle r="8" fill="#1d1a14"/>';
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = ich;
  g.classList.add('dg-g__ayl');
  svg.append(g);
  // aylanish: tanlangan bo'lak tepadagi ko'rsatkich ostida to'xtaydi
  if (spin) {
    const oxir = 360 * 6 - ((spin.j + 0.5) / n) * 360;
    const yangi = korilganAylanish.get('t') !== spin.t;
    if (yangi) {
      korilganAylanish.set('t', spin.t);
      g.style.transform = 'rotate(0deg)';
      requestAnimationFrame(() => requestAnimationFrame(() => ((g.style.transition = 'transform 4.2s cubic-bezier(.12,.8,.18,1)'), (g.style.transform = `rotate(${oxir}deg)`))));
      chal('baraban');
      setTimeout(() => chal('karta'), 4300);
    } else g.style.transform = `rotate(${oxir}deg)`;
  }
  return h('div.dg-g', svg, h('i.dg-g__kor'));
}
const RANG8 = ['#e5323c', '#1f6fd6', '#d99a00', '#2c9a3e', '#7b3fbf', '#0e8f8f', '#ff8a00', '#c2185b'];

/* B4: Omad g'ildiragi — o'yinchilar, jamoalar yoki o'z ro'yxati */
function omadOyin(s, ctx, o) {
  const D = dg(s);
  const src = o.src || 'oyin';
  const hamma = (src === 'jamoa' ? Array.from({ length: jamoaSoni(s) }, (_, t) => jNom(s, t)) : src === 'royxat' ? o.r || [] : (s.board || []).map(x => x.n));
  const items = o.ol ? navbat(s, hamma) : hamma;
  const tanlandi = o.spin && o.spin.n;
  const aylantir = () => {
    if (!items.length) return;
    const j = Math.floor(Math.random() * items.length);
    ctx.dgs({ ...D, o: { ...o, spin: { t: Date.now(), j, n: items[j], r: items } }, ...(o.ol ? { chiq: chiqdi(s, items[j], hamma) } : {}) });
  };
  const ruy = o.spin?.r || items;
  // tanlangan talabaga (yoki jamoaga) og'zaki savol: doskada chiqadi, ustoz bir bosishda ball qo'yadi
  const savol = i => savolBer({ ...s, dgs: { ...D, o: { ...o, spin: null } } }, ctx, i, { og: 1, pts: 500, ...(src === 'jamoa' ? { nav: o.spin.j } : { x: { kim: o.spin.n } }) });
  return h(
    'div.dg-ikki',
    h('div.dg-chap', gildirakSvg(ruy.length ? ruy : ['—'], o.spin, RANG8), tanlandi ? h('div.dg-goli', { key: o.spin.t }, src === 'oyin' ? avatar(o.spin.n) : null, h('strong', o.spin.n)) : null),
    h(
      'div.dg-ong',
      h(
        'div.dg-segment',
        [
          ['oyin', 'odamlar'],
          ['jamoa', 'kubok'],
          ['royxat', 'qalam'],
        ].map(([k, ik]) => h('button' + (src === k ? '.on' : ''), { type: 'button', 'aria-label': { oyin: 'O‘yinchilar', jamoa: 'Jamoalar', royxat: 'O‘z ro‘yxatim' }[k], onclick: () => ctx.dgs({ ...D, o: { ...o, src: k, spin: null }, chiq: [] }) }, ikon(ik, { o: 22 }))),
      ),
      src === 'royxat' &&
        h('textarea.kiritma', {
          rows: 4,
          placeholder: 'Har qatorda bitta',
          'data-x': 1,
          onchange: e =>
            ctx.dgs({
              ...D,
              o: {
                ...o,
                r: e.target.value
                  .split('\n')
                  .map(x => x.trim())
                  .filter(Boolean)
                  .slice(0, 24),
                spin: null,
              },
            }),
        }, (o.r || []).join('\n')),
      h('label.dg-almash', h('input', { type: 'checkbox', checked: !!o.ol, onchange: e => ctx.dgs({ ...D, o: { ...o, ol: e.target.checked ? 1 : 0 }, chiq: [] }) }), ikon('yop', { o: 16 }), 'Chiqqani qaytmasin'),
      h('button.dg-katta', { type: 'button', onclick: aylantir, disabled: !items.length }, ikon('yangila', { o: 28 }), 'Aylantirish'),
      tanlandi ? h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => savol(bosh(s)[0]), disabled: !bosh(s).length }, ikon('chat', { o: 22 }), 'Savol') : null,
      tanlandi && ogzakiSavol(s) != null ? h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => savol(ogzakiSavol(s)) }, ikon('ustoz', { o: 22 }), 'Og‘zaki savol') : null,
    ),
  );
}

/* B5: Savol g'ildiragi — tanlangan savol hammaga (telefon) yoki og'zaki (g'ildirak tanlagan o'quvchi) */
function gildirakOyin(s, ctx, o) {
  const D = dg(s);
  const B = bosh(s).slice(0, 16);
  const yoz = B.map(i => String(i + 1));
  const aylantir = () => {
    if (!B.length) return;
    const j = Math.floor(Math.random() * B.length);
    ctx.dgs({ ...D, o: { ...o, spin: { t: Date.now(), j, i: B[j], ruy: B } } });
  };
  const ruy = o.spin?.ruy ? o.spin.ruy.map(i => String(i + 1)) : yoz;
  const i = o.spin?.i;
  const ogzaki = async () => {
    const L = (s.board || []).map(x => x.n);
    const kim = tasodif(navbat(s));
    await savolBer({ ...s, dgs: { ...D, o: { ...o, spin: null }, ...(kim ? { chiq: chiqdi(s, kim, L) } : {}) } }, ctx, i, { og: 1, pts: 500, x: kim ? { kim } : {} });
  };
  return h(
    'div.dg-ikki',
    h('div.dg-chap', gildirakSvg(ruy.length ? ruy : ['—'], o.spin, RANG8)),
    h(
      'div.dg-ong',
      h('button.dg-katta', { type: 'button', onclick: aylantir, disabled: !B.length }, ikon('yangila', { o: 28 }), 'Aylantirish'),
      i != null
        ? h(
            'div.dg-tanlov',
            h('div.dg-savol-n', '№', String(i + 1)),
            s.o?.tel0 ? null : h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => savolBer(s, ctx, i) }, ikon('odamlar', { o: 24 }), 'Hammaga'),
            h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: ogzaki }, ikon('ustoz', { o: 24 }), 'Bir talabaga'),
          )
        : null,
    ),
  );
}

/* B6: 12 katak — jamoa navbat bilan katak tanlaydi, a'zolar telefonda javob beradi; Xavfli va Almashtir kartalari */
function katakOyin(s, ctx, o) {
  const D = dg(s);
  const tanla = async (c, j) => {
    if (c.o) return;
    chal('karta');
    if (c.v === 'a') {
      // Almashtir: navbatdagi jamoa yetakchi bilan ball almashadi
      const B = jamoaBallari(s);
      const yet = B.indexOf(Math.max(...B));
      const d = B[yet] - B[o.nav];
      if (yet !== o.nav && d) (await ctx.ball({ tm: o.nav, d }), await ctx.ball({ tm: yet, d: -d }));
      const c2 = o.c.map((x, k) => (k === j ? { ...x, o: o.nav + 1 } : x));
      return ctx.dgs({ ...D, o: { ...o, c: c2, nav: (o.nav + 1) % jamoaSoni(s), ne: Date.now() + 30000 } });
    }
    if (c.i == null) return;
    const pts = (c.v === 'x' ? 600 : c.v) * (o.x2 ? 2 : 1);
    savolBer(s, ctx, c.i, { pts, nav: s.o?.jam ? o.nav : null, x: { c: j, xavf: c.v === 'x' ? 1 : 0 } });
  };
  return h(
    'div.dg-katak',
    o.c.map((c, j) =>
      h(
        'button.dg-k',
        {
          type: 'button',
          disabled: !!c.o,
          class: c.o > 0 ? 'ochiq' : c.o < 0 ? 'bosh' : '',
          style: { '--j': c.o > 0 ? jRang(c.o - 1) : '', '--d': String(j) },
          onclick: () => tanla(c, j),
          'aria-label': 'Katak ' + (j + 1),
        },
        h('span.dg-k__old', String(j + 1)),
        h('span.dg-k__orqa', c.v === 'x' ? ikon('olov', { o: 36 }) : c.v === 'a' ? ikon('yangila', { o: 36 }) : String(c.v)),
      ),
    ),
    o.x2 ? h('div.dg-x2', '×2') : null,
  );
}

/* B7: Sirli quti — quti animatsiya bilan ochiladi, ichida kazus; oltin quti ×2 */
function qutiOyin(s, ctx, o) {
  return h(
    'div.dg-qutilar',
    o.c.map((c, j) =>
      h(
        'button.dg-quti',
        {
          type: 'button',
          disabled: !!c.o || c.i == null,
          class: (c.o ? 'ochiq ' : '') + (c.o && c.g ? 'oltin' : ''),
          style: { '--d': String(j) },
          onclick: () => (chal('ochil'), savolBer(s, ctx, c.i, { pts: c.g ? 2000 : 1000, x: { c: j } })),
          'aria-label': 'Quti ' + (j + 1),
        },
        h('i.dg-quti__qopqoq'),
        h('i.dg-quti__tana', h('b', c.o ? (c.g ? '×2' : c.o > 0 ? '✓' : '✗') : String(j + 1))),
      ),
    ),
  );
}

/* B8: Bahs — ovoz, bahs taymeri, qayta ovoz, fikr siljishi */
function bahsOyin(s, ctx, o) {
  const D = dg(s);
  const VAR = ['Roziman', 'Betaraf', 'Qarshiman'];
  const qadam = o.q || 0;
  const tel0 = !!s.o?.tel0;
  const ovozBer = async (o2 = o) => {
    if (tel0) return ctx.dgs({ ...D, o: { ...o2, q: qadam === 0 ? 1 : 3 } });
    const r = await ctx.add({ tur: 'so', q: o2.t, o: VAR });
    if (!r.n) return;
    const i = r.n - 1;
    const yangi = { ...o2, q: qadam === 0 ? 1 : 3, ...(qadam === 0 ? { i1: i } : { i2: i }) };
    await ctx.dgs({ ...D, o: yangi });
    await ctx.pick(i);
  };
  const yoz = (k, d) => ctx.dgs({ ...D, o: { ...o, [k]: d, ...(k === 'd1' ? { q: 2, te: Date.now() + (o.bt || 120) * 1000 } : { q: 4 }) } });
  const olib = async (k, i) => {
    const r = await ctx.tarqat(i);
    if (r.dd?.o) yoz(k, r.dd.o);
  };
  if (s.ph === 'dg' && !tel0) {
    if (qadam === 1 && !o.d1) queueMicrotask(() => olib('d1', o.i1));
    if (qadam === 3 && !o.d2) queueMicrotask(() => olib('d2', o.i2));
  }
  const ust = (d = [], d0) => {
    const jami = d.reduce((a, x) => a + x, 0) || 1;
    return h(
      'div.dg-bahs__ust',
      VAR.map((v, j) => {
        const f = (d[j] || 0) / jami;
        const f0 = d0 ? (d0[j] || 0) / (d0.reduce((a, x) => a + x, 0) || 1) : null;
        const sil = f0 == null ? null : Math.round((f - f0) * 100);
        return h('div.dg-bahs__q', { class: 'o-k' + [3, 2, 0][j] }, h('i', { style: { '--f': f.toFixed(3) } }), h('b', Math.round(f * 100) + '%'), h('span', v), sil ? h('em', { class: sil > 0 ? 'up' : 'down' }, (sil > 0 ? '▲ +' : '▼ ') + sil) : null);
      }),
    );
  };
  return h(
    'div.dg-bahs',
    qadam === 0
      ? h(
          'form.dg-bahs__yoz',
          {
            onsubmit: e => {
              e.preventDefault();
              const t = e.target.t.value.trim();
              if (t.length >= 3) ovozBer({ ...o, t, bt: +e.target.bt.value });
            },
          },
          h('textarea.kiritma.dg-bahs__t', { name: 't', rows: 3, maxlength: 200, required: true, placeholder: 'Bahsli fikr: «O‘lim jazosi qaytarilishi kerak»' }),
          h('label.dg-qator', ikon('soat', { o: 18 }), h('select.kiritma', { name: 'bt' }, [60, 120, 180, 300].map(t => h('option', { value: t, selected: t === 120 }, t / 60 + ' daqiqa')))),
          h('button.dg-katta', { type: 'submit' }, ikon('chat', { o: 24 }), 'Ovozga qo‘yish'),
        )
      : h(
          'div.dg-bahs__ich',
          h('p.dg-bahs__fikr', '«', o.t, '»'),
          qadam === 2
            ? [ust(o.d1), h('div.dg-bahs__soat', bahsSoat(o.te, ctx)), h('button.dg-katta', { type: 'button', onclick: () => ovozBer() }, ikon('yangila', { o: 24 }), 'Qayta ovoz')]
            : qadam >= 4
              ? [ust(o.d2, o.d1), h('button.dg-katta', { type: 'button', onclick: () => ctx.dgs({ ...D, o: {} }) }, ikon('plus', { o: 22 }), 'Yangi bahs')]
              : tel0
                ? qolSanash(VAR, d => yoz(qadam === 1 ? 'd1' : 'd2', d))
                : h('div.dg-kut', ikon('soat', { o: 40 })),
        ),
  );
}
function bahsSoat(te, ctx) {
  const el = h('strong');
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    if (ctx.pauza()) return;
    const q = Math.max(0, Math.ceil((te - Date.now()) / 1000));
    el.textContent = Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0');
    el.classList.toggle('oz', q <= 10);
    if (q === 0) (clearInterval(t), chal('tiktak'));
  }, 250);
  return el;
}

/* B9: Millioner sinf bilan — zinapoya, sinf telefonda ovoz beradi; yordamlar: 50/50, sinfdan so'rash, ustoz maslahati */
const ZINA = [100, 200, 300, 500, 1000, 2000, 3000, 4000, 5000, 5000, 5000, 5000];
const ZINA_NOM = ['100', '200', '300', '500', '1 000', '2 000', '4 000', '8 000', '16 000', '64 000', '250 000', '1 000 000'];
function millionerOyin(s, ctx, o) {
  const D = dg(s);
  const B = bosh(s);
  return h(
    'div.dg-ikki',
    h(
      'div.dg-chap.dg-mil',
      o.tug === 'g' ? [konfetti(), h('h2.dg-mil__nat', ikon('kubok', { o: 48 }), 'Sinf — millioner!')] : o.tug === 'x' ? h('h2.dg-mil__nat', ZINA_NOM[(o.p || 0) - 1] ? 'Sinf yutug‘i: ' + ZINA_NOM[o.p - 1] : 'Afsus!') : null,
      !o.tug && B.length ? h('button.dg-katta', { type: 'button', onclick: () => savolBer(s, ctx, B[0], { pts: ZINA[o.p || 0] }) }, ikon('strelka', { o: 28 }), ZINA_NOM[o.p || 0]) : null,
      o.tug ? h('button.dg-katta', { type: 'button', onclick: () => ctx.dgs({ ...D, o: { p: 0, yo: {} } }) }, ikon('yangila', { o: 24 }), 'Qaytadan') : null,
      h('div.dg-yordam', millionerYordam(o, true)),
    ),
    h(
      'ol.dg-zina',
      [...ZINA_NOM.keys()].reverse().map(j => h('li', { class: (j === (o.p || 0) ? 'hozir ' : '') + (j < (o.p || 0) ? 'otdi ' : '') + (j === 4 || j === 9 ? 'xavfsiz' : '') }, h('span', String(j + 1)), h('b', ZINA_NOM[j]))),
    ),
  );
}
const millionerYordam = (o, faqatKor) => [
  ['ff', '50:50'],
  ['so', 'odamlar'],
  ['us', 'ustoz'],
].map(([k, ik]) => h('span.dg-yo' + (o.yo?.[k] ? '.ishl' : ''), { title: { ff: '50/50', so: 'Sinfdan so‘rash', us: 'Ustoz maslahati' }[k] }, k === 'ff' ? h('b', '50:50') : ikon(ik, { o: 22 })));

/** Savol paytida doska o'yini qo'shimchasi (millioner yordamlari, katak qiymati). Doska q/rev ekraniga qo'shiladi. */
export function dgQoshimcha(s, ctx) {
  const D = dg(s);
  if (!D.g || (s.ph !== 'q' && s.ph !== 'rev')) return null;
  const O = DOSKA_OYIN[D.g];
  const nav = s.nav ?? D.k?.nav;
  const belgi = h('div.dg-belgi', { style: { '--r': O.rang } }, ikon(O.ik, { o: 18 }), O.nom, nav != null ? h('span.dg-belgi__j', { style: { background: jRang(nav) } }, jNom(s, nav)) : null);
  if (s.ph === 'rev') return belgi;
  if (D.g === 'millioner') {
    const o = D.o || {};
    const ishlat = async (k, f) => {
      if (o.yo?.[k]) return;
      await ctx.dgs({ ...D, o: { ...o, yo: { ...(o.yo || {}), [k]: 1 } } });
      f?.();
    };
    return h(
      'div.dg-yordam.dg-yordam--savol',
      belgi,
      h('button.dg-yo' + (o.yo?.ff ? '.ishl' : ''), { type: 'button', disabled: !!o.yo?.ff, onclick: () => ishlat('ff', () => ctx.cut()) }, h('b', '50:50')),
      h('button.dg-yo' + (o.yo?.so ? '.ishl' : ''), { type: 'button', disabled: !!o.yo?.so, 'aria-label': 'Sinfdan so‘rash', onclick: () => ishlat('so', () => sinfdanSorash(ctx)) }, ikon('odamlar', { o: 22 })),
      h('button.dg-yo' + (o.yo?.us ? '.ishl' : ''), { type: 'button', disabled: !!o.yo?.us, 'aria-label': 'Ustoz maslahati', onclick: () => ishlat('us', () => chal('karta')) }, ikon('ustoz', { o: 22 })),
      o.yo?.us ? h('span.dg-maslahat', ikon('uchqun', { o: 18 })) : null,
    );
  }
  return belgi;
}
async function sinfdanSorash(ctx) {
  const r = await ctx.tarqat();
  const d = r.dist || [];
  const jami = d.reduce((a, x) => a + x, 0) || 1;
  const el = h('div.dg-sorov', h('div', d.map((v, j) => h('div.dg-sorov__u', { class: 'o-k' + (j % 4) }, h('i', { style: { '--f': (v / jami).toFixed(3) } }), h('b', Math.round((v / jami) * 100) + '%'), shakl(j)))), h('button.dg-x', { type: 'button', 'aria-label': 'Yopish', onclick: () => el.remove() }, ikon('yop', { o: 20 })));
  ctx.ildiz().append(el);
  setTimeout(() => el.remove(), 12000);
}

/* B10: Tergov — dalillar taxtasi: har to'g'ri javob dalilni ochadi; oxirida gumondor ovozi */
function tergovOyin(s, ctx, o) {
  const D = dg(s);
  const ochiq = o.c.filter(c => c.o > 0).length;
  const ovoz = async () => {
    if (s.o?.tel0) return ctx.dgs({ ...D, o: { ...o, sana: 1, ay: null } });
    const r = await ctx.add({ tur: 'so', q: 'Kim aybdor?', o: o.gum });
    if (!r.n) return;
    await ctx.dgs({ ...D, o: { ...o, ov: r.n - 1, ay: null } });
    await ctx.pick(r.n - 1);
  };
  // ovozdan qaytilganda natija taxtada qoladi
  if (s.ph === 'dg' && o.ov != null && !o.ay) queueMicrotask(() => ctx.tarqat(o.ov).then(r => r.dd?.o && ctx.dgs({ ...D, o: { ...o, ay: r.dd.o } })));
  const eng = o.ay ? Math.max(...o.ay) : 0;
  return h(
    'div.dg-ikki',
    h(
      'div.dg-chap.dg-tergov',
      o.c.map((c, j) =>
        h(
          'button.dg-dalil',
          { type: 'button', disabled: !!c.o || c.i == null, class: c.o > 0 ? 'ochiq' : c.o < 0 ? 'yopiq' : '', style: { '--d': String(j), '--r': ((j * 37) % 9) - 4 + 'deg' }, onclick: () => savolBer(s, ctx, c.i, { pts: 800, x: { c: j } }) },
          h('i.dg-igna'),
          c.o > 0 ? dalilMatn(ctx, c.i) : h('b', c.o < 0 ? '?' : 'Dalil ' + (j + 1)),
        ),
      ),
    ),
    h(
      'div.dg-ong',
      h('div.dg-hisob', ikon('qidiruv', { o: 22 }), h('b', ochiq + ' / ' + o.c.length)),
      o.sana
        ? qolSanash(o.gum, d => ctx.dgs({ ...D, o: { ...o, sana: 0, ay: d } }))
        : [
            h('textarea.kiritma', { rows: 3, 'aria-label': 'Gumondorlar', onchange: e => ctx.dgs({ ...D, o: { ...o, gum: e.target.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 4) } }) }, o.gum.join('\n')),
            h('button.dg-katta', { type: 'button', onclick: ovoz, disabled: o.gum.length < 2 }, ikon('odamlar', { o: 24 }), 'Kim aybdor?'),
          ],
      o.ay ? h('ol.dg-aybdor', o.gum.map((g, j) => h('li', { class: eng && o.ay[j] === eng ? 'eng' : '' }, h('span', g), h('b', String(o.ay[j] || 0))))) : null,
    ),
  );
}
const dalilKesh = new Map();
function dalilMatn(ctx, i) {
  const el = h('b', '…');
  const qoy = q => (el.textContent = q ? (q.o ? q.o[q.c] : q.w || q.q) : '✓');
  if (dalilKesh.has(i)) qoy(dalilKesh.get(i));
  else
    api('web.live.cfg', { token: S.token, stok: S.stok, code: ctx.kod, qq: i }).then(r => {
      if (r.q1) dalilKesh.set(i, r.q1);
      qoy(r.q1);
    });
  return el;
}

/* B12: Arqon tortish — 2 jamoa; har savolda ko'proq to'g'ri topgan jamoa arqonni o'ziga tortadi */
function arqonOyin(s, ctx, o) {
  const D = dg(s);
  const B = bosh(s);
  const pl = s.board || [];
  const tomon = t => pl.filter(x => jamoaOf(s, x) === t).slice(0, 8);
  const p = o.p || 0;
  const doska = s.o?.tel0 || o.rej === 'doska';
  const jamoaNom = t => h('span.dg-arqon__j', { style: { '--j': jRang(t) } }, jNom(s, t), h('b', String(pl.filter(x => jamoaOf(s, x) === t).length)));
  // boshlashdan oldin: rejim (telefonda yoki doskada) va vaqt
  if (!o.te && s.ph === 'dg')
    return h(
      'div.dg-arqon.dg-arqon--bosh',
      s.o?.tel0
        ? null
        : h(
            'div.dg-segment',
            [
              ['tel', 'qr', 'Telefonda'],
              ['doska', 'monitor', 'Doskada'],
            ].map(([k, ik, nom]) => h('button' + ((o.rej || 'tel') === k ? '.on' : ''), { type: 'button', onclick: () => ctx.dgs({ ...D, o: { ...o, rej: k } }) }, ikon(ik, { o: 24 }), nom)),
          ),
      h('div.dg-segment', [3, 5, 10].map(d => h('button' + ((o.dq || 5) === d ? '.on' : ''), { type: 'button', onclick: () => ctx.dgs({ ...D, o: { ...o, dq: d } }) }, d + ' daqiqa'))),
      h('div.dg-arqon__past', jamoaNom(0), h('span', '—'), jamoaNom(1)),
      h('button.dg-katta', { type: 'button', disabled: !B.length, onclick: () => ctx.dgs({ ...D, o: { ...o, p: 0, s: 0, yut: 0, te: Date.now() + (o.dq || 5) * 60000, ys: Math.min(D.sn || 99, yangilari(s).length) } }) }, ikon('strelka', { o: 26 }), 'Boshlash'),
    );
  const tugat = () => {
    if (s.ph !== 'dg' || o.yut || D.k || ctx.pauza() || Date.now() < o.te || arqonTugadi === o.te) return;
    arqonTugadi = o.te;
    arqonYakun(s, ctx, o);
  };
  if (!o.yut) queueMicrotask(tugat);
  return h(
    'div.dg-arqon',
    { style: { '--p': String(p) } },
    o.yut === 3
      ? h('h2.dg-arqon__yut', 'Durang')
      : o.yut
        ? [konfetti(60), h('h2.dg-arqon__yut', { style: { color: jRang(o.yut - 1) } }, ikon('kubok', { o: 44 }), jNom(s, o.yut - 1))]
        : h('div.dg-arqon__soat', arqonSoat(o.te, ctx, tugat)),
    h(
      'div.dg-arqon__maydon',
      h('i.dg-arqon__chiziq'),
      h('i.dg-arqon__chiziq.dg-arqon__chiziq--l', { style: { '--j': jRang(0) } }),
      h('i.dg-arqon__chiziq.dg-arqon__chiziq--r', { style: { '--j': jRang(1) } }),
      h('div.dg-arqon__ip', h('div.dg-arqon__l', tomon(0).map(x => avatar(x.n))), h('i.dg-arqon__bayroq'), h('div.dg-arqon__r', tomon(1).map(x => avatar(x.n)))),
    ),
    h(
      'div.dg-arqon__past',
      jamoaNom(0),
      o.yut ? h('button.dg-katta', { type: 'button', onclick: () => ctx.dgs({ ...D, o: { ...boshlang('arqon', s), rej: o.rej, dq: o.dq } }) }, ikon('yangila', { o: 24 }), 'Qaytadan') : h('button.dg-katta', { type: 'button', disabled: !B.length, onclick: () => savolBer(s, ctx, B[0], { pts: 300, ...(doska ? { og: 1, nav: o.nav || 0 } : {}) }) }, ikon('strelka', { o: 26 }), 'Tort!'),
      jamoaNom(1),
    ),
  );
}

function arqonSoat(te, ctx, tugat) {
  const el = h('strong');
  const yoz = () => {
    const q = Math.max(0, Math.ceil((te - Date.now()) / 1000));
    el.textContent = Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0');
    el.classList.toggle('oz', q <= 10);
    if (!q) tugat();
  };
  yoz();
  const t = setInterval(() => (!el.isConnected ? clearInterval(t) : ctx.pauza() || yoz()), 500);
  return el;
}

/* B12: Qaynoq bomba — og'zaki savol; to'g'ri javob bergan bombani keyingisiga uzatadi; portlasa −200 */
function bombaOyin(s, ctx, o) {
  const D = dg(s);
  const pl = (s.board || []).map(x => x.n);
  const boshla = () => {
    const B = bosh(s);
    ctx.dgs({ ...D, o: { h: tasodif(navbat(s)), end: Date.now() + (20 + Math.random() * 40) * 1000, q: B.length ? tasodif(B) : null, bum: 0 } });
  };
  const uzat = async ok => {
    if (ok) await ctx.ball({ n: o.h, d: 100 });
    const B = bosh(s).filter(i => i !== o.q);
    ctx.dgs({ ...D, ou: [...(D.ou || []), o.q].slice(-80), o: { ...o, h: ok ? tasodif(pl.filter(n => n !== o.h)) || o.h : o.h, q: B.length ? tasodif(B) : null } });
  };
  const el = h(
    'div.dg-bomba' + (o.bum ? '.bum' : ''),
    o.h ? h('div.dg-bomba__kim', avatar(o.h), h('strong', o.h)) : null,
    h('div.dg-bomba__b', h('i.dg-bomba__pilik'), ikon('olov', { o: 64 })),
    o.h && !o.bum && o.q != null ? h('div.dg-bomba__q', savolKarta(ctx, o.q, uzat, baho(uzat))) : null,
    !o.h || o.bum ? h('button.dg-katta', { type: 'button', onclick: boshla, disabled: !pl.length }, ikon('olov', { o: 26 }), o.bum ? 'Yana' : 'Boshlash') : null,
  );
  if (o.h && !o.bum) {
    const t = setInterval(() => {
      if (!el.isConnected) return clearInterval(t);
      if (ctx.pauza()) return;
      const q = o.end - Date.now();
      el.style.setProperty('--tez', Math.max(0.15, Math.min(1, q / 30000)).toFixed(2));
      if (q <= 0) {
        clearInterval(t);
        chal('portlash');
        const D2 = dg(s);
        if (D2.o?.end === o.end && !D2.o.bum) ctx.ball({ n: o.h, d: -200, kk: 'b' + o.end }).then(() => ctx.dgs({ ...D2, o: { ...o, bum: 1 } }));
      } else if (q % 1000 < 260) chal('tiktak');
    }, 250);
  }
  return el;
}
const savolKesh = new Map();
/** Doskadagi savol. 15.12 (Sultan): variantni talabaning o'zi bosadi — to'g'ri yoki xato avtomatik aniqlanadi (`javob(ok)`), ustoz bosmaydi.
    Variantsiz (og'zaki) savolda `qolda` tugmalari chiqadi. */
function savolKarta(ctx, i, javob, qolda) {
  const el = h('div.dg-ogz');
  let tanlandi = null;
  const bos = (q, j) => {
    if (tanlandi != null || ctx.pauza()) return;
    tanlandi = j;
    const ok = j === q.c;
    chal(ok ? 'ochil' : 'xato');
    chiz(q, 1);
    setTimeout(() => el.isConnected && javob(ok ? 1 : 0), 2600); // to'g'ri javob va modda o'qilsin
  };
  const chiz = (q, ochiq) =>
    mount(
      el,
      h('p.dg-ogz__q', q.q),
      q.o ? h('div.dg-ogz__v', q.o.map((v, j) => h('button', { type: 'button', disabled: !!ochiq, class: 'o-k' + (j % 4) + (ochiq ? (j === q.c ? ' togri' : j === tanlandi ? ' xato' : ' xira') : ''), onclick: () => bos(q, j) }, shakl(j), v))) : null,
      q.o ? null : qolda,
      ochiq || q.o || (!q.e && !q.e && !q.w && q.v == null) ? null : h('button.dg-ochish', { type: 'button', onclick: () => chiz(q, 1) }, ikon('tasdiq', { o: 18 }), 'Javob'),
      ochiq && !q.o && (q.w || q.v != null) ? h('b.dg-ogz__w', q.w || String(q.v)) : null,
      ochiq && q.e ? h('p.dg-ogz__e', q.e) : null,
    );
  // sekin internet: savol kelmasa 2 soniyadan keyin qayta so'raladi
  const ol = async () => {
    const r = await api('web.live.cfg', { token: S.token, stok: S.stok, code: ctx.kod, qq: i });
    if (r.q1) return savolKesh.set(i, r.q1), chiz(r.q1, 0);
    setTimeout(() => el.isConnected && ol(), 2000);
  };
  savolKesh.has(i) ? chiz(savolKesh.get(i), 0) : ol();
  return el;
}

/* B12: Rasm ochish — rasm 16 bo'lak bilan yopiq; sinf qancha ko'p to'g'ri topsa, shuncha bo'lak ochiladi */
function rasmOyin(s, ctx, o) {
  const D = dg(s);
  const B = bosh(s);
  const och = new Set(o.och || []);
  return h(
    'div.dg-ikki',
    h('div.dg-chap', h('div.dg-rasm', { style: { backgroundImage: `url(/rasm/kampus/${o.r}.webp)` } }, [...Array(16).keys()].map(j => h('i', { class: och.has(j) ? 'och' : '', style: { '--d': String(j) } }, och.has(j) ? '' : String(j + 1))))),
    h(
      'div.dg-ong',
      h('div.dg-hisob', ikon('oyna', { o: 22 }), h('b', och.size + ' / 16')),
      h('button.dg-katta', { type: 'button', disabled: !B.length || och.size >= 16, onclick: () => savolBer(s, ctx, B[0], { pts: 500 }) }, ikon('strelka', { o: 26 }), 'Savol'),
      h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => ctx.dgs({ ...D, o: { ...o, och: [...Array(16).keys()] } }) }, ikon('oyna', { o: 22 }), 'Hammasi'),
      h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => ctx.dgs({ ...D, o: boshlang('rasm', s) }) }, ikon('yangila', { o: 22 }), 'Boshqa rasm'),
    ),
  );
}

/* B11: Muhrlangan konvert — istalgan o'yinga qo'shimcha: bashorat hozir, ochish dars oxirida */
function konvertOyin(s, ctx, o) {
  const D = dg(s);
  const kv = D.kv;
  const ochish = async () => {
    const r = kv.y ? { dd: { o: kv.y } } : await ctx.tarqat(kv.i);
    chal('muhr');
    ctx.dgs({ ...D, kv: { ...kv, d: r.dd?.o || [] } });
  };
  if (!kv)
    return h(
      'form.dg-konvert__yoz',
      {
        onsubmit: async e => {
          e.preventDefault();
          const q = e.target.q.value.trim();
          const var_ = e.target.v.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 6);
          if (q.length < 3 || var_.length < 2) return;
          if (s.o?.tel0) return ctx.dgs({ ...D, kv: { q, o: var_, sana: 1 } });
          const r = await ctx.add({ tur: 'so', q, o: var_ });
          if (!r.n) return;
          await ctx.dgs({ ...D, kv: { i: r.n - 1, q, o: var_ } });
          await ctx.pick(r.n - 1);
        },
      },
      h('div.dg-konvert', h('i.dg-konvert__muhr')),
      h('input.kiritma', { name: 'q', required: true, placeholder: 'Bashorat: «Qaysi jamoa yutadi?»' }),
      h('textarea.kiritma', { name: 'v', rows: 4 }, Array.from({ length: jamoaSoni(s) }, (_, t) => jNom(s, t)).join('\n')),
      h('button.dg-katta', { type: 'submit' }, ikon('maqola', { o: 24 }), 'Muhrlash'),
    );
  if (kv.sana) return h('div.dg-konvert__ich', h('p.dg-bahs__fikr', kv.q), qolSanash(kv.o, d => ctx.dgs({ ...D, kv: { ...kv, sana: 0, y: d } })));
  const d = kv.d;
  const jami = (d || []).reduce((a, x) => a + x, 0) || 1;
  return h(
    'div.dg-konvert__ich',
    h('div.dg-konvert' + (d ? '.ochiq' : ''), h('i.dg-konvert__muhr'), h('p', kv.q)),
    d ? h('div.dg-bahs__ust', kv.o.map((v, j) => h('div.dg-bahs__q', { class: 'o-k' + (j % 4) }, h('i', { style: { '--f': ((d[j] || 0) / jami).toFixed(3) } }), h('b', Math.round(((d[j] || 0) / jami) * 100) + '%'), h('span', v)))) : h('button.dg-katta', { type: 'button', onclick: ochish }, ikon('maqola', { o: 24 }), 'Konvertni ochish'),
    d ? h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => ctx.dgs({ ...D, kv: null }) }, ikon('plus', { o: 22 }), 'Yangi konvert') : null,
  );
}

// ikki marta tez bosilsa ball ikki marta yozilmasin
const birMarta = f => e => {
  for (const b of e.currentTarget.parentNode.children) b.disabled = true;
  f();
};
const baho = f => h('div.dg-tanlov', h('button.dg-katta.dg-ok', { type: 'button', onclick: birMarta(() => f(1)), 'aria-label': 'To‘g‘ri' }, '✓'), h('button.dg-katta.dg-no', { type: 'button', onclick: birMarta(() => f(0)), 'aria-label': 'Noto‘g‘ri' }, '✗'));
/* B21 + B5: og'zaki savol oynasi — doskada savol, ustoz ✓/✗ belgilaydi */
function ogzaki(s, ctx) {
  const D = dg(s);
  const k = D.k;
  const kim = k.x?.kim;
  const t = k.nav ?? (s.o?.jam ? D.o?.nav : null);
  const yakun = async ok => {
    const pts = k.pts || 500;
    if (ok) await (kim ? ctx.ball({ n: kim, d: pts }) : t != null ? ctx.ball({ tm: t, d: pts }) : Promise.resolve());
    // o'yin natijasi: og'zaki — butun sinf/jamoa natijasi sifatida
    const N = { ok: ok ? [{}] : [], n: 1, tj: Array.from({ length: jamoaSoni(s) }, (_, j) => (ok && j === (t ?? 0) ? 1 : 0)), jn: Array.from({ length: jamoaSoni(s) }, () => (D.g === 'arqon' ? 2 : 1)), ulush: ok ? 1 : 0 };
    halQilingan = D.g + k.ts;
    await qolla({ ...s, dgs: { ...D, k: { ...k, og: 0 } } }, ctx, N);
  };
  return h(
    'div.dg-oyna',
    h(
      'div.dg-oyna__ich',
      kim ? h('div.dg-bomba__kim', avatar(kim), h('strong', kim)) : t != null ? h('div.dg-jamoa.on', { style: { '--j': jRang(t) } }, h('strong', jNom(s, t))) : null,
      savolKarta(ctx, k.i, yakun, baho(yakun)),
    ),
  );
}

/* B20: hodisa kartasi — ag'dariladi, ustoz bosganda qo'llanadi */
function hodisaKarta(s, ctx) {
  const D = dg(s);
  const [k, nom, iz, ik] = HODISA.find(x => x[0] === D.hd) || HODISA[0];
  const qolla2 = async () => {
    const o = { ...(D.o || {}) };
    const n = jamoaSoni(s);
    const nav = o.nav ?? 0;
    if (k === 'x2') o.x2 = 1;
    if (k === 'bonus') await ctx.ball({ tm: nav, d: 300 });
    if (k === 'otkaz') o.nav = (nav + 1) % n;
    if (k === 'hamma') for (let t = 0; t < n; t++) await ctx.ball({ tm: t, d: 100 });
    if (k === 'almash') {
      const B = jamoaBallari(s);
      const yet = B.indexOf(Math.max(...B));
      const d = B[yet] - B[nav];
      if (yet !== nav && d) (await ctx.ball({ tm: nav, d }), await ctx.ball({ tm: yet, d: -d }));
    }
    ctx.dgs({ ...D, o, hd: null });
  };
  return h('div.dg-oyna', h('button.dg-hodisa', { type: 'button', onclick: qolla2 }, h('i', ikon(ik, { o: 56 })), h('b', nom), h('small', iz)));
}

export { avatarRang };
