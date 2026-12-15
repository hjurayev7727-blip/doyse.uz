// O'z savollari muharriri (15.12: jonli-yangi.js dan ajratildi) — jonli xona, dars yaratish va dars muharriri shu bitta kodni ishlatadi.
import './jonli-yangi.css';
import { h, mount } from '../core/dom.js';
import { ikon } from '../ui/ikon.js';
import { shakl } from '../oyin/shakl.js';
import { bazadanTanla, aiSavollar } from './savol-manba.js';

// N6: savol turlari — server TURLAR bilan bir xil (jonli-sozlama.mjs)
export const SAVOL_TUR = {
  test: ['Test', '4 variant'],
  tf: ['To‘g‘ri / Noto‘g‘ri', '2 variant'],
  yoz: ['Javob yozish', 'So‘z yoki son'],
  sl: ['Shkala', 'Son tanlash'],
  tr: ['Tartiblash', 'To‘g‘ri tartib'],
  so: ['So‘rovnoma', 'Ballsiz fikr'],
  bu: ['So‘z buluti', 'Ballsiz so‘zlar'],
  og: ['Og‘zaki savol', 'Doskada, ustoz baholaydi'],
};
// 16.12: alohida tur emas — mavjud turning to'ldirilgan ko'rinishi (dvigatel ularni yozma javob va so'rovnoma sifatida o'ynatadi)
const NAMUNA = {
  yoz: [['Bo‘sh joy', 'Gapdagi ___ o‘rni', { q: '___ ' }]],
  so: [['Baholash 1–5', 'Ballsiz shkala', { o: ['1', '2', '3', '4', '5'] }]],
};
const yangiSavol = (tur = 'test') => ({ tur, q: '', o: tur === 'tr' ? ['', '', ''] : ['', '', '', ''], c: 0, w: '', e: '', mn: 0, mx: 100, v: 50, tol: 0, t: null, p: null });
// serverda saqlangan savol → muharrir ko'rinishi
const ochish = x => {
  const tur = x.tur || (x.w ? 'yoz' : x.o?.length === 2 && x.o[0] === 'To‘g‘ri' ? 'tf' : 'test');
  return { ...yangiSavol(tur), ...x, tur };
};

