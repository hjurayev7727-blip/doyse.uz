// N4/N9/N16/N17 (14.12): doskadagi sozlama paneli — o'yin davomida vaqt, ball, tema, musiqa, sahna va savollarni o'zgartirish.
// Server: web.live.cfg { o, sc, qt, del, add, at } — o'tib ketgan savollar o'zgarmaydi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { ikon } from '../ui/ikon.js';
import { KUYLAR, SOZ, musiqa } from '../core/ovoz.js';
import { TEMALAR, temaNamuna } from './doska-tema.js';
import { MEX_SAHNA, avatar } from './doska-sahna.js';
import { jNom, jRang } from './doska-oyinlar.js';
import { SAVOL_TUR } from './savol-yozish.js';
import { TUR_IKON } from './doska-turlar.js';

const VAQT = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240];

// 16.12: sur'at — ustoz boshqaradi, avtomatik yoki har kim o'z tezligida. Lobbyda uchtasi, o'yin ichida — birinchi ikkitasi.
const SURAT = { ustoz: 'Ustoz boshqaradi', avto: 'Avtomatik', ozi: 'O‘z tezligida' };
const bosh = s => ['lobby', 'tan'].includes(s.ph);
export const suratBor = s => s.mode !== 'chain' && !!s.o && !s.o.tel0 && (s.o.rj === 'oddiy' || (s.o.rj === 'self' && bosh(s)));
export function suratTanlov(s, tanla) {
  const hozir = s.o.rj === 'self' ? 'ozi' : s.auto ? 'avto' : 'ustoz';
  return h(
    'div.dz-chiplar',
    { role: 'group', 'aria-label': 'Sur’at' },
    Object.entries(SURAT).map(([k, n]) => (k !== 'ozi' || bosh(s)) && h('button.dz-chip' + (k === hozir ? '.on' : ''), { type: 'button', 'aria-pressed': String(k === hozir), onclick: () => k !== hozir && tanla(k) }, n)),
  );
}

