// N6/N20/N21/N14 (14.12): doskada 7 savol turi (savol va javob ochilishi), savol taxtasi va o'z tezligida poyga.
// Matn kam: shakl + rang + son; javob ochilganda diagramma yoki sahna effekti.
import { h } from '../core/dom.js';
import { shakl } from '../oyin/shakl.js';
import { avatar } from './doska-sahna.js';

const ulush = (a, b) => (b ? a / b : 0);
export const savolTuri = q => (!q ? '' : q.tur || (q.len ? 'yoz' : q.o?.length === 2 && q.o[0] === 'To‘g‘ri' ? 'tf' : 'test'));
export const TUR_IKON = { test: '◆', tf: '✓✗', yoz: 'Aa', sl: '⟷', tr: '1·2·3', so: '▥', bu: '☁' };

/** Javoblar maydoni: s.ph 'q' yoki 'rev'; s.dist (variantlar soni) yoki s.tq (shkala/bulut/to'g'ri-xato). */
export function javobMaydon(s) {
  const q = s.q || {};
  const rev = s.ph === 'rev';
  const tur = savolTuri(q);
  if (tur === 'sl') return shkala(q, rev ? s.tq : null);
  if (tur === 'tr') return tartib(q, rev ? s.tq : null);
  if (tur === 'bu') return bulut(rev ? s.tq?.soz : null);
  if (tur === 'yoz') return yozish(q, rev ? s.tq : null);
  // test, tf, so — rangli shakl plitalari; so'rovnoma — ochilganda faqat ustunlar (to'g'ri javob yo'q)
  const dist = s.dist || [];
  const jami = dist.reduce((a, x) => a + x, 0) || 1;
  const kesildi = new Set(s.cut || []);
  return h(
    'div.ds-javoblar' + (tur === 'tf' ? '.ds-javoblar--ikki' : '') + (q.o?.length > 4 ? '.ds-javoblar--kop' : ''),
    (q.o || []).map((v, j) =>
      h(
        'div.ds-jav',
        {
          class: 'o-k' + (j % 4) + (kesildi.has(j) ? ' ds-jav--kesik' : '') + (rev && tur !== 'so' ? (j === q.c ? ' ds-jav--togri' : ' ds-jav--sokin') : ''),
          style: { '--d': String(j) },
        },
        shakl(j),
        h('span', v),
        rev && s.dist ? [h('span.ds-jav__son', String(dist[j] || 0)), h('i.ds-jav__ul', { style: { '--ul': ulush(dist[j] || 0, jami).toFixed(3) } })] : null,
      ),
    ),
  );
}

