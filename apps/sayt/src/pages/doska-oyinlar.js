// B-tur (14.12): «Dars doskasi» — elektron doskada sinf bilan birga o'ynaladigan o'yinlar, bitta PIN ichida.
// Holat serverda (R.dgs, web.live.cfg) — doska ham, ustoz telefoni (pult) ham bir xil ko'rinadi va boshqaradi.
// Savol telefonlarga web.live.pick bilan ketadi (yoki «Faqat doska»da og'zaki); natija ball o'zgarishidan hisoblanadi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { ikon } from '../ui/ikon.js';
import { chal } from '../core/ovoz.js';
import { shakl } from '../oyin/mexanika.js';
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
const jNom = (s, t) => s.dgs?.jn?.[t] || JAMOA[t % 4][0];
const jRang = t => JAMOA[t % 4][1];
export function jamoaBallari(s) {
  const n = jamoaSoni(s);
  const b = Array.from({ length: n }, (_, t) => s.tp?.[t] || 0);
  for (const x of s.board || []) b[jamoaOf(s, x)] += x.s || 0;
  return b;
}
const bosh = s => [...Array(s.n).keys()].filter(i => !(s.used || []).includes(i) && !(s.dgs?.ou || []).includes(i));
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
  omad: { nom: 'Omad g‘ildiragi', ik: 'yangila', rang: '#ff8a00', rasm: 'race' },
  gildirak: { nom: 'Savol g‘ildiragi', ik: 'qr', rang: '#e5323c', rasm: 'quiz' },
  katak: { nom: '12 katak', ik: 'grafik', rang: '#1f6fd6', rasm: 'tas', jamoa: 1 },
  quti: { nom: 'Sirli quti', ik: 'qulf', rang: '#7b3fbf', rasm: 'gold' },
  bahs: { nom: 'Bahs', ik: 'chat', rang: '#0e8f8f', rasm: 'court' },
  millioner: { nom: 'Millioner', ik: 'tanga', rang: '#d99a00', rasm: 'mill' },
  tergov: { nom: 'Tergov', ik: 'qidiruv', rang: '#52202a', rasm: 'dalil', jamoa: 1 },
  arqon: { nom: 'Arqon tortish', ik: 'odamlar', rang: '#2c9a3e', rasm: 'tower', jamoa: 1 },
  bomba: { nom: 'Qaynoq bomba', ik: 'olov', rang: '#ff3d3d', rasm: 'mole' },
  rasm: { nom: 'Rasm ochish', ik: 'oyna', rang: '#3d7bff', rasm: 'maze' },
  konvert: { nom: 'Muhrlangan konvert', ik: 'maqola', rang: '#8a5a2b', rasm: 'norma' },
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
const dg = s => s.dgs || {};
// Savol berish: telefonlarga (pick) yoki «Faqat doska»da og'zaki oyna
async function savolBer(s, ctx, i, { pts, nav, x } = {}) {
  const D = dg(s);
  const s0 = Object.fromEntries((s.board || []).map(p => [p.n, p.s || 0]));
  const k = { i, pts: pts ?? null, nav: nav ?? null, x: x || {}, ts: Date.now(), s0 };
  if (s.o?.tel0) {
    await ctx.dgs({ ...D, k: { ...k, og: 1 }, ou: [...(D.ou || []), i] });
    return;
  }
  // avval savol ochiladi, keyin holat yoziladi: aks holda markaz «natija»ni savol ochilmasdan hisoblab yuborardi
  halQilingan = D.g + k.ts;
  await ctx.pick(i, { ...(pts != null ? { pts } : {}), ...(nav != null ? { nav } : {}) });
  await ctx.dgs({ ...D, k: { ...k, q: 1 } });
  halQilingan = '';
}
// Natija: kim to'g'ri topdi (ball o'sgan), jamoalar bo'yicha
function natija(s, k) {
  const ok = (s.board || []).filter(p => (p.s || 0) > (k.s0?.[p.n] ?? p.s ?? 0));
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
  // savoldan qaytdik — natijani o'yinga qo'llaymiz
  if (D.k?.q && !D.k.og && O) {
    const kalit = D.g + D.k.ts;
    if (halQilingan !== kalit) {
      halQilingan = kalit;
      queueMicrotask(() => qolla(s, ctx, natija(s, D.k)));
    }
  }
  // Y3/Y7 (15.12): bitta tartib — tepada (faqat o'yin ichida) orqaga + nom, o'rtada o'yin, pastda keng jamoa tablosi
  const tepa = D.g
    ? h(
        'div.dg-tepa',
        h('button.dg-orqa', { type: 'button', 'aria-label': 'O‘yinlar', onclick: () => ctx.dgs({ ...D, g: null, o: null, k: null }) }, ikon('chap', { o: 22 })),
        h('h1.dg-nom', { style: { '--r': O?.rang } }, ikon(O?.ik || 'oyinlar', { o: 26 }), O?.nom),
      )
    : null;
  let tana;
  if (!D.g) tana = katalog(s, ctx);
  else tana = (OYINLAR[D.g] || (() => h('p', D.g)))(s, ctx, D.o || {});
  return h('div.dg', { class: 'dg--' + (D.g || 'markaz') }, tepa, h('div.dg-tana', tana), jamoaQator(s, ctx), D.k?.og ? ogzaki(s, ctx) : null, D.hd ? hodisaKarta(s, ctx) : null);
}