// 16.12: o'yinchilar — bir bosishda boshqa jamoaga, ismni tuzatish, chiqarish. `n` — avatariga bosilgan o'yinchi.
export function oyinchilarPanel(kod, s0, { n = '', ozgardi }) {
  const auth = { token: S.token, stok: S.stok, code: kod };
  const holat = h('p.dz-holat', { role: 'status' });
  const ich = h('div.dz-ich');
  let kalit = '';
  let s = s0;
  let ochiq = ''; // ism tahriri yoki «Chiqarish» tasdig'i ochiq o'yinchi: 'i:Ali' | 'x:Ali'
  async function yubor(a, b) {
    const r = await api('web.live.' + a, { ...auth, ...b });
    holat.textContent = r.err ? { phase: 'Savol yopilgach o‘tkazing.', name: 'Ism juda qisqa.', n: 'O‘yinchi topilmadi.' }[r.err] || 'Saqlanmadi.' : 'Saqlandi ✓';
    ochiq = '';
    if (r.n && b.nom && n === b.n) n = r.n;
    await ozgardi();
    chiz(true);
  }
  function qator(x, N) {
    const t = x.tm ?? x.t;
    if (ochiq === 'i:' + x.n) {
      const inp = h('input.kiritma', { value: x.n, maxlength: 40, 'aria-label': 'Ism' });
      requestAnimationFrame(() => (inp.focus(), inp.select()));
      return h('form.dz-odam', { onsubmit: e => (e.preventDefault(), inp.value.trim() && yubor('oyinchi', { n: x.n, nom: inp.value.trim() })) }, inp, h('button.btn.btn--sariq', { type: 'submit' }, 'Saqlash'));
    }
    return h(
      'div.dz-odam' + (x.n === n ? '.on' : ''),
      { title: x.hn || null }, // asl ism doskada yozilmaydi: laqab ortidagi ismni sinf ko'rmasin
      avatar(x.n, 'ds-av--kichik'),
      h('button.dz-odam__n', { type: 'button', 'aria-label': x.n + ' — ismni tuzatish', onclick: () => ((ochiq = 'i:' + x.n), chiz(true)) }, h('span', x.n), ikon('qalam', { o: 15 })),
      N
        ? Array.from({ length: N }, (_, j) =>
            h('button.dz-jamoa' + (j === t ? '.on' : ''), { type: 'button', style: { '--j': jRang(j) }, title: jNom(s, j), 'aria-label': jNom(s, j), 'aria-pressed': String(j === t), disabled: s.ph === 'q', onclick: () => j !== t && yubor('oyinchi', { n: x.n, tm: j }) }, ikon('tasdiq', { o: 16 })),
          )
        : null,
      ochiq === 'x:' + x.n
        ? h('button.btn.dz-chiqar', { type: 'button', onclick: () => yubor('kick', { n: x.n }) }, 'Chiqarish')
        : h('button.dz-x', { type: 'button', 'aria-label': x.n + ' — chiqarish', onclick: () => ((ochiq = 'x:' + x.n), chiz(true)) }, ikon('yop', { o: 18 })),
    );
  }
  function chiz(majbur) {
    const N = s.mode === 'chain' ? s.teams || 0 : s.o?.jam || 0;
    const L = [...(s.board || [])].sort((a, b) => a.n.localeCompare(b.n));
    const k = JSON.stringify([s.ph === 'q', s.dgs?.jn, L.map(x => [x.n, x.tm ?? x.t])]);
    if (!majbur && (k === kalit || ochiq)) return;
    kalit = k;
    const jam = Array.from({ length: N }, (_, j) => j);
    const soni = j => L.filter(x => (x.tm ?? x.t) === j).length;
    mount(
      ich,
      N ? h('div.dz-jamoalar', jam.map(j => h('span', { style: { '--j': jRang(j) } }, jNom(s, j), h('b', String(soni(j)))))) : null,
      L.map(x => qator(x, N)),
    );
  }
  const node = h('aside.dz.dz--odam', { role: 'dialog', 'aria-label': 'O‘yinchilar' }, h('header', h('b', 'O‘yinchilar'), holat, h('button.dz-x', { type: 'button', 'aria-label': 'Yopish', onclick: () => node.remove() }, ikon('yop', { o: 20 }))), ich);
  chiz(true);
  requestAnimationFrame(() => ich.querySelector('.dz-odam.on')?.scrollIntoView({ block: 'center' }));
  return { node, yangila: yangi => ((s = yangi), chiz()) };
}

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
    if (b.sur) s = { ...s, o: { ...s.o, ...r.o }, auto: b.sur === 'ustoz' ? 0 : 1 };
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
      suratBor(s) && [h('h3', ikon('strelka', { o: 18 }), 'Sur’at'), suratTanlov(s, sur => yubor({ sur }))],
      h('h3', ikon('soat', { o: 18 }), 'Savol vaqti'),
      h('div.dz-chiplar', VAQT.map(t => chip('tm', t, t ? t + 's' : '∞'))),
      h('h3', ikon('tanga', { o: 18 }), 'Ball'),
      h('div.dz-chiplar', chip('pt', 1, 'Oddiy'), chip('pt', 2, '×2'), chip('pt', 0, 'Ballsiz')),
      almash('tz', 'Tezlik bonusi'),
      h('label.dz-almash', h('input', { type: 'checkbox', role: 'switch', checked: !!o.sr, onchange: e => yubor({ o: { sr: e.target.checked ? 1 : 0 } }) }), 'Seriya bonusi'),
      almash('pu', 'Kuchaytirgichlar'),
      almash('tel', 'Telefonda savol matni'),
      h('h3', ikon('kubok', { o: 18 }), 'To‘liq reyting'),
      h('div.dz-chiplar', chip('lb', 1, 'Har savol'), chip('lb', 2, 'Har 2 ta'), chip('lb', 3, 'Har 3 ta'), chip('lb', 5, 'Har 5 ta'), chip('lb', 0, 'Oxirida')),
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
