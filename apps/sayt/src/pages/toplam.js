// To'plamlarim (16.12): markaziy savollar to'plami ro'yxati va o'yin kartasi. Server: web.toplam.* (toplam.mjs).
// Boshlash va tahrir — bitta «Yaratish» yo'li: /jonli/yangi?toplam=<id>.
import './studiya.css';
import { h, mount, sana } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { ushlab } from '../core/harakat.js';
import { DOSKA_NOM, oyBelgi, oyinTanlovi, oyNomi, oyRasm, sinovda } from '../core/darsQurish.js';
import { sekSarlavha, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { oyna } from './savol-manba.js';

const XATO = { max: 'To‘plamlar soni to‘ldi. Keraksizini o‘chiring.', type: 'To‘plamda savol yo‘q.', id: 'To‘plam topilmadi.' };
export const tpXato = e => XATO[e] || xatoMatni(e);
export const tp = (a, b = {}) => api('web.toplam.' + a, { token: S.token, stok: S.stok || undefined, ...b });

export const belgiQator = L => h('span.oy-belgi', ...L.map(([ik, m]) => h('span', ikon(ik, { o: 14 }), m)));
export const belgilar = (oy, n) => belgiQator(oyBelgi(oy, n));

export const DOSKA_OY = ['dg', ...DOSKA_NOM.map(([k]) => 'dg:' + k)];
export const BIRGA_OY = oyinTanlovi().map(([k]) => 'sc:' + k);
/** O'yin kartalari (radio). ol(oy) — tanlanganda. */
export const oyKartalar = (L, tanlangan, n, ol) =>
  h(
    'div.g-format.oy-kartalar',
    { role: 'radiogroup', 'aria-label': 'O‘yin' },
    ...L.map(oy =>
      h(
        'label.g-variant.g-variant--rasm',
        h('input', { type: 'radio', name: 'oy', value: oy, checked: oy === tanlangan, onchange: () => ol(oy) }),
        h('img', { src: oyRasm(oy), alt: '', width: 320, height: 180 }),
        h('span', h('strong', oy === 'dg' ? 'Doskada tanlayman' : oyNomi(oy)), belgilar(oy, n), oy.startsWith('sc:') && sinovda(oy.slice(3)) ? h('span.belgi', 'Sinovda') : null),
      ),
    ),
  );

/** Studiya tepasidagi bo'lim. */
export function toplamlarim() {
  const joy = h('div.dm-royxat.dm-royxat--karta');
  const manbaJoy = h('div');
  let L = [];
  let hammasi = false;
  const amal = async (a, b) => {
    const r = await tp(a, b);
    if (!r.ok) xabarnoma(tpXato(r.err), 'xato');
    return r.ok ? r : null;
  };
  const almash = t => {
    const tanla = async oy => {
      const r = await amal('save', { t: { id: t.id, oy } });
      if (!r) return;
      Object.assign(t, r.t);
      d.close();
      chiz();
      xabarnoma('«' + t.nm + '» endi: ' + oyNomi(oy));
    };
    const n = t.n + (t.sets.length ? 10 : 0); // mavzudan o‘rtacha 10 savol — sehrgardagi hisob bilan bir xil
    const d = oyna('O‘yinni almashtirish', h('div.oy-oyna', h('h3', 'Doskada'), oyKartalar(DOSKA_OY, t.oy, n, tanla), h('h3', 'Telefonlarda birga'), oyKartalar(BIRGA_OY, t.oy || 'sc:quiz', n, tanla)));
    d.classList.add('oy-dialog');
  };
  const qator = t =>
    h(
      'div.dm-qator.ish-qator.tp-qator',
      h('span.dm-qator__ikon', ikon('maqola', { o: 22 })),
      h('a.dm-qator__matn', { href: '/jonli/yangi?toplam=' + t.id }, h('strong', t.nm), h('small', [t.n && t.n + ' ta savol', t.sets.length && t.sets.length + ' ta mavzu', sana(t.ts)].filter(Boolean).join(' · '))),
      h(
        'span.ish-amal',
        h('button.btn.btn--oq.btn--kichik.tp-oyin', { type: 'button', 'aria-label': 'O‘yinni almashtirish: ' + oyNomi(t.oy), onclick: () => almash(t) }, h('img', { src: oyRasm(t.oy), alt: '', width: 32, height: 18 }), h('span', oyNomi(t.oy)), ikon('yangila', { o: 16 })),
        tugma('Boshlash', { href: '/jonli/yangi?toplam=' + t.id + '&qadam=5', kichik: true }),
        tugma('Nusxa', { tur: 'oq', kichik: true, onclick: async () => (await amal('nusxa', { id: t.id })) && yukla() }),
        ushlab(tugma('', { tur: 'oq', kichik: true, ikonka: 'yop', ariaLabel: '«' + t.nm + '» to‘plamini o‘chirish' }), async () => (await amal('del', { id: t.id })) && yukla(), { matn: 'O‘chirish uchun bosib turing' }),
      ),
    );
  const chiz = () =>
    mount(joy, ...(hammasi ? L : L.slice(0, 3)).map(qator), L.length > 3 && !hammasi ? tugma('Hammasi: ' + L.length + ' ta', { tur: 'oq', kichik: true, onclick: () => ((hammasi = true), chiz()) }) : null);
  // ilgari dars yoki o'yin ichida yozilgan savollar — bir bosishda to'plamga
  const chizManba = M =>
    mount(
      manbaJoy,
      M.length
        ? h(
            'details.g-ai',
            h('summary', ikon('dars', { o: 18 }), 'Dars va o‘yinlarimdagi savollar: ' + M.length + ' ta'),
            h(
              'div.dm-royxat',
              ...M.map(m =>
                h(
                  'div.dm-qator.ish-qator',
                  h('span.dm-qator__ikon', ikon(m.id[0] === 'd' ? 'dars' : 'oyinlar', { o: 22 })),
                  h('span.dm-qator__matn', h('strong', m.nm), h('small', m.n + ' ta savol')),
                  h('span.ish-amal', tugma('To‘plamga olish', { tur: 'oq', kichik: true, onclick: async () => (await amal('nusxa', { id: m.id })) && (xabarnoma('To‘plamga olindi'), yukla()) })),
                ),
              ),
            ),
          )
        : null,
    );
  const yukla = async () => {
    const r = await tp('list', { manba: 1 });
    if (!r.ok) return mount(joy, h('p.kichik', tpXato(r.err)));
    L = r.list;
    chiz();
    chizManba(r.manba);
  };
  if (kirganmi()) yukla();
  return h(
    'section',
    sekSarlavha('To‘plamlarim', { id: 'st-tp' }),
    h('a.st-yangi', { href: '/jonli/yangi' }, h('span.st-yangi__ik', ikon('plus', { o: 28 })), h('span', h('strong', 'Yaratish'), h('small', 'Savollar, o‘yin, boshlash')), ikon('ong', { o: 22 })),
    joy,
    manbaJoy,
  );
}
