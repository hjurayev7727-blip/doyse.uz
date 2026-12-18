// 18.12 (Sultan 5-punkt): chempionat uchun umumiy qismlar — sanoq, toj, bosh sahifa lentasi («Doyse chempioni» + keyingi vaqt / JONLI).
import '../styles/chempionat.css';
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { ikon } from './ikon.js';

export const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const KUN = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
/** Toshkent vaqti bo'yicha hafta kuni nomi */
export const kunNom = t => KUN[new Date(t + 5 * 3600e3).getUTCDay()];
export const bosHarf = s =>
  String(s || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(x => x[0] || '')
    .join('')
    .toUpperCase();

export const soatMatn = t => new Date(t + 5 * 3600e3).toISOString().slice(11, 16);

/** Oltin toj (SVG) */
export const tojBelgi = (o = 34) =>
  h(
    'svg.chm-toj',
    { __svg: 1, viewBox: '0 0 64 48', width: o, height: Math.round((o * 48) / 64), 'aria-hidden': 'true' },
    h('path', { __svg: 1, d: 'M6 40 2 10l16 12L32 2l14 20 16-12-4 30z', fill: 'url(#chmT)', stroke: '#8a5a00', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    h('rect', { __svg: 1, x: 6, y: 40, width: 52, height: 7, rx: 2, fill: '#e6a800', stroke: '#8a5a00', 'stroke-width': 2 }),
    h('circle', { __svg: 1, cx: 32, cy: 26, r: 4, fill: '#d6283a' }),
    h('circle', { __svg: 1, cx: 17, cy: 31, r: 3, fill: '#1f6fd6' }),
    h('circle', { __svg: 1, cx: 47, cy: 31, r: 3, fill: '#2c9a3e' }),
    h('defs', { __svg: 1 }, h('linearGradient', { __svg: 1, id: 'chmT', x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { __svg: 1, offset: 0, 'stop-color': '#ffe27a' }), h('stop', { __svg: 1, offset: 1, 'stop-color': '#ffb800' }))),
  );

/** contest.hall — bir daqiqalik kesh (bosh sahifa va chempionat sahifasi bir so'rov bilan) */
let kesh = null;
export function chHolat() {
  if (kesh && Date.now() - kesh.t < 60e3) return kesh.p;
  const p = api('contest.hall', {}).then(r => (r.err && (kesh = null), r));
  kesh = { t: Date.now(), p };
  return p;
}

/** Sanoq: r.open gacha (server vaqti bilan, telefon soati noto'g'ri bo'lsa ham). katta — 4 ta plitka (kun soat daq son). */
export function chSanoq(r, { katta = false, tugadi } = {}) {
  const farq = (r.now || Date.now()) - Date.now();
  const P = ['kun', 'soat', 'daq', 'son'].map(n => h('span.chm-sn__p', h('b', '0'), h('small', n)));
  const el = katta ? h('div.chm-sn', { role: 'timer' }, ...P) : h('span.chm-sn-q', { role: 'timer' });
  let birinchi = true;
  const tik = () => {
    if (!birinchi && !el.isConnected) return clearInterval(t);
    birinchi = false;
    const s = Math.max(0, Math.floor((r.open - (Date.now() + farq)) / 1000));
    const q = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
    if (katta) q.forEach((v, i) => (P[i].firstChild.textContent = String(v).padStart(2, '0')));
    else el.textContent = q[0] ? q[0] + ' kun ' + q[1] + ' soat' : q[1] ? q[1] + ' soat ' + q[2] + ' daq' : String(q[2]).padStart(2, '0') + ':' + String(q[3]).padStart(2, '0');
    if (s <= 0) (clearInterval(t), tugadi?.());
  };
  const t = setInterval(tik, 1000);
  tik();
  birinchi = true; // birinchi tik sahifaga qo'yilishidan oldin
  return el;
}

/** Bosh sahifa: «Doyse chempioni» lentasi. Yakshanba chempionat paytida — qizil yonib turuvchi JONLI banner. */
export function chempionLenta() {
  const a = h('a.chm-uy', { href: '/chempionat', hidden: true, 'aria-label': 'Yakshanba chempionati' });
  chHolat()
    .then(r => {
      if (r.err) return a.remove();
      const c = r.champ;
      if (r.st === 'open') {
        a.classList.add('chm-uy--jonli');
        a.href = '/musobaqa';
        a.replaceChildren(
          h('span.chm-uy__m', h('span.chm-live', h('i'), 'JONLI · CHEMPIONAT'), h('strong', (r.cnt || 0) + ' kishi bellashmoqda')),
          h('span.chm-uy__tug', 'Qatnashish', ikon('strelka', { o: 16 })),
        );
      } else {
        const bugun = kunNom(r.open) === kunNom(Date.now()) && r.open - Date.now() < 86400e3;
        a.classList.toggle('chm-uy--bugun', bugun);
        a.replaceChildren(
          h('span.chm-uy__av', tojBelgi(26), h('b', c ? bosHarf(c.name) : '?')),
          h('span.chm-uy__m', h('small', c ? 'Doyse chempioni' : 'Yakshanba chempionati'), h('strong', c ? c.name : 'Birinchi chempion bo‘ling')),
          h('span.chm-uy__vaqt', h('small', bugun ? 'Bugun ' + soatMatn(r.open) + ' da' : 'Keyingisiga'), chSanoq(r, { tugadi: () => ((kesh = null), a.replaceWith(chempionLenta())) })),
        );
      }
      a.hidden = false;
    })
    .catch(() => a.remove());
  return a;
}
