// 18.12 (Sultan: «Premium va VIP sahifalari kreativ, vau, sotuvchi bo'lsin»; 2-variant: «juda oddiy, matn ko'p» —
// matn keskin kamaytirildi): /tariflar — qorong'i aurora hero, toj kiygan maskot, katta oltin «PREMIUM»,
// 6 rangli imkoniyat plitkasi (2-3 so'z), tarif tanlagich (Oylik / 3 oylik / VIP) + bitta katta Payme tugmasi,
// jonli raqamlar, 3 qisqa savol, pastda yopishqoq tugma. Narxlar faqat serverdan (stats.p, sub.status.plans).
import '../styles/tarif-sotuv.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { statistika, imtihongacha } from '../core/malumot.js';
import { tolovgaOt } from '../core/tolov.js';
import { kirishUrl, xabarnoma } from '../ui/komponent.js';
import { maskot, konfetti } from '../ui/maskot.js';

const HARAKAT = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Imkoniyat plitkalari: [emoji, nom, rang-sinfi]
const PLITKA = [
  ['♾️', 'Cheksiz test', 'a'],
  ['🤖', 'AI ustoz', 'b'],
  ['🔁', 'Xatolar jildi', 'c'],
  ['📊', 'Zaif mavzular', 'd'],
  ['📚', 'Konspekt + GIPER', 'e'],
  ['🎮', 'Cheksiz o‘yin', 'f'],
];
// 18.12 (Sultan, 15 karta): Premium — bitta yo'nalish; VIP — ikkalasi + AI cheksiz + AI shaxsiy reja (ustoz darslari — A+, alohida)
const VIP_PLUS = [
  ['🎓', 'Sertifikat + Fanlar'],
  ['🤖', 'AI ustoz cheksiz'],
  ['🎯', 'AI shaxsiy reja'],
];
const YO_NOM = { s: 'Sertifikat', f: 'Fanlar' };
const FAQ = [
  ['Avtomatik yechiladimi?', 'Yo‘q. Bir marta to‘laysiz, xohlasangiz o‘zingiz uzaytirasiz.'],
  ['Qachon ochiladi?', 'To‘lovdan keyin bir necha soniyada, avtomatik.'],
  ['Qanday to‘layman?', 'Payme: Uzcard yoki Humo. Yoki kartaga o‘tkazma.'],
];

