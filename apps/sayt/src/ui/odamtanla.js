// Odam tanlash varag'i (Q11/Q12, 12.12): suhbatdoshlar + ism yoki guruh raqami bo'yicha qidiruv. Natija: { id, n } yoki null.
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { ikon } from './ikon.js';
import { harflar } from './qobiq.js';
import { xabarnoma, tugma } from './komponent.js';

export function odamTanla(nom = 'Kimni tanlaysiz?') {
  return new Promise(async ok => {
    let natija = null;
    const ruyxat = h('div.ruyxat', h('p.kichik', 'Yuklanmoqda…'));
    const r0 = await api('y9.rooms', { stok: S.stok });
    const dm = (r0.rooms || []).filter(x => String(x.room || '').startsWith('f:')).map(x => ({ id: x.room.slice(2), n: x.title || 'Suhbatdosh' }));
    const chiz = L =>
      mount(
        ruyxat,
        ...(L.length
          ? L.map(x => h('button.qator', { type: 'button', onclick: () => ((natija = { id: x.id, n: x.n }), d.close()) }, h('span.avatar', harflar(x.n)), h('span.qator__matn', h('span.qator__nom', x.n)), ikon('ong')))
          : [h('p.kichik', 'Ismini yozib qidiring')]),
      );
    let t;
    const izla = h('input.kiritma', {
      type: 'search',
      placeholder: 'Ism yoki guruh raqami',
      'aria-label': 'Odam qidirish',
      oninput: e => {
        clearTimeout(t);
        const q = e.target.value.trim();
        if (q.length < 2) return chiz(dm);
        t = setTimeout(async () => chiz(((await api('ij.find', { stok: S.stok, q })).list || []).map(x => ({ id: x.id, n: x.n }))), 250);
      },
    });
    const d = h('dialog.coin-varaq.odam-varaq', { 'aria-label': nom }, h('div.coin-varaq__bosh', h('strong.h3', nom), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))), izla, ruyxat);
    d.addEventListener('close', () => (d.remove(), ok(natija)));
    document.body.append(d);
    d.showModal();
    chiz(dm);
    izla.focus();
  });
}

const DXATO = { premium: 'Do‘stni duelga chaqirish — Premium. Tasodifiy raqib bilan bepul o‘ynang.', slow: 'Biroz kuting', fan: 'Avval fan tanlang' };

/** Q11: bir bosishda aniq odamga duel chaqiruvi — shaxsiy chatga karta ketadi, o'zi kutish sahifasiga o'tadi. */
export async function duelChaqir(odam) {
  if (!odam) odam = await odamTanla('Kimni duelga chaqirasiz?');
  if (!odam) return;
  const tanlov = await duelSozla(odam);
  if (!tanlov) return;
  const r = await api('duel.new', { stok: S.stok, ...(tanlov.fan ? { fan: tanlov.fan } : {}) });
  if (r.err) return xabarnoma(DXATO[r.err] || xatoMatni(r.err), 'xato');
  const s = await api('y9.say', { stok: S.stok, room: 'f:' + odam.id, duel: r.id });
  xabarnoma(s.ok ? odam.n + ' ga chaqiruv yuborildi' : 'Chaqiruv yaratildi, havolani yuboring', s.ok ? 'ok' : '');
  bor('/duel/' + r.id);
}

/** S39 (13.12): chaqiruvchi fanni tanlaydi (ixtiyoriy) — bir bosishda «Chaqirish» (Q11). Duel turi: Viktorina. */
function duelSozla(odam) {
  return new Promise(async ok => {
    let natija = null;
    const fanSel = h('select.kiritma', { 'aria-label': 'Fan' }, h('option', { value: '' }, 'Joriy fanim'));
    api('duel.fanlar', {}).then(r => (r.list || []).forEach(f => fanSel.append(h('option', { value: f.id }, f.n))));
    const d = h(
      'dialog.coin-varaq.odam-varaq',
      { 'aria-label': 'Duel' },
      h('div.coin-varaq__bosh', h('strong.h3', odam.n + ' bilan duel'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
      h('label.kart-tanlov', h('span', 'Fan'), fanSel),
      h('p.kichik', 'O‘yin turi: Viktorina — 10 savol, kim ko‘p va tez topadi'),
      tugma('Chaqirish', { ikonka: 'oyinlar', onclick: () => ((natija = { fan: fanSel.value }), d.close()) }),
    );
    d.addEventListener('close', () => (d.remove(), ok(natija)));
    document.body.append(d);
    d.showModal();
  });
}