function jamoaQator(s, ctx) {
  const D = dg(s);
  if (!s.o?.jam && !DOSKA_OYIN[D.g]?.jamoa) return null;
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
      return { p: 0 };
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
      if (k.x.xavf && !N.tj[t]) await ctx.ball({ tm: t, d: -300 });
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
      o.p = Math.max(-5, Math.min(5, (o.p || 0) + (f > 0.05 ? -1 : f < -0.05 ? 1 : 0) * (Math.abs(f) > 0.5 ? 2 : 1)));
      if (Math.abs(o.p) >= 5 && !o.yut) {
        o.yut = o.p < 0 ? 1 : 2;
        await ctx.ball({ tm: o.yut - 1, d: 1000 });
      }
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
  const chiqqan = new Set(o.chiq || []);
  const items = (src === 'jamoa' ? Array.from({ length: jamoaSoni(s) }, (_, t) => jNom(s, t)) : src === 'royxat' ? o.r || [] : (s.board || []).map(x => x.n)).filter(x => !o.ol || !chiqqan.has(x));
  const tanlandi = o.spin && o.spin.n;
  const aylantir = () => {
    if (!items.length) return;
    const j = Math.floor(Math.random() * items.length);
    ctx.dgs({ ...D, o: { ...o, spin: { t: Date.now(), j, n: items[j], k: items.length }, chiq: o.ol ? [...(o.chiq || []), items[j]] : o.chiq } });
  };
  const ruy = o.spin && o.spin.k === items.length + (o.ol ? 1 : 0) ? [...items.slice(0, o.spin.j), o.spin.n, ...items.slice(o.spin.j)] : items;
  return h(
    'div.dg-ikki',
    h('div.dg-chap', gildirakSvg(ruy.length ? ruy : ['—'], o.spin && ruy[o.spin.j] === o.spin.n ? o.spin : null, RANG8), tanlandi ? h('div.dg-goli', { key: o.spin.t }, src === 'oyin' ? avatar(o.spin.n) : null, h('strong', o.spin.n)) : null),
    h(
      'div.dg-ong',
      h(
        'div.dg-segment',
        [
          ['oyin', 'odamlar'],
          ['jamoa', 'kubok'],
          ['royxat', 'qalam'],
        ].map(([k, ik]) => h('button' + (src === k ? '.on' : ''), { type: 'button', 'aria-label': { oyin: 'O‘yinchilar', jamoa: 'Jamoalar', royxat: 'O‘z ro‘yxatim' }[k], onclick: () => ctx.dgs({ ...D, o: { ...o, src: k, spin: null, chiq: [] } }) }, ikon(ik, { o: 22 }))),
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
            }, (o.r || []).join('\n')),
        }),
      h('label.dg-almash', h('input', { type: 'checkbox', checked: !!o.ol, onchange: e => ctx.dgs({ ...D, o: { ...o, ol: e.target.checked ? 1 : 0, chiq: [] } }) }), ikon('yop', { o: 16 }), 'Chiqqani qaytmasin'),
      h('button.dg-katta', { type: 'button', onclick: aylantir, disabled: !items.length }, ikon('yangila', { o: 28 }), 'Aylantirish'),
      tanlandi && bosh(s).length ? h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => savolBer(s, ctx, tasodif(bosh(s)), { x: { kim: o.spin.n } }) }, ikon('qr', { o: 22 }), 'Savol') : null,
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
    const kim = tasodif((s.board || []).map(x => x.n));
    await ctx.dgs({ ...D, o: { ...o, spin: null }, k: { i, pts: 500, ts: Date.now(), og: 1, x: { kim } }, ou: [...(D.ou || []), i] });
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
            h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => savolBer(s, ctx, i) }, ikon('odamlar', { o: 24 }), 'Hammaga'),
            h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: ogzaki, disabled: !(s.board || []).length }, ikon('ustoz', { o: 24 }), 'Og‘zaki'),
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
  const ovozBer = async () => {
    const r = await ctx.add({ tur: 'so', q: o.t, o: VAR });
    if (!r.n) return;
    const i = r.n - 1;
    const yangi = { ...o, q: qadam === 0 ? 1 : 3, ...(qadam === 0 ? { i1: i } : { i2: i }) };
    await ctx.dgs({ ...D, o: yangi });
    await ctx.pick(i);
  };
  const olib = async (k, i) => {
    const r = await ctx.tarqat(i);
    if (r.dd?.o) ctx.dgs({ ...D, o: { ...o, [k]: r.dd.o, ...(k === 'd1' ? { q: 2, te: Date.now() + (o.bt || 120) * 1000 } : { q: 4 }) } });
  };
  if (qadam === 1 && !o.d1) queueMicrotask(() => olib('d1', o.i1));
  if (qadam === 3 && !o.d2) queueMicrotask(() => olib('d2', o.i2));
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
              if (t.length >= 3) ctx.dgs({ ...D, o: { ...o, t, bt: +e.target.bt.value } }).then(() => ovozBer());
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
            ? [ust(o.d1), h('div.dg-bahs__soat', bahsSoat(o.te)), h('button.dg-katta', { type: 'button', onclick: ovozBer }, ikon('yangila', { o: 24 }), 'Qayta ovoz')]
            : qadam >= 4
              ? [ust(o.d2, o.d1), h('button.dg-katta', { type: 'button', onclick: () => ctx.dgs({ ...D, o: {} }) }, ikon('plus', { o: 22 }), 'Yangi bahs')]
              : h('div.dg-kut', ikon('soat', { o: 40 })),
        ),
  );
}
function bahsSoat(te) {
  const el = h('strong');
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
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
    const r = await ctx.add({ tur: 'so', q: 'Kim aybdor?', o: o.gum });
    if (!r.n) return;
    await ctx.dgs({ ...D, o: { ...o, ov: r.n - 1 } });
    await ctx.pick(r.n - 1);
  };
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
      h('textarea.kiritma', { rows: 3, 'aria-label': 'Gumondorlar', onchange: e => ctx.dgs({ ...D, o: { ...o, gum: e.target.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 4) } }) }, o.gum.join('\n')),
      h('button.dg-katta', { type: 'button', onclick: ovoz, disabled: o.gum.length < 2 }, ikon('odamlar', { o: 24 }), 'Kim aybdor?'),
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
      dalilKesh.set(i, r.q1);
      qoy(r.q1);
    });
  return el;
}