// Raqamni 0 dan sanab chiqarish
function sana(el, n, ms = 900) {
  if (!HARAKAT || !n) return void (el.textContent = son(n));
  const t0 = performance.now();
  const qadam = t => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = son(Math.round(n * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(qadam);
  };
  requestAnimationFrame(qadam);
}

export default async function tarifSotuv() {
  const kirgan = kirganmi();
  const [s, st] = await Promise.all([statistika(), kirgan && S.stok ? api('sub.status', { stok: S.stok }).catch(() => null) : null]);
  const p = s.p || {};
  const reja = Object.fromEntries((st?.plans || []).map(x => [x.k, x]));
  const narx = { m: reja.m?.price || p.m || 0, q: reja.q?.price || p.q || 0, v: p.v || 0 };
  const tejash = narx.m && narx.q ? Math.round((1 - narx.q / (narx.m * 3)) * 100) : 0;
  const premiumda = !!(S.premium || st?.on);
  const qoldi = st?.until ? Math.max(0, Math.ceil((st.until - Date.now()) / 864e5)) : null;
  const sinovBor = kirgan && st && !st.on && !st.trialUsed && !st.trial && (p.trial || 0) > 0;
  const trialKun = p.trial || 3;
  const kun = imtihongacha(s.exam);
  const qs = new URLSearchParams(location.search);

  // --- to'lov ---
  let band = false;
  const ol = async (k, btn) => {
    if (!kirgan) return location.assign(kirishUrl('/tariflar'));
    if (band) return;
    band = true;
    btn?.classList.add('ts-yuklanmoqda');
    const r = k === 'v' ? await api('web.vip.buy', { token: S.token, method: 'payme' }) : await api('pay.new', { stok: S.stok, plan: k, yo, method: 'payme', site: 1 });
    band = false;
    btn?.classList.remove('ts-yuklanmoqda');
    if (r.url) return tolovgaOt(r);
    xabarnoma(r.err === 'slow' ? 'Biroz kutib, qayta urinib ko‘ring' : 'To‘lov ochilmadi, qayta urinib ko‘ring', 'xato');
  };
  const sinovOl = async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const r = await api('sub.trial', { stok: S.stok });
    if (r.ok) {
      konfetti(btn);
      xabarnoma('VIP ' + trialKun + ' kunga ochildi! 🎉', 'ok');
      return setTimeout(() => location.reload(), 1400);
    }
    btn.disabled = false;
    xabarnoma(r.err === 'used' ? 'Bepul sinov avval ishlatilgan' : r.err === 'tgonly' ? 'Sinov uchun Telegram bilan kiring' : 'Bo‘lmadi, qayta urinib ko‘ring', 'xato');
  };

  // --- 1. hero ---
  const mask = maskot({ kay: 'quvonch', libos: 'toj', o: 168, gapir: true, cls: 'ts-maskot', ayt: true, gaplar: ['Toj sizga ham yarashadi 👑', 'Imtihonga birga tayyorlanamiz 💪', 'Xatolaringizni eslab qolaman'] });
  const hero = h(
    'header.ts-hero',
    h('div.ts-aurora', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
    h(
      'div.ts-sahna',
      h('div.ts-halqa', { 'aria-hidden': 'true' }),
      mask,
      h('span.ts-uchar.ts-uchar--1', { 'aria-hidden': 'true' }, '♾️'),
      h('span.ts-uchar.ts-uchar--2', { 'aria-hidden': 'true' }, '🤖'),
      h('span.ts-uchar.ts-uchar--3', { 'aria-hidden': 'true' }, '🔥'),
      h('span.ts-uchar.ts-uchar--4', { 'aria-hidden': 'true' }, '⭐'),
    ),
    h('div.ts-brend', h('span', 'Doyse'), h('b.ts-oltin-matn', 'PREMIUM')),
    h('p.ts-shior', 'Imtihonga ', h('em', 'tayyor'), ' bo‘l.'),
    premiumda && h('div.ts-faol', '✓ ', S.vip ? '💎 VIP' : 'Premium' + (S.yo ? ' · ' + YO_NOM[S.yo] : ''), ' faol', qoldi != null ? ' · ' + qoldi + ' kun' : ''),
    kun != null && kun <= 365 && h('div.ts-sanoq', h('b', String(kun)), h('span', 'kun qoldi')),
  );

  // --- 2. imkoniyat plitkalari ---
  const plitkalar = h(
    'section.ts-plitkalar',
    { 'aria-label': 'Premium imkoniyatlari' },
    ...PLITKA.map(([e, nom, r], i) => h('div.ts-plitka.ts-plitka--' + r, { style: { '--i': i } }, h('span.ts-plitka__e', { 'aria-hidden': 'true' }, e), h('b', nom))),
  );

  // --- 3. tarif tanlagich ---
  const variant = [
    narx.m > 0 && { k: 'm', nom: '1 oy', narx: narx.m, oyiga: narx.m },
    narx.q > 0 && { k: 'q', nom: '3 oy', narx: narx.q, oyiga: Math.round(narx.q / 3), nishon: tejash > 0 ? '−' + tejash + '%' : 'Foydali' },
    narx.v > 0 && { k: 'v', nom: 'VIP', narx: narx.v, oyiga: narx.v, nishon: '💎' },
  ].filter(Boolean);
  let tanlangan = variant.find(v => v.k === (qs.get('tarif') === 'vip' ? 'v' : 'q')) || variant[0];

  const narxEl = h('b.ts-narx__son', '0');
  const oyigaEl = h('span.ts-narx__oy');
  const tugmaMatn = h('span');
  const cta = h('button.ts-cta', { type: 'button', onclick: e => ol(tanlangan.k, e.currentTarget) }, tugmaMatn, h('span.ts-cta__nur', { 'aria-hidden': 'true' }));
  let yo = S.yo || (qs.get('yo') === 's' ? 's' : 'f');
  const yoTugma = v => h('button.ts-yo', { type: 'button', 'data-y': v, onclick: () => ((yo = v), yoChiz()) }, h('span', { 'aria-hidden': 'true' }, v === 's' ? '🎓' : '📚'), YO_NOM[v]);
  const yoQism = h('div.ts-yolar', { role: 'radiogroup', 'aria-label': 'Premium yo‘nalishi' }, yoTugma('s'), yoTugma('f'));
  const yoChiz = () => {
    for (const b of yoQism.children) b.setAttribute('aria-checked', String(b.dataset.y === yo));
  };
  yoChiz();
  const vipQism = h('ul.ts-vip-plus', ...VIP_PLUS.map(([e, t]) => h('li', h('span', { 'aria-hidden': 'true' }, e), t)));
  const pillar = variant.map(v =>
    h(
      'button.ts-pill',
      { type: 'button', role: 'radio', 'data-k': v.k, onclick: () => tanla(v) },
      v.nishon && h('span.ts-pill__nishon', v.nishon),
      h('b', v.nom),
      h('small', son(v.narx)),
    ),
  );
  const tanlagich = h(
    'section.ts-tanla#ts-narx',
    { 'aria-label': 'Tarifni tanlang' },
    h('div.ts-pillar', { role: 'radiogroup' }, ...pillar),
    yoQism,
    h('div.ts-narx', narxEl, h('span.ts-narx__som', 'so‘m'), oyigaEl),
    vipQism,
    variant.length ? cta : h('p.ts-yoq', 'Tariflar hozircha yopiq'),
    h('div.ts-kafolat', h('span', '🔒 Payme'), h('span', '⚡ Darhol ochiladi'), h('span', '↺ Avto-yechim yo‘q')),
    sinovBor && h('button.ts-sinov', { type: 'button', onclick: sinovOl }, '🎁 ', trialKun + ' kun VIP bepul'),
    !kirgan && h('a.ts-sinov', { href: kirishUrl('/tariflar') }, '🎁 Kirish va ' + trialKun + ' kun VIP bepul'),
    h('a.ts-karta-yol', { href: kirgan ? '/kabinet/tolovlar?tarif=premium' : kirishUrl('/kabinet/tolovlar?tarif=premium') }, 'Kartaga o‘tkazma bilan'),
  );
  function tanla(v) {
    tanlangan = v;
    for (const b of pillar) b.setAttribute('aria-checked', String(b.dataset.k === v.k));
    tanlagich.classList.toggle('ts-tanla--vip', v.k === 'v');
    sana(narxEl, v.narx, 500);
    oyigaEl.textContent = v.k === 'q' ? '90 kun · oyiga ' + son(v.oyiga) : v.k === 'v' ? '30 kun · hammasi' : '30 kun · bitta yo‘nalish';
    const uzayt = (v.k === 'v' && S.vip) || (v.k !== 'v' && premiumda && !S.vip);
    tugmaMatn.textContent = (uzayt ? 'Uzaytirish' : v.k === 'v' ? 'VIP olish' : 'Premium olish') + ' →';
  }
  if (tanlangan) tanla(tanlangan);

  // --- 4. jonli raqamlar ---
  const r1 = h('b', son(s.n?.talaba || 0)); // sanash ko'ringanda 0 dan boshlanadi
  const r2 = h('b', son(s.n?.javob || 0));
  const raqamlar = s.n?.talaba ? h('section.ts-raqamlar', h('div', r1, h('span', 'talaba')), h('div', r2, h('span', 'javob')), h('div', h('b', String((s.fans || []).length || 29)), h('span', 'fan'))) : null;

  // --- 5. 3 qisqa savol ---
  const faq = h('section.ts-faq', ...FAQ.map(([q, j]) => h('details.ts-savol', h('summary', q), h('p', j))));

  // --- yopishqoq tugma ---
  const panel = variant.length && !S.vip ? h('button.ts-panel', { type: 'button', onclick: e => ol(tanlangan.k, e.currentTarget) }, h('span', '👑 ', premiumda ? 'Uzaytirish' : 'Premium olish'), h('b')) : null;
  const panelYangila = () => panel && (panel.querySelector('b').textContent = son(tanlangan.narx) + ' so‘m');
  for (const b of pillar) b.addEventListener('click', panelYangila);
  panelYangila();

  const node = h('div.sahifa.ts', hero, plitkalar, tanlagich, raqamlar, faq, h('a.ts-aplus', { href: '/dars/yozilish' }, '👥 A+ guruh darslari →'), panel);

  if ('IntersectionObserver' in window) {
    if (panel) {
      const kor = new Map();
      const ko = new IntersectionObserver(
        L => {
          for (const x of L) kor.set(x.target, x.isIntersecting);
          panel.classList.toggle('ts-panel--ochiq', !kor.get(hero) && !kor.get(tanlagich));
        },
        { threshold: 0 },
      );
      requestAnimationFrame(() => (ko.observe(hero), ko.observe(tanlagich)));
    }
    if (raqamlar) {
      const ro = new IntersectionObserver(L => {
        if (!L.some(x => x.isIntersecting)) return;
        sana(r1, s.n.talaba, 1400);
        sana(r2, s.n.javob || 0, 1400);
        ro.disconnect();
      });
      requestAnimationFrame(() => ro.observe(raqamlar));
    }
  } else if (raqamlar) {
    r1.textContent = son(s.n.talaba);
    r2.textContent = son(s.n.javob || 0);
  }
  if (qs.get('paid')) setTimeout(() => konfetti(mask), 400);
  return { title: 'Premium va VIP', node };
}