// Shkala: chiziq, ochilganda har javob nuqta bo'lib tushadi, to'g'ri qiymat va «yaqin» zonasi
function shkala(q, tq) {
  const mn = q.mn ?? 0;
  const mx = q.mx ?? 100;
  const x = v => ((v - mn) / (mx - mn || 1)) * 100;
  const nuqtalar = (tq?.v || []).map((v, i) => h('i.ds-sl__n', { style: { left: x(v).toFixed(2) + '%', animationDelay: (i * 0.03).toFixed(2) + 's', '--y': (i % 6) * 14 + 'px' } }));
  return h(
    'div.ds-sl',
    h(
      'div.ds-sl__chiziq',
      tq && q.v != null ? h('i.ds-sl__zona', { style: { left: x(q.v - (q.tol || 0)) + '%', width: Math.max(0.6, x(mn + 2 * (q.tol || 0))) + '%' } }) : null,
      nuqtalar,
      tq && q.v != null ? h('b.ds-sl__togri', { style: { left: x(q.v) + '%' } }, String(q.v)) : null,
    ),
    h('div.ds-sl__chet', h('span', String(mn)), h('span', String(mx))),
  );
}
// Tartiblash: o'yinchiga ko'ringan aralash tartib; ochilganda to'g'ri tartib + to'g'ri topganlar soni
function tartib(q, tq) {
  const L = tq && q.to ? q.to : q.o || [];
  return h(
    'div.ds-tr',
    L.map((v, j) => h('div.ds-tr__q', { class: 'o-k' + (j % 4), style: { '--d': String(j) } }, h('b', tq ? String(j + 1) : String.fromCharCode(65 + j)), h('span', v))),
    tq ? natijaQator(tq) : null,
  );
}
function yozish(q, tq) {
  const soz = tq && q.w ? q.w : '';
  return h('div.ds-yoz', h('div.ds-yoz__kat', Array.from({ length: Math.min(24, soz.length || q.len || 5) }, (_, i) => h('span', { style: { '--d': String(i) } }, soz[i] || ''))), tq ? natijaQator(tq) : null);
}
const natijaQator = tq => h('div.ds-nat', h('span.ds-nat--ok', '✓ ', String(tq.ok || 0)), h('span.ds-nat--no', '✗ ', String(tq.no || 0)));
// So'z buluti: ko'p yozilgan so'z kattaroq; spiral bo'ylab joylashadi
function bulut(soz) {
  if (!soz) return h('div.ds-sozbulut.ds-sozbulut--kut', Array.from({ length: 7 }, (_, i) => h('i', { style: { '--d': String(i) } })));
  const eng = Math.max(1, ...soz.map(x => x.n));
  return h(
    'div.ds-sozbulut',
    // eng ko'p yozilgani o'rtada, kichiklari chetlarga navbatma-navbat
    [...soz]
      .sort((a, b) => b.n - a.n)
      .reduce((a, x, i) => (i % 2 ? a.push(x) : a.unshift(x), a), [])
      .map((x, i) => h('span', { class: 'o-k' + (i % 4), style: { fontSize: (18 + 54 * (x.n / eng)).toFixed(0) + 'px', '--d': String(i), '--r': ((i * 7) % 9) - 4 + 'deg' } }, x.w)),
  );
}

/** N21: savol taxtasi — mavzu ustunlari × ball katakchalari. pick(i) — xost bosganda. */
export function taxta(s, pick) {
  const ishlatilgan = new Set(s.used || []);
  return h(
    'div.ds-taxta',
    { style: { '--u': String((s.tx || []).length) } },
    (s.tx || []).map((g, gi) =>
      h(
        'div.ds-taxta__ust',
        h('h3', { class: 'o-k' + (gi % 4) }, g.n),
        g.q.map(x =>
          h(
            'button.ds-taxta__k',
            { type: 'button', disabled: !!x.u || ishlatilgan.has(x.i), onclick: () => pick?.(x.i), 'aria-label': g.n + ', ' + x.v + ' ball' },
            x.u || ishlatilgan.has(x.i) ? '' : String(x.v),
          ),
        ),
      ),
    ),
  );
}

/** N14: o'z tezligida — har o'yinchining yo'lagi (i/n), marraga yetganlar bayroq bilan. */
export function poygaQator(pl, n) {
  return pl.map(x => ({ n: x.n, s: x.s || 0, v: Math.min(1, (x.i || 0) / (n || 1)), d: (x.i || 0) >= n, t: x.ok, x: x.no, ...(x.qh ? { qh: x.qh } : {}) }));
}

/** Kichik avatar qatori: kim javob berdi (N23 pult paneli ham shuni ishlatadi). */
export function javobBerganlar(pl, i) {
  return kimlarYangila(h('div.ds-kimlar'), pl, i);
}
/** 15.12 (silkinish): ro'yxat qayta chizilmaydi — yangi ism oxiriga qo'shiladi, javob berganlar faqat yonadi. */
export function kimlarYangila(el, pl, i) {
  const bor = new Map([...el.children].map(c => [c.dataset.n, c]));
  for (const x of pl) {
    let c = bor.get(x.n);
    if (!c) el.append((c = h('span.ds-kim', { dataset: { n: x.n } }, avatar(x.n, 'ds-av--kichik'), h('small', x.n))));
    c.classList.toggle('on', !!((x.ok || 0) + (x.no || 0) > i || x.j));
  }
  return el;
}
