// 18.12 (Sultan: «kreativroq, lekin o'qish va belgilashga qiynalmaydigan, Studiodek»): test savoli matni.
// Savol, raqamlangan fikrlar (1) … / a) …) va manba qatori alohida bloklarga ajratiladi:
// fikrlar — chap chiziqli kartada, har biri o'z raqam belgisi bilan; manba — savol ostida kichik qator.
import { h } from '../core/dom.js';
import { manbaAjrat } from '../core/manba.js';
import { ikon } from './ikon.js';
import '../styles/test-yagona.css';

const BAND = /^\s*(\d{1,2}|[a-e]|I{1,3}|IV|V)[).]\s+/;
// «1) …» oldidagi ortiqcha raqam (ro'yxat o'zi raqamlaydi — «1. 1)» bo'lib qolmasin)
export const bandTozala = t => String(t || '').replace(/^\s*(\d{1,2}|[a-e])[).]\s+/, '');

/** Matnni bo'laklarga ajratadi: { savol, fikrlar: [{ b: '1', t: '…' }], manba }. */
export function savolBolak(matn) {
  const [asosiy, manba] = manbaAjrat(String(matn || ''));
  const qatorlar = String(asosiy).split('\n');
  const savol = [],
    fikrlar = [];
  for (const q of qatorlar) {
    const m = BAND.exec(q);
    if (m) fikrlar.push({ b: m[1], t: q.slice(m[0].length).trim() });
    else if (fikrlar.length && q.trim()) fikrlar[fikrlar.length - 1].t += ' ' + q.trim();
    else savol.push(q);
  }
  // fikrlar faqat 2 tadan ko'p bo'lsa alohida ko'rsatiladi; aks holda matn o'zgarmaydi
  if (fikrlar.length < 2) return { savol: String(asosiy), fikrlar: [], manba };
  return { savol: savol.join('\n').trim(), fikrlar, manba };
}

// 18.12 (Sultan): «(a) va (b) ni aniqlang» — (a)/(b) belgilari alohida chip; savoldan nomi topilsa izoh qatori chiqadi
const AB = /\(([ab])\)/g;
export function abMatn(t) {
  const s = String(t ?? '');
  if (!/\([ab]\)/.test(s)) return s;
  const out = [];
  let last = 0;
  for (const m of s.matchAll(AB)) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(h('b.ab-chip', { class: 'ab-chip--' + m[1] }, m[1]));
    last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
}
/** «jismoniy shaxslar (a) va yuridik shaxslar (b)» → [['a','jismoniy shaxslar'], ['b','yuridik shaxslar']] (topilmasa — []). */
export function abNomlar(savol) {
  const m = /([\p{L}ʻʼ‘’'-]+(?:\s+[\p{L}ʻʼ‘’'-]+)?)\s*\(a\)\s*(?:va|,)\s*([\p{L}ʻʼ‘’'-]+(?:\s+[\p{L}ʻʼ‘’'-]+)?)\s*\(b\)/u.exec(String(savol || ''));
  if (!m) return [];
  const toz = x => x.replace(/^(quyidagilardan|quyidagi|berilganlardan|ulardan)\s+/i, '');
  return [['a', toz(m[1])], ['b', toz(m[2])]];
}

/** Savol bloki: sarlavha, fikrlar ro'yxati, manba. */
export function savolMatn(matn) {
  const { savol, fikrlar, manba } = savolBolak(matn);
  const ab = abNomlar(savol);
  return [
    h('p.imt-savol__matn', abMatn(savol)),
    ab.length ? h('p.ab-izoh', ab.map(([k, n]) => h('span', h('b.ab-chip', { class: 'ab-chip--' + k }, k), ' — ' + n))) : null,
    fikrlar.length
      ? h(
          'ol.imt-fikrlar',
          { role: 'list' },
          fikrlar.map(f => h('li.imt-fikrlar__i', h('span.imt-fikrlar__b', { 'aria-hidden': 'true' }, f.b), h('span.imt-fikrlar__t', bandTozala(f.t)))),
        )
      : null,
    manba ? h('p.imt-savol__manba', ikon('kitob', { o: 14 }), manba) : null,
  ];
}

/** Variantlar qisqa bo'lsa («1, 2, 4», «5 yil») telefonda 2×2 to'r — ekran uzun cho'zilmaydi. */
export const qisqaVariant = o => Array.isArray(o) && o.length >= 2 && o.length <= 4 && o.every(v => String(v).length <= 14);

/* ---------- 18.12 (Sultan karta: surgich): shrift kattaligi — hamma testlarda bitta, eslab qolinadi ---------- */
const MIN = 14,
  MAX = 24;
const shriftOl = () => {
  const v = Number(localStorage.getItem('dy_test_shrift_px'));
  return v >= MIN && v <= MAX ? v : 16.5;
};
/** Test ildiziga joriy shrift o'lchamini qo'yadi (--tf). */
export function shriftUlash(el) {
  el.style.setProperty('--tf', shriftOl() + 'px');
  return el;
}
/** «Aa» tugmasi: bosilganda ostida surgich (14–24 px) ochiladi. */
export function shriftTugmalar(el) {
  const surgich = h('input.ix-surgich', { type: 'range', min: MIN, max: MAX, step: 0.5, value: shriftOl(), 'aria-label': 'Shrift kattaligi' });
  const qiymat = h('b', Math.round(shriftOl()) + '');
  surgich.addEventListener('input', () => {
    try {
      localStorage.setItem('dy_test_shrift_px', surgich.value);
    } catch {}
    shriftUlash(el);
    qiymat.textContent = Math.round(+surgich.value) + '';
  });
  const oyna = h('div.ix-shrift__oyna', { hidden: true }, h('span.ix-shrift__k', 'A'), surgich, h('span.ix-shrift__kk', 'A'), qiymat);
  const tugma_ = h(
    'button.ix-sh',
    { type: 'button', 'aria-label': 'Shrift kattaligi', 'aria-expanded': 'false', onclick: () => {
      oyna.hidden = !oyna.hidden;
      tugma_.setAttribute('aria-expanded', String(!oyna.hidden));
    } },
    'A',
    h('small', 'a'),
  );
  addEventListener('pointerdown', function yop(e) {
    if (!el.isConnected) return removeEventListener('pointerdown', yop);
    if (!oyna.hidden && !quti.contains(e.target)) (oyna.hidden = true), tugma_.setAttribute('aria-expanded', 'false');
  });
  const quti = h('div.ix-shrift', tugma_, oyna);
  return quti;
}