/* B12: Arqon tortish — 2 jamoa; har savolda ko'proq to'g'ri topgan jamoa arqonni o'ziga tortadi */
function arqonOyin(s, ctx, o) {
  const D = dg(s);
  const B = bosh(s);
  const pl = s.board || [];
  const tomon = t => pl.filter(x => jamoaOf(s, x) === t).slice(0, 6);
  const p = o.p || 0;
  return h(
    'div.dg-arqon',
    { style: { '--p': String(p) } },
    o.yut ? [konfetti(60), h('h2.dg-arqon__yut', { style: { color: jRang(o.yut - 1) } }, ikon('kubok', { o: 44 }), jNom(s, o.yut - 1))] : null,
    h(
      'div.dg-arqon__maydon',
      h('i.dg-arqon__chiziq'),
      h('div.dg-arqon__ip', h('div.dg-arqon__l', tomon(0).map(x => avatar(x.n))), h('i.dg-arqon__bayroq'), h('div.dg-arqon__r', tomon(1).map(x => avatar(x.n)))),
    ),
    h(
      'div.dg-arqon__past',
      h('span', { style: { color: jRang(0) } }, jNom(s, 0)),
      o.yut ? h('button.dg-katta', { type: 'button', onclick: () => ctx.dgs({ ...D, o: { p: 0 } }) }, ikon('yangila', { o: 24 }), 'Qaytadan') : h('button.dg-katta', { type: 'button', disabled: !B.length, onclick: () => savolBer(s, ctx, B[0], { pts: 300 }) }, ikon('strelka', { o: 26 }), 'Tort!'),
      h('span', { style: { color: jRang(1) } }, jNom(s, 1)),
    ),
  );
}