/** korsat(i) — savolga o'tkazadi; saqlangan — oldingi savollar; turlar — ruxsat etilgan savol turlari; ozgar — har o'zgarishda. tayyor() — serverga tayyor ro'yxat. */
export function savolYozish({ saqlangan = [], turlar = Object.keys(SAVOL_TUR), ozgar }) {
  const L = saqlangan.map(ochish);
  const node = h('div.jy-ozlar');
  function savolKarta(x, i) {
    const tur = h('select.kiritma.jy-tur', { 'aria-label': 'Savol turi', onchange: e => (Object.assign(x, yangiSavol(e.target.value), { q: x.q }), qayta()) }, turlar.map(k => [k, SAVOL_TUR[k]]).map(([k, [n]]) => h('option', { value: k, selected: k === x.tur }, n)));
    const matn = h('textarea.kiritma.jy-q', { rows: 2, maxlength: 240, placeholder: 'Savol matni', oninput: e => ((x.q = e.target.value), ozgar()) }, x.q);
    let tana = null;
    if (x.tur === 'test' || x.tur === 'tr' || x.tur === 'so')
      tana = h(
        'div.jy-variantlar',
        x.o.map((v, j) =>
          h(
            'label.jy-var',
            { style: `--r:var(--dt-j${j % 4})` },
            x.tur === 'test' ? h('input', { type: 'radio', name: 'c' + i, checked: x.c === j, 'aria-label': 'To‘g‘ri javob', onchange: () => ((x.c = j), ozgar()) }) : h('span.jy-raqam', x.tur === 'tr' ? j + 1 : shakl(j)),
            h('input.kiritma', { value: v, maxlength: 90, placeholder: x.tur === 'tr' ? j + 1 + '-o‘rin' : 'Variant ' + (j + 1), oninput: e => ((x.o[j] = e.target.value), ozgar()) }),
            x.o.length > (x.tur === 'tr' ? 3 : 2) && h('button.jy-x', { type: 'button', 'aria-label': 'Variantni olib tashlash', onclick: () => (x.o.splice(j, 1), x.c >= x.o.length && (x.c = 0), qayta()) }, ikon('yop', { o: 16 })),
          ),
        ),
        x.o.length < 6 && h('button.jy-plus', { type: 'button', onclick: () => (x.o.push(''), qayta()) }, ikon('plus', { o: 16 }), 'Variant'),
      );
    else if (x.tur === 'tf') tana = h('div.jy-tf', ['To‘g‘ri', 'Noto‘g‘ri'].map((n, j) => h('button.jy-tfb' + (x.c === j ? '.on' : ''), { type: 'button', onclick: () => ((x.c = j), qayta()) }, n)));
    else if (x.tur === 'yoz') tana = h('input.kiritma', { value: x.w, maxlength: 24, placeholder: 'To‘g‘ri javob (bir so‘z yoki son)', oninput: e => ((x.w = e.target.value), ozgar()) });
    else if (x.tur === 'sl')
      tana = h(
        'div.jy-sl',
        [
          ['mn', 'Dan'],
          ['mx', 'Gacha'],
          ['v', 'To‘g‘ri'],
          ['tol', '± yaqin'],
        ].map(([k, n]) => h('label', h('small', n), h('input.kiritma', { type: 'number', value: x[k], oninput: e => ((x[k] = Number(e.target.value)), ozgar()) }))),
      );
    else if (x.tur === 'bu') tana = h('p.jy-izoh', ikon('chat', { o: 16 }), 'Har kim 1-2 so‘z yozadi, doskada bulut bo‘ladi.');
    else if (x.tur === 'og') tana = h('input.kiritma', { value: x.e, maxlength: 300, placeholder: 'Javob (ixtiyoriy, ustoz uchun)', 'aria-label': 'Javob', oninput: e => ((x.e = e.target.value), ozgar()) });
    const vaqtS = h('select.kiritma.jy-kichik', { 'aria-label': 'Shu savol vaqti', onchange: e => ((x.t = e.target.value === '' ? null : Number(e.target.value)), ozgar()) }, h('option', { value: '' }, 'Vaqt: umumiy'), [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 0].map(t => h('option', { value: t, selected: x.t === t }, t ? t + ' s' : 'Vaqtsiz')));
    const ballS =
      x.tur !== 'so' &&
      x.tur !== 'bu' &&
      x.tur !== 'og' &&
      h(
        'select.kiritma.jy-kichik',
        { 'aria-label': 'Shu savol balli', onchange: e => ((x.p = e.target.value === '' ? null : Number(e.target.value)), ozgar()) },
        h('option', { value: '' }, 'Ball: umumiy'),
        [
          [1, 'Oddiy'],
          [2, '×2'],
          [0, 'Ballsiz'],
        ].map(([v, n]) => h('option', { value: v, selected: x.p === v }, n)),
      );
    return h(
      'div.jy-savol',
      h('div.jy-savol__bosh', h('span.jy-n', i + 1), tur, vaqtS, ballS, h('button.jy-x', { type: 'button', 'aria-label': 'Savolni o‘chirish', onclick: () => (L.splice(i, 1), qayta()) }, ikon('yop', { o: 18 }))),
      matn,
      tana,
      (x.tur === 'test' || x.tur === 'tf') && h('input.kiritma', { value: x.e, maxlength: 300, placeholder: 'Izoh (ixtiyoriy): nega shu javob to‘g‘ri', 'aria-label': 'Izoh', oninput: ev => ((x.e = ev.target.value), ozgar()) }),
    );
  }
  // 15.12: tayyor savollar — bazadan yoki AI'dan; bo'sh turgan savol o'rniga tushadi
  const qosh = Y => {
    for (let i = L.length; i--; ) if (!L[i].q.trim()) L.splice(i, 1);
    L.push(...Y.map(ochish));
    qayta();
  };
  const manba =
    turlar.includes('test') &&
    h(
      'div.jy-manba',
      h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => bazadanTanla(qosh) }, ikon('fanlar', { o: 18 }), h('span', 'Bazadan tanlash')),
      h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => aiSavollar(qosh) }, ikon('uchqun', { o: 18 }), h('span', 'AI bilan savol yaratish')),
    );
  const yangi = (k, x) => {
    L.push({ ...yangiSavol(k), ...structuredClone(x || {}) });
    qayta();
    node.querySelector('.jy-savol:last-of-type textarea')?.focus();
  };
  const turT = (n, iz, fn) => h('button.jy-qoshb', { type: 'button', onclick: fn }, ikon('plus', { o: 16 }), h('b', n), h('small', iz));
  function chizOz() {
    mount(node, manba, L.map(savolKarta), h('div.jy-qosh', turlar.map(k => [turT(...SAVOL_TUR[k], () => yangi(k)), (NAMUNA[k] || []).map(([n, iz, x]) => turT(n, iz, () => yangi(k, x)))])));
  }
  const qayta = () => (chizOz(), ozgar());
  // qoralama: matni yoki javobi boshlangan, hali to'liq bo'lmagan savollar ham — «Tekshiruv» ularni jimgina yo'qotmay ko'rsatadi
  const boshlangan = x => x.q.trim() || x.o.some(v => v.trim()) || x.w.trim();
  const tayyor = ({ qoralama } = {}) =>
    L
      .filter(x => (qoralama ? boshlangan(x) : x.q.trim().length >= 3))
      .map(x => {
        const r = { tur: x.tur, q: x.q, ...(x.t != null ? { t: x.t } : {}), ...(x.p != null ? { p: x.p } : {}) };
        if (x.tur === 'test') Object.assign(r, { o: x.o.filter(Boolean), c: x.o[x.c] ? x.o.slice(0, x.c).filter(Boolean).length : -1 });
        if (x.tur === 'tr' || x.tur === 'so') r.o = x.o.filter(Boolean);
        if (x.tur === 'tf') r.c = x.c;
        if (x.tur === 'yoz') r.w = x.w;
        if (x.tur === 'sl') Object.assign(r, { mn: x.mn, mx: x.mx, v: x.v, tol: x.tol });
        if (x.e?.trim()) r.e = x.e.trim();
        return r;
      });
  // qoralama ro'yxatidagi i-savolga o'tish
  const korsat = i => {
    const k = node.querySelectorAll('.jy-savol')[L.indexOf(L.filter(boshlangan)[i])];
    k?.scrollIntoView({ block: 'center' });
    k?.querySelector('textarea')?.focus({ preventScroll: true });
  };
  chizOz();
  return { node, tayyor, korsat };
}
