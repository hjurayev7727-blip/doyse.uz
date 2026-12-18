// 18.12 (Sultan 5-punkt): «Yakshanba chempionati» — bitta sahifa, oraliq matn sahifasisiz.
// Tepada «Doyse chempioni» (oxirgi yopilgan chempionat 1-o'rni, keyingisi aniqlanguncha turadi), keyingi chempionatgacha sanoq,
// yakshanba 20:00–20:20 da qizil JONLI holat, oxirgi natijalar shohsupasi va avvalgi chempionlar. Server: contest.hall.
// Qatnashish — mavjud /musobaqa test ekrani (contest.get / contest.submit).
import '../styles/chempionat.css';
import { h, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { bor } from '../core/router.js';
import { S, kirganmi } from '../core/sessiya.js';
import { saytHavola } from '../core/havola.js';
import { tashqiOch } from '../core/tg.js';
import { bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { tgUlash, ulashishOch } from '../ui/ulashish.js';
import { chSanoq, OY, kunNom, tojBelgi, bosHarf, soatMatn, rasmUlash } from '../ui/chempion.js';

const YOL = '/chempionat';
const ball = x => String(Math.round(x * 10) / 10);
const sanaMatn = d => {
  const [, m, k] = d.split('-').map(Number);
  return k + '-' + OY[m - 1];
};

export default async function chempionat() {
  const r = await api('contest.hall', { token: S.token });
  const title = 'Yakshanba chempionati';
  if (r.err) return { title, node: h('div.sahifa', bosh({ ikonka: 'kubok', nom: 'Chempionat ochilmadi', matn: xatoMatni(r.err), amal: tugma('Qayta urinish', { onclick: () => bor(YOL, { qayta: true }) }) })) };
  const w = r.weeks?.[0];
  const asosiy = w ? w.list.find(x => x.fan === 'jh') || w.list[0] : null;
  return {
    title,
    desc: 'Har yakshanba 20:00 da Doyse chempionati: bir xil savollar, bir xil vaqt. Doyse chempioni va avvalgi g‘oliblar.',
    node: h(
      'div.sahifa.chm',
      h('header.chm-nom', h('h1', title), ulashTugma('Yakshanba chempionati — Doyse', 'Yakshanba 20:00 da Doyse chempionati: A+ sertifikat formatida 45 savol, 90 daqiqa. Kim chempion bo‘ladi?')),
      r.st === 'open' ? jonli(r) : sanoq(r),
      r.my ? menNatija(r) : null,
      r.champ ? chempion(r.champ) : null,
      asosiy ? shohsupa(w, asosiy) : null,
      r.weeks?.length > 1 ? arxiv(r.weeks.slice(1)) : null,
    ),
  };
}

function ulashTugma(nom, matn) {
  // Telegram'ga to'g'ridan-to'g'ri; uzoq bossa yoki kompyuterda — havola oynasi
  return h('button.chm-ulash', { type: 'button', 'aria-label': 'Ulashish', onclick: ulashishOch(nom, YOL, { oldin: async () => ({ yol: YOL, matn }) }) }, ikon('ulash', { o: 18 }), h('span', 'Ulashish'));
}

/* ---- keyingi chempionat: tungi stadion hero (18.12 Sultan: mayda belgilar ko'p, vau emas) ---- */
const SOVRIN = [
  ['1', 100],
  ['2', 90],
  ['3', 80],
];
function kubokRasm() {
  return h(
    'svg.chm-hero__kubok',
    { __svg: 1, viewBox: '0 0 120 140', 'aria-hidden': 'true' },
    h('defs', { __svg: 1 }, h('linearGradient', { __svg: 1, id: 'chmK', x1: 0, y1: 0, x2: 1, y2: 1 }, h('stop', { __svg: 1, offset: 0, 'stop-color': '#fff3b0' }), h('stop', { __svg: 1, offset: 0.45, 'stop-color': '#ffc400' }), h('stop', { __svg: 1, offset: 1, 'stop-color': '#b97800' }))),
    h('path', { __svg: 1, d: 'M28 14h64v30a32 32 0 0 1-64 0z', fill: 'url(#chmK)', stroke: '#7a4f00', 'stroke-width': 3 }),
    h('path', { __svg: 1, d: 'M28 22H12v8a18 18 0 0 0 18 18M92 22h16v8a18 18 0 0 1-18 18', fill: 'none', stroke: '#ffc400', 'stroke-width': 7, 'stroke-linecap': 'round' }),
    h('path', { __svg: 1, d: 'M52 76h16v22H52z', fill: '#e6a800', stroke: '#7a4f00', 'stroke-width': 3 }),
    h('rect', { __svg: 1, x: 32, y: 98, width: 56, height: 14, rx: 4, fill: 'url(#chmK)', stroke: '#7a4f00', 'stroke-width': 3 }),
    h('rect', { __svg: 1, x: 24, y: 112, width: 72, height: 18, rx: 5, fill: '#2a1f08', stroke: '#7a4f00', 'stroke-width': 3 }),
    h('path', { __svg: 1, d: 'M60 26l5 10 11 1.5-8 7.5 2 11-10-5.5-10 5.5 2-11-8-7.5 11-1.5z', fill: '#fff8d6' }),
    h('path', { __svg: 1, d: 'M38 20c-2 10-1 20 4 28', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.55 }),
  );
}
function sanoq(r) {
  const bugun = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10) === new Date(r.open + 5 * 3600e3).toISOString().slice(0, 10);
  const vaqt = soatMatn(r.open);
  return h(
    'section.chm-hero',
    { class: bugun ? 'chm-hero--bugun' : '' },
    h('span.chm-hero__nur', { 'aria-hidden': 'true' }),
    h('span.chm-hero__nur.chm-hero__nur--2', { 'aria-hidden': 'true' }),
    h('div.chm-hero__yulduz', { 'aria-hidden': 'true' }, ...Array.from({ length: 14 }, (_, i) => h('i', { style: '--x:' + ((i * 37) % 100) + '%;--y:' + ((i * 53) % 70) + '%;--k:' + (i % 5) * 0.6 + 's' }))),
    h(
      'div.chm-hero__ust',
      h('div.chm-hero__mat', h('span.chm-hero__teg', bugun ? h('i') : null, bugun ? 'BUGUN' : 'KEYINGI CHEMPIONAT'), h('strong.chm-hero__kun', bugun ? 'Bugun' : kunNom(r.open)), h('span.chm-hero__sana', sanaMatn(new Date(r.open + 5 * 3600e3).toISOString().slice(0, 10)) + ' · ', h('b', vaqt))),
      kubokRasm(),
    ),
    chSanoq(r, { katta: true, tugadi: () => bor(YOL, { qayta: true }) }),
    h('p.chm-hero__format', 'A+ sertifikat formati · ' + r.n + ' savol · ' + r.min + ' daqiqa'),
    h('div.chm-hero__sovrin', h('small', 'Sovrin'), ...SOVRIN.map(([o, n]) => h('span.chm-medal.chm-medal--' + o, h('b', o), h('span', String(n), h('small', ' coin'))))),
    h(
      'div.chm-hero__amal',
      kirganmi() ? null : tugma('Kirish va qatnashish', { href: '/kirish', ikonka: 'telegram' }),
      h('button.chm-hero__chaqir', { type: 'button', onclick: () => tashqiOch(tgUlash(saytHavola(YOL), 'Yakshanba ' + vaqt + ' da Doyse chempionatida bellashamiz! A+ sertifikat formati, 45 savol. Kim chempion bo‘ladi?')) }, ikon('odamlar', { o: 20 }), 'Do‘stlarni chaqirish'),
    ),
  );
}

/* ---- jonli: qizil efir, tungi arena ---- */
function jonli(r) {
  return h(
    'section.chm-jonli',
    h('span.chm-hero__nur.chm-jonli__nur', { 'aria-hidden': 'true' }),
    h('span.chm-hero__nur.chm-hero__nur--2.chm-jonli__nur', { 'aria-hidden': 'true' }),
    h(
      'div.chm-jonli__ust',
      h('span.chm-jonli__efir', h('i'), 'JONLI EFIR'),
      h('span.chm-jonli__tolqin', { 'aria-hidden': 'true' }, ...Array.from({ length: 5 }, () => h('i'))),
    ),
    h('h2', 'Chempionat', h('br'), 'ketmoqda!'),
    h('div.chm-jonli__son', h('b', son(r.cnt || 0)), h('span', 'kishi hozir', h('br'), 'bellashmoqda')),
    h('div.chm-jonli__tugash', h('small', 'Tugashiga'), chSanoq({ ...r, open: r.close }, { katta: true, tugadi: () => bor(YOL, { qayta: true }) })),
    h('a.chm-jonli__tug', { href: kirganmi() ? '/imtihon/chempionat' : '/kirish' }, 'Hoziroq qatnashish', ikon('strelka', { o: 22 })),
  );
}

/* ---- o'z natijam: foiz halqasi, o'rin medali va rasmli ulashish ---- */
function menNatija(r) {
  const m = r.my;
  const kun = m.k === 'chemp2911' ? '2026-11-29' : m.k.slice(5, 9) + '-' + m.k.slice(9, 11) + '-' + m.k.slice(11, 13);
  const matn = 'Doyse yakshanba chempionatida ' + (m.orin ? m.orin + '-o‘rin, ' : '') + m.togri + ' / ' + m.jami + ' ball! Sen-chi? Keyingi yakshanba 20:00 da.';
  const f = m.jami ? Math.round((m.togri / m.jami) * 100) : 0;
  const R = 34, C = 2 * Math.PI * R;
  const halqa = h(
    'div.chm-men__halqa',
    h('svg', { __svg: 1, viewBox: '0 0 80 80', 'aria-hidden': 'true' }, h('circle', { __svg: 1, cx: 40, cy: 40, r: R, fill: 'none', stroke: 'rgba(255,255,255,.14)', 'stroke-width': 7 }), h('circle', { __svg: 1, cx: 40, cy: 40, r: R, fill: 'none', stroke: '#ffc400', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - f / 100), transform: 'rotate(-90 40 40)' })),
    h('b', f + '%'),
  );
  const medal = m.orin && m.orin <= 3;
  return h(
    'section.chm-men',
    { class: medal ? 'chm-men--medal' : '' },
    halqa,
    h(
      'div.chm-men__m',
      h('small', 'Sizning natijangiz · ' + sanaMatn(kun)),
      h('strong', m.orin ? m.orin + '-o‘rin' : 'Natija kutilmoqda'),
      h('span', h('b', String(m.togri)), ' / ' + m.jami + ' to‘g‘ri javob'),
    ),
    m.orin ? h('button.chm-men__ul', { type: 'button', 'aria-label': 'Natijani rasm bilan ulashish', onclick: () => rasmUlash({ tur: 'men', ism: S.ism || 'Men', ball: m.togri + ' / ' + m.jami, sana: sanaMatn(kun), orin: m.orin }, matn) }, ikon('ulash', { o: 20 })) : null,
  );
}

