// N4/N9/N16/N17 (14.12): doskadagi sozlama paneli — o'yin davomida vaqt, ball, tema, musiqa, sahna va savollarni o'zgartirish.
// Server: web.live.cfg { o, sc, qt, del, add, at } — o'tib ketgan savollar o'zgarmaydi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { ikon } from '../ui/ikon.js';
import { KUYLAR, SOZ, musiqa } from '../core/ovoz.js';
import { TEMALAR, temaNamuna } from './doska-tema.js';
import { MEX_SAHNA } from './doska-sahna.js';
import { SAVOL_TUR } from './savol-yozish.js';
import { TUR_IKON } from './doska-turlar.js';

const VAQT = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240];

export function sozlamaPanel(kod, s, { yopildi, ozgardi }) {
  const o = { ...(s.o || {}) };
  const auth = { token: S.token, stok: S.stok, code: kod };
  const holat = h('p.dz-holat', { role: 'status' });
  const savollar = h('div.dz-savollar');
  let qs = [];
  async function yubor(b) {
    holat.textContent = '…';
    const r = await api('web.live.cfg', { ...auth, ...b });
    if (r.err) return void (holat.textContent = r.err === 'q' ? 'Savol to‘liq emas.' : 'Saqlanmadi.');
    holat.textContent = 'Saqlandi ✓';
    Object.assign(o, r.o || {});
    qs = r.qs || qs;
    chizQ();
    chiz();
    ozgardi?.(r);
  }
  const chip = (k, v, matn) => h('button.dz-chip' + (String(o[k]) === String(v) ? '.on' : ''), { type: 'button', onclick: () => yubor({ o: { [k]: v } }) }, matn);
  const almash = (k, matn) => h('label.dz-almash', h('input', { type: 'checkbox', role: 'switch', checked: o[k] !== 0, onchange: e => yubor({ o: { [k]: e.target.checked ? 1 : 0 } }) }), matn);
  const ich = h('div.dz-ich');
  function chiz() {
    mount(
      ich,
      h('h3', ikon('soat', { o: 18 }), 'Savol vaqti'),
      h('div.dz-chiplar', VAQT.map(t => chip('tm', t, t ? t + 's' : '∞'))),
      h('h3', ikon('tanga', { o: 18 }), 'Ball'),
      h('div.dz-chiplar', chip('pt', 1, 'Oddiy'), chip('pt', 2, '×2'), chip('pt', 0, 'Ballsiz')),
      almash('tz', 'Tezlik bonusi'),
      h('label.dz-almash', h('input', { type: 'checkbox', role: 'switch', checked: !!o.sr, onchange: e => yubor({ o: { sr: e.target.checked ? 1 : 0 } }) }), 'Seriya bonusi'),
      almash('pu', 'Kuchaytirgichlar'),
      almash('tel', 'Telefonda savol matni'),
      h('h3', ikon('kubok', { o: 18 }), 'To‘liq reyting'),
      h('div.dz-chiplar', chip('lb', 1, 'Har savol'), chip('lb', 3, 'Har 3 ta'), chip('lb', 0, 'Oxirida')),
      h('h3', ikon('oyna', { o: 18 }), 'Tema'),
      h(
        'div.dz-temalar',
        Object.keys(TEMALAR).map(k => {
          const t = temaNamuna(k);
          return h('button.dz-tema' + (o.tema === k ? '.on' : ''), { type: 'button', title: t.nom, 'aria-label': t.nom, style: { background: t.fon }, onclick: () => yubor({ o: { tema: k } }) }, t.J.map(c => h('i', { style: { background: c } })));
        }),
      ),
      s.o?.rj === 'oddiy' && [h('h3', ikon('oyinlar', { o: 18 }), 'Sahna'), h('select.kiritma', { onchange: e => yubor({ sc: e.target.value }) }, Object.entries(MEX_SAHNA).map(([k, x]) => h('option', { value: k, selected: s.sc === k }, x.nom)))],
      h('h3', ikon('naushnik', { o: 18 }), 'Musiqa va ovoz'),
      h('select.kiritma', { onchange: e => yubor({ o: { mus: e.target.value } }) }, Object.entries(KUYLAR).map(([k, n]) => h('option', { value: k, selected: (o.mus || '') === k }, n))),
      h('label.dz-qator', 'Balandlik', h('input', { type: 'range', min: 0, max: 100, value: Math.round(SOZ.bal * 100), oninput: e => ((SOZ.bal = e.target.value / 100), localStorage.setItem('dy_ovoz_bal', String(SOZ.bal)), musiqa(null), musiqa(o.mus || null)) })),
      h('label.dz-almash', h('input', { type: 'checkbox', role: 'switch', checked: !!SOZ.fx, onchange: e => ((SOZ.fx = e.target.checked ? 1 : 0), localStorage.setItem('dy_ovoz_fx', String(SOZ.fx))) }), 'Effekt ovozlari'),
      h('h3', ikon('qalam', { o: 18 }), 'Savollar'),
      savollar,
      qoshForma(),
    );
  }
  function chizQ() {
    const erk = s.ph === 'lobby' ? 0 : (s.i ?? -1) + 1;
    mount(
      savollar,
      qs.map(x =>
        h(
          'div.dz-savol' + (x.i < erk ? '.otdi' : ''),
          h('span.dz-tur', { title: SAVOL_TUR[x.tur]?.[0] || '' }, TUR_IKON[x.tur] || '◆'),
          h('span.dz-q', x.i + 1 + '. ' + x.q),
          x.i >= erk && [
            h('select.kiritma.dz-kichik', { 'aria-label': 'Vaqt', onchange: e => yubor({ qt: { [x.i]: { t: e.target.value === '' ? null : +e.target.value } } }) }, h('option', { value: '' }, '⏱'), VAQT.map(t => h('option', { value: t, selected: x.t === t }, t ? t + 's' : '∞'))),
            h(
              'select.kiritma.dz-kichik',
              { 'aria-label': 'Ball', onchange: e => yubor({ qt: { [x.i]: { p: +e.target.value } } }) },
              [
                [1, '×1'],
                [2, '×2'],
                [0, '0'],
              ].map(([v, n]) => h('option', { value: v, selected: (x.p ?? 1) === v }, n)),
            ),
            h('button.dz-x', { type: 'button', 'aria-label': 'O‘chirish', onclick: () => yubor({ del: x.i }) }, ikon('yop', { o: 16 })),
          ],
        ),
      ),
    );
  }
  function qoshForma() {
    let tur = 'test';
    const oz = h('div.dz-qosh__v');
    const chizV = () =>
      mount(
        oz,
        tur === 'test' || tur === 'tr' || tur === 'so'
          ? [0, 1, 2, 3].map(j => h('input.kiritma', { name: 'o' + j, placeholder: (tur === 'test' && j === 0 ? '✓ ' : '') + 'Variant ' + (j + 1) }))
          : tur === 'tf'
            ? h('select.kiritma', { name: 'c' }, h('option', { value: 0 }, 'To‘g‘ri'), h('option', { value: 1 }, 'Noto‘g‘ri'))
            : tur === 'yoz'
              ? h('input.kiritma', { name: 'w', placeholder: 'Javob' })
              : tur === 'sl'
                ? ['mn', 'mx', 'v'].map(k => h('input.kiritma', { name: k, type: 'number', placeholder: { mn: 'Dan', mx: 'Gacha', v: 'To‘g‘ri' }[k] }))
                : null,
      );
    chizV();
    return h(
      'form.dz-qosh',
      {
        onsubmit: e => {
          e.preventDefault();
          const f = e.target;
          const v = k => f[k]?.value ?? '';
          const add = { tur, q: v('q') };
          if (tur === 'test' || tur === 'tr' || tur === 'so') {
            add.o = [0, 1, 2, 3].map(j => v('o' + j)).filter(Boolean);
            add.c = 0; // birinchi variant — to'g'ri; o'yinchilarga aralash tartibda
            if (tur === 'test') {
              const k = Math.floor(Math.random() * add.o.length);
              [add.o[0], add.o[k]] = [add.o[k], add.o[0]];
              add.c = k;
            }
          }
          if (tur === 'tf') add.c = +v('c');
          if (tur === 'yoz') add.w = v('w');
          if (tur === 'sl') Object.assign(add, { mn: +v('mn'), mx: +v('mx'), v: +v('v') });
          yubor({ add });
          f.reset();
        },
      },
      h('select.kiritma', { 'aria-label': 'Savol turi', onchange: e => ((tur = e.target.value), chizV()) }, Object.entries(SAVOL_TUR).map(([k, [n]]) => h('option', { value: k }, n))),
      h('input.kiritma', { name: 'q', required: true, minlength: 3, placeholder: 'Yangi savol' }),
      oz,
      h('button.btn.btn--sariq', { type: 'submit' }, ikon('plus', { o: 16 }), 'Qo‘shish'),
    );
  }
  const node = h('aside.dz', { role: 'dialog', 'aria-label': 'Sozlamalar' }, h('header', h('b', 'Sozlamalar'), holat, h('button.dz-x', { type: 'button', 'aria-label': 'Yopish', onclick: () => (node.remove(), yopildi?.()) }, ikon('yop', { o: 20 }))), ich);
  chiz();
  yubor({}); // savollar ro'yxati
  return node;
}
