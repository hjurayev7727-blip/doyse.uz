// P66b + P70 (12.12, Sultan): mavzu bosilganda o'yin tanlash oynasi — barcha o'yin turlari, mavzuning hamma savollari bilan mashq.
// Tanlangan o'yin darhol boshlanadi (P81: zanjir quruvchisiz).
import { h, mount } from '../core/dom.js';
import { MEXANIKA, MEX_TALAB } from '../data/katalog.js';
import { ozlashFoiz } from '../core/ozlash.js';
import { ikon } from '../ui/ikon.js';

const SOZ_FAN = { jh: 1, dhn: 1 };
/** Mavzu uchun mavjud o'yinlar: { fan, t, tur:Set('quiz'|'xotira'|'tasnif') } */
export function mavzuOyinlari(m) {
  const bor = { q: m.tur.has('quiz'), p: m.tur.has('xotira'), t: m.tur.has('tasnif'), w: !!SOZ_FAN[m.fan], o: m.fan === 'xoh' };
  return MEXANIKA.filter(x => x.tur !== 'sinf' && bor[MEX_TALAB[x.id]]);
}

export function mavzuPanel(m, { savol = 0 } = {}) {
  const set = m.fan + '-' + m.t;
  const foiz = ozlashFoiz(set, savol);
  const L = mavzuOyinlari(m);
  return h(
    'div.mt',
    h(
      'a.mt-mashq',
      { href: '/mashq/mavzu?set=' + set },
      h('span.mt-mashq__ik', ikon('vazifa', { o: 26 })),
      h('span.mt-mashq__matn', h('strong', 'Mashq: mavzuning barcha savollari'), h('span.kichik', (savol ? savol + ' ta savol · ' : '') + 'har raund yangi aralash, xatolar qaytadi')),
      foiz != null && h('span.mt-foiz', { style: { '--f': foiz } }, foiz + '%'),
    ),
    h('h3.mt-sar', 'Yoki o‘yin shaklida · ' + L.length + ' ta o‘yin'),
    h(
      'div.mt-tor',
      ...L.map(x =>
        h(
          'a.mt-oyin',
          { href: '/oyin/' + x.id + '?set=' + set + '&go=1' },
          h('img', { src: x.rasm, alt: '', loading: 'lazy', width: 96, height: 64, onerror: e => e.target.remove() }),
          h('strong', x.nom),
          h('span.kichik', x.tavsif),
        ),
      ),
    ),
  );
}

/** Ro'yxatdan mavzu bosilganda — pastdan chiqadigan oyna. */
export function mavzuOyna(m, nom, savol) {
  const d = h(
    'dialog.mt-oyna',
    h('div.mt-oyna__bosh', h('strong', nom), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    mavzuPanel(m, { savol }),
  );
  d.addEventListener('click', e => (e.target === d || e.target.closest('a')) && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

/* ---------- J1/J11/J12 (15.12, Sultan): o'yin → fan → mavzu → darhol boshlanadi ----------
   Zanjir quruvchi Studiyaga ko'chdi. Mavzular raqamli kartalar + o'zlashtirish progressi.
   O'yin uchun mos mavzu ma'lumot turiga qarab aniqlanadi (sinf o'yinlari ham yakka o'ynaladi — savollar bazadan). */
const BOR = (m, fan) => ({ q: m.tur.has('quiz'), p: m.tur.has('xotira'), t: m.tur.has('tasnif'), w: !!SOZ_FAN[fan], o: fan === 'xoh' });
export const oyinMosmi = (o, m) => !!BOR(m, m.fan)[MEX_TALAB[o.id] || 'q'];

/** MAV: Map(fan-t → { id, fan, t, nom, tur:Set, n }). */
export function mavzularYig(list) {
  const MAV = new Map();
  for (const g of list || []) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, fan: g.fan, t: g.t, nom: g.title, tur: new Set(), n: 0 });
    MAV.get(k).tur.add(g.type);
    if (g.type === 'quiz') MAV.get(k).n = g.n || 0;
  }
  return MAV;
}

/** Fan tanlovi + raqamli mavzu kartalari. Bosilganda `/oyin/<id>?set=<fan-t>&go=1`. */
export function mavzuTanlagich(o, { MAV, fanN, joriyFan, yop }) {
  const mos = [...MAV.values()].filter(m => oyinMosmi(o, m));
  const fanlar = [...new Set(mos.map(m => m.fan))];
  if (!mos.length) return h('p.mt-bosh', 'Bu o‘yin uchun savollar hali tayyorlanmoqda.');
  let fan = fanlar.includes(joriyFan) ? joriyFan : fanlar[0];
  const tor = h('ol.mk-tor');
  const chiz = () =>
    tor.replaceChildren(
      ...mos
        .filter(m => m.fan === fan)
        .map((m, i) => {
          const f = ozlashFoiz(m.id, m.n);
          return h(
            'li',
            h(
              'a.mk',
              { href: '/oyin/' + o.id + '?set=' + m.id + '&go=1', onclick: () => yop?.() },
              h('span.mk__n', String(i + 1)),
              h('span.mk__matn', h('strong', m.nom), h('span.kichik', [m.n ? m.n + ' ta savol' : null, f ? f + '% o‘zlashtirildi' : 'Boshlanmagan'].filter(Boolean).join(' · ')), h('span.mk__chiziq', h('i', { style: { width: (f || 0) + '%' } }))),
              h('span.mk__ochir', ikon('strelka', { o: 18 })),
            ),
          );
        }),
    );
  chiz();
  return h(
    'div.mk-tanla',
    fanlar.length > 1 &&
      h(
        'label.mk-fan',
        h('span', 'Fan'),
        h('select.kiritma', { onchange: e => ((fan = e.target.value), chiz()) }, ...fanlar.map(f => h('option', { value: f, selected: f === fan }, fanN.get(f) || f.toUpperCase()))),
      ),
    h('p.mk-izoh', 'Mavzuni bosing — o‘yin darhol boshlanadi'),
    tor,
  );
}

/** O'yin kartasi bosilganda: rasmli sarlavha + fan + mavzular. */
export async function oyinOyna(o, { fanlarYukla, oyinlarYukla, joriyFan }) {
  const [r, L] = await Promise.all([fanlarYukla(), oyinlarYukla()]);
  const fanN = new Map((r.fans || []).map(f => [f.id, f.n]));
  const d = h('dialog.mt-oyna.mk-oyna');
  mount(
    d,
    h(
      'div.mk-bosh',
      { style: { '--mk-rasm': `url(${o.rasm})` } },
      h('div.mk-bosh__matn', h('span.kichik', 'O‘yin'), h('strong', o.nom), o.tavsif && h('span', o.tavsif)),
      h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop')),
    ),
    h('div.mt', mavzuTanlagich(o, { MAV: mavzularYig(L.list), fanN, joriyFan, yop: () => d.close() })),
  );
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