/* ---- «Doyse chempioni» ---- */
function chempion(c) {
  const matn = 'Doyse chempioni: ' + c.name + ' — ' + ball(c.score) + ' / ' + c.n + ' ball (' + sanaMatn(c.d) + '). Keyingi yakshanba sen ham bellash!';
  return h(
    'section.chm-champ',
    { 'aria-label': 'Doyse chempioni' },
    h('img.chm-champ__fon', { src: '/rasm/chempion/fon.webp', alt: '', 'aria-hidden': 'true', decoding: 'async' }),
    h('span.chm-champ__teg', tojBelgi(22), 'Doyse chempioni'),
    h('strong.chm-champ__ism', c.name),
    h('div.chm-champ__ball', h('b', ball(c.score)), h('span', '/ ' + c.n)),
    h('div.chm-champ__amal', h('button.chm-champ__ulash', { type: 'button', onclick: () => rasmUlash({ tur: 'chempion', ism: c.name, ball: ball(c.score) + ' / ' + c.n, sana: sanaMatn(c.d), k: c.k }, matn) }, ikon('ulash', { o: 18 }), 'Rasm bilan ulashish'), h('button.chm-champ__tg', { type: 'button', 'aria-label': 'Telegramda yuborish', onclick: () => tashqiOch(tgUlash(saytHavola(YOL), matn)) }, ikon('telegram', { o: 18 }))),
  );
}