/* B12: Qaynoq bomba — og'zaki savol; to'g'ri javob bergan bombani keyingisiga uzatadi; portlasa −200 */
function bombaOyin(s, ctx, o) {
  const D = dg(s);
  const pl = (s.board || []).map(x => x.n);
  const boshla = () => {
    const B = bosh(s);
    ctx.dgs({ ...D, o: { h: tasodif(pl), end: Date.now() + (20 + Math.random() * 40) * 1000, q: B.length ? tasodif(B) : null, bum: 0 } });
  };
  const uzat = async ok => {
    if (ok) await ctx.ball({ n: o.h, d: 100 });
    const B = bosh(s).filter(i => i !== o.q);
    ctx.dgs({ ...D, ou: [...(D.ou || []), o.q], o: { ...o, h: ok ? tasodif(pl.filter(n => n !== o.h)) || o.h : o.h, q: B.length ? tasodif(B) : null } });
  };
  const el = h(
    'div.dg-bomba' + (o.bum ? '.bum' : ''),
    o.h ? h('div.dg-bomba__kim', avatar(o.h), h('strong', o.h)) : null,
    h('div.dg-bomba__b', h('i.dg-bomba__pilik'), ikon('olov', { o: 64 })),
    o.h && !o.bum && o.q != null ? h('div.dg-bomba__q', savolKarta(ctx, o.q), h('div.dg-tanlov', h('button.dg-katta.dg-ok', { type: 'button', onclick: () => uzat(1) }, '✓'), h('button.dg-katta.dg-no', { type: 'button', onclick: () => uzat(0) }, '✗'))) : null,
    !o.h || o.bum ? h('button.dg-katta', { type: 'button', onclick: boshla, disabled: !pl.length }, ikon('olov', { o: 26 }), o.bum ? 'Yana' : 'Boshlash') : null,
  );
  if (o.h && !o.bum) {
    const t = setInterval(() => {
      if (!el.isConnected) return clearInterval(t);
      const q = o.end - Date.now();
      el.style.setProperty('--tez', Math.max(0.15, Math.min(1, q / 30000)).toFixed(2));
      if (q <= 0) {
        clearInterval(t);
        chal('portlash');
        const D2 = dg(s);
        if (D2.o?.end === o.end && !D2.o.bum) ctx.ball({ n: o.h, d: -200 }).then(() => ctx.dgs({ ...D2, o: { ...o, bum: 1 } }));
      } else if (q % 1000 < 260) chal('tiktak');
    }, 250);
  }
  return el;
}
const savolKesh = new Map();
function savolKarta(ctx, i) {
  const el = h('div.dg-ogz');
  const chiz = (q, ochiq) =>
    mount(
      el,
      h('p.dg-ogz__q', q.q),
      q.o ? h('div.dg-ogz__v', q.o.map((v, j) => h('span', { class: 'o-k' + (j % 4) + (ochiq && j === q.c ? ' togri' : '') }, shakl(j), v))) : null,
      ochiq ? null : h('button.dg-ochish', { type: 'button', onclick: () => chiz(q, 1) }, ikon('tasdiq', { o: 18 }), 'Javob'),
      ochiq && !q.o ? h('b.dg-ogz__w', q.w || (q.v != null ? String(q.v) : '')) : null,
    );
  const ol = r => (savolKesh.set(i, r.q1), r.q1 && chiz(r.q1, 0));
  savolKesh.has(i) ? chiz(savolKesh.get(i), 0) : api('web.live.cfg', { token: S.token, stok: S.stok, code: ctx.kod, qq: i }).then(ol);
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
    const r = await ctx.tarqat(kv.i);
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
  const d = kv.d;
  const jami = (d || []).reduce((a, x) => a + x, 0) || 1;
  return h(
    'div.dg-konvert__ich',
    h('div.dg-konvert' + (d ? '.ochiq' : ''), h('i.dg-konvert__muhr'), h('p', kv.q)),
    d ? h('div.dg-bahs__ust', kv.o.map((v, j) => h('div.dg-bahs__q', { class: 'o-k' + (j % 4) }, h('i', { style: { '--f': ((d[j] || 0) / jami).toFixed(3) } }), h('b', Math.round(((d[j] || 0) / jami) * 100) + '%'), h('span', v)))) : h('button.dg-katta', { type: 'button', onclick: ochish }, ikon('maqola', { o: 24 }), 'Konvertni ochish'),
    d ? h('button.dg-katta.dg-katta--ik', { type: 'button', onclick: () => ctx.dgs({ ...D, kv: null }) }, ikon('plus', { o: 22 }), 'Yangi konvert') : null,
  );
}

