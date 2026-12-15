// V12 (15.12, Sultan): tezkor qidiruv oynasi — Ctrl+K (Mac: ⌘K) yoki «/». Bo'sh holatda: oxirgi ochilganlar + tavsiyalar.
// Strelkalar bilan yuriladi, Enter ochadi, Esc yopadi. Natijalar /qidiruv sahifasidagi manbalardan (katalog, bo'limlar, fanlar, o'yinlar).
import { h } from '../core/dom.js';
import { bor } from '../core/router.js';
import { ikon } from './ikon.js';
import { KATALOG } from '../data/hammasi.js';
import { BOLIMLAR } from './nav.js';
import { MEXANIKA, MASHQLAR } from '../data/katalog.js';
import { fanlar } from '../core/malumot.js';

const KALIT = 'dy_tez_oxirgi';
const norm = s => String(s || '').toLowerCase().replace(/[‘’ʻʼ`']/g, "'");
const oxirgilar = () => {
  try { return JSON.parse(localStorage.getItem(KALIT)) || []; } catch { return []; }
};
const eslab = b => {
  const L = [b, ...oxirgilar().filter(x => x.url !== b.url)].slice(0, 5);
  try { localStorage.setItem(KALIT, JSON.stringify(L)); } catch {}
};
// Tavsiyalar: eng ko'p kerak bo'ladigan 5 ta qadam
const TAVSIYA = [
  { nom: 'Bugungi vazifa — 10 savol', url: '/sertifikat/kunlik', ik: 'sertifikat', izoh: 'Sertifikat' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', ik: 'vazifa', izoh: 'Sertifikat' },
  { nom: 'Xatolar ustida ishlash', url: '/sertifikat/aqlli', ik: 'xato', izoh: 'Sertifikat' },
  { nom: '29 ta yuridik fan', url: '/fanlar', ik: 'fanlar', izoh: 'Fanlar' },
  { nom: 'Kod bilan kirish', url: '/kod', ik: 'qr', izoh: 'Dars' },
];

let oyna = null;
let FAN = null;

function manba() {
  const L = [];
  for (const g of KATALOG) for (const [nom, url, ik] of g.L) L.push({ nom, url, ik, izoh: g.nom });
  for (const b of BOLIMLAR) L.push({ nom: b.toliq || b.nom, url: b.url, ik: b.ikon, izoh: 'Bo‘lim' });
  for (const o of [...MEXANIKA, ...MASHQLAR]) L.push({ nom: o.nom, url: '/oyinlar/' + o.id, ik: 'oyinlar', izoh: 'O‘yin', q: o.tavsif });
  for (const f of FAN?.fans || []) L.push({ nom: f.n, url: '/fanlar/' + f.id, ik: 'fanlar', izoh: f.kurs ? f.kurs + '-kurs fan' : 'Fan' });
  const kor = new Set();
  return L.filter(x => x.url && !kor.has(x.url) && kor.add(x.url));
}

export function tezQidirOch() {
  if (oyna) return oyna.querySelector('input').focus();
  if (!FAN) fanlar().then(f => { FAN = f; if (oyna) chiz(); }).catch(() => {});
  let tanlangan = 0;
  let L = [];
  const kirit = h('input.tq__kirit', { type: 'search', placeholder: 'Nima qidiryapsiz? Fan, o‘yin, bo‘lim…', 'aria-label': 'Tezkor qidiruv', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'tq-royxat' });
  const royxat = h('div.tq__royxat#tq-royxat', { role: 'listbox' });
  const ochish = b => { eslab({ nom: b.nom, url: b.url, ik: b.ik, izoh: b.izoh }); yop(); bor(b.url); };
  const qator = (b, i) =>
    h('a.tq__q', { href: b.url, role: 'option', 'aria-selected': String(i === tanlangan), onclick: e => (e.preventDefault(), ochish(b)), onmousemove: () => belgila(i) },
      h('span.tq__ik', ikon(b.ik || 'qidiruv', { o: 18 })), h('span.tq__nom', b.nom), b.izoh && h('small.tq__izoh', b.izoh));
  const guruh = (nom, M, bosh) => M.length ? [h('p.tq__g', nom), ...M.map((b, j) => qator(b, bosh + j))] : [];
  function chiz() {
    const n = norm(kirit.value).trim();
    if (n.length < 1) {
      const O = oxirgilar();
      const T = TAVSIYA.filter(t => !O.some(o => o.url === t.url));
      L = [...O, ...T];
      royxat.replaceChildren(...guruh('Oxirgi ochilganlar', O, 0), ...guruh('Tavsiya', T, O.length));
    } else {
      L = manba().filter(x => norm(x.nom + ' ' + x.izoh + ' ' + (x.q || '')).includes(n)).slice(0, 8);
      royxat.replaceChildren(...(L.length ? guruh('Natijalar', L, 0) : [h('p.tq__yoq', 'Hech narsa topilmadi. ', h('a', { href: '/qidiruv?q=' + encodeURIComponent(kirit.value), onclick: () => yop() }, 'To‘liq qidiruv →'))]));
    }
    tanlangan = Math.min(tanlangan, Math.max(0, L.length - 1));
  }
  function belgila(i) {
    tanlangan = i;
    royxat.querySelectorAll('.tq__q').forEach((a, j) => a.setAttribute('aria-selected', String(j === i)));
    royxat.querySelectorAll('.tq__q')[i]?.scrollIntoView({ block: 'nearest' });
  }
  kirit.addEventListener('input', () => { tanlangan = 0; chiz(); });
  kirit.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); belgila((tanlangan + 1) % Math.max(1, L.length)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); belgila((tanlangan - 1 + L.length) % Math.max(1, L.length)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (L[tanlangan]) ochish(L[tanlangan]); else if (kirit.value.trim()) { yop(); bor('/qidiruv?q=' + encodeURIComponent(kirit.value.trim())); } }
  });
  oyna = h('div.tq', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tezkor qidiruv', onclick: e => e.target === oyna && yop() },
    h('div.tq__oyna', h('div.tq__bosh', ikon('qidiruv', { o: 20 }), kirit, h('kbd.tq__esc', 'Esc')), royxat,
      h('p.tq__past', h('span', h('kbd', '↑'), h('kbd', '↓'), ' yurish'), h('span', h('kbd', 'Enter'), ' ochish'), h('span', h('kbd', 'Esc'), ' yopish'))));
  chiz();
  document.body.append(oyna);
  document.documentElement.classList.add('tq-ochiq');
  kirit.focus();
}

function yop() {
  oyna?.remove();
  oyna = null;
  document.documentElement.classList.remove('tq-ochiq');
}

export function tezQidirUrnat() {
  addEventListener('keydown', e => {
    const yoz = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); oyna ? yop() : tezQidirOch(); }
    else if (e.key === '/' && !yoz && !oyna && !document.documentElement.classList.contains('toliq-ekran')) { e.preventDefault(); tezQidirOch(); }
    else if (e.key === 'Escape' && oyna) yop();
  });
  addEventListener('popstate', yop);
}