/* ---- oxirgi chempionat: shohsupa (2-1-3) va 4–10 ---- */
function shohsupa(w, m) {
  const T = m.top;
  const ustun = (x, o) => x && h('li.chm-ss__u', { class: 'chm-ss__u--' + o }, h('span.chm-ss__harf', bosHarf(x.name)), h('strong', x.name), h('small', ball(x.score) + ' ball'), h('div.chm-ss__pog', h('b', String(o))));
  const boshqa = w.list.filter(x => x !== m);
  return h(
    'section.chm-sek',
    h('div.chm-sek__bosh', h('h2', sanaMatn(w.d) + ' natijalari')),
    h('ol.chm-ss', ustun(T[1], 2), ustun(T[0], 1), ustun(T[2], 3)),
    T.length > 3 ? h('ol.chm-roy', { start: 4 }, ...T.slice(3).map((x, i) => qator(x, i + 4))) : null,
    boshqa.length ? h('div.chm-fanlar', ...boshqa.map(f => fanBlok(f))) : null,
  );
}
const qator = (x, o) => h('li.chm-q', h('span.chm-q__o', String(o)), h('span.chm-q__ism', x.name), h('strong', ball(x.score)));
const fanBlok = f => h('details.chm-fan', h('summary', h('span', f.nom), h('span.chm-fan__g', tojBelgi(14), f.top[0]?.name || '—'), ikon('ong', { o: 16 })), h('ol.chm-roy', ...f.top.map((x, i) => qator(x, i + 1))));

/* ---- avvalgi chempionlar ---- */
function arxiv(W) {
  return h(
    'section.chm-sek',
    h('div.chm-sek__bosh', h('h2', 'Avvalgi chempionlar')),
    h(
      'div.chm-arxiv',
      ...W.map(w => {
        const m = w.list.find(x => x.fan === 'jh') || w.list[0];
        const g = m.top[0];
        return h(
          'details.chm-hafta',
          h('summary', h('span.chm-hafta__sana', h('b', sanaMatn(w.d).split('-')[0]), sanaMatn(w.d).split('-')[1]), h('span.chm-hafta__g', tojBelgi(16), h('strong', g.name), h('small', ball(g.score) + ' / ' + m.n + ' ball')), ikon('ong', { o: 18, sinf: 'chm-hafta__s' })),
          h('div.chm-hafta__ichi', h('ol.chm-roy', ...m.top.map((x, i) => qator(x, i + 1))), ...w.list.filter(x => x !== m).map(fanBlok)),
        );
      }),
    ),
  );
}