/* B21 + B5: og'zaki savol oynasi — doskada savol, ustoz ✓/✗ belgilaydi */
function ogzaki(s, ctx) {
  const D = dg(s);
  const k = D.k;
  const kim = k.x?.kim;
  const t = k.nav ?? (s.o?.jam ? D.o?.nav : null);
  const yakun = async ok => {
    const pts = k.pts || 500;
    if (ok) await (kim ? ctx.ball({ n: kim, d: pts }) : t != null ? ctx.ball({ tm: t, d: pts }) : Promise.resolve());
    chal(ok ? 'togri' : 'xato');
    // o'yin natijasi: og'zaki — butun sinf/jamoa natijasi sifatida
    const N = { ok: ok ? [{}] : [], n: 1, tj: Array.from({ length: jamoaSoni(s) }, (_, j) => (ok && j === (t ?? 0) ? 1 : 0)), jn: Array.from({ length: jamoaSoni(s) }, () => 1), ulush: ok ? 1 : 0 };
    halQilingan = D.g + k.ts;
    await qolla({ ...s, dgs: { ...D, k: { ...k, og: 0 } } }, ctx, N);
  };
  return h(
    'div.dg-oyna',
    h(
      'div.dg-oyna__ich',
      kim ? h('div.dg-bomba__kim', avatar(kim), h('strong', kim)) : t != null ? h('div.dg-jamoa.on', { style: { '--j': jRang(t) } }, h('strong', jNom(s, t))) : null,
      savolKarta(ctx, k.i),
      h('div.dg-tanlov', h('button.dg-katta.dg-ok', { type: 'button', onclick: () => yakun(1), 'aria-label': 'To‘g‘ri' }, '✓'), h('button.dg-katta.dg-no', { type: 'button', onclick: () => yakun(0), 'aria-label': 'Noto‘g‘ri' }, '✗')),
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
