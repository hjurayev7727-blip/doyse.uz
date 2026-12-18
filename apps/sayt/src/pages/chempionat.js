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

/* ---- keyingi chempionat: katta sanoq ---- */
function sanoq(r) {
  const bugun = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10) === new Date(r.open + 5 * 3600e3).toISOString().slice(0, 10);
  const vaqt = soatMatn(r.open);
  return h(
    'section.chm-keyingi',
    { class: bugun ? 'chm-keyingi--bugun' : '' },
    h('div.chm-keyingi__ust', h('span.chm-teg', ikon('kalendar', { o: 14 }), bugun ? 'Bugun' : 'Keyingi chempionat'), h('strong.chm-keyingi__sana', kunNom(r.open) + ', ' + sanaMatn(new Date(r.open + 5 * 3600e3).toISOString().slice(0, 10)), h('b', vaqt))),
    chSanoq(r, { katta: true, tugadi: () => bor(YOL, { qayta: true }) }),
    h('ul.chm-qoida', h('li', ikon('sertifikat', { o: 16 }), 'Sertifikat formati'), h('li', ikon('tasdiq', { o: 16 }), r.n + ' savol'), h('li', ikon('soat', { o: 16 }), r.min + ' daqiqa'), h('li', ikon('kubok', { o: 16 }), 'Bitta urinish'), h('li', ikon('tanga', { o: 16 }), 'TOP-3 ga coin')),
    h(
      'div.chm-keyingi__amal',
      kirganmi() ? null : tugma('Kirish va qatnashish', { href: '/kirish', ikonka: 'telegram' }),
      h('button.btn.btn--oq.chm-chaqir', { type: 'button', onclick: () => tashqiOch(tgUlash(saytHavola(YOL), 'Yakshanba ' + vaqt + ' da Doyse chempionatida bellashamiz! A+ sertifikat formati, 45 savol. Kim chempion bo‘ladi?')) }, ikon('odamlar', { o: 18 }), 'Do‘stlarni chaqirish'),
    ),
  );
}

/* ---- jonli: qizil yonib turadi ---- */
function jonli(r) {
  return h(
    'section.chm-jonli',
    h('span.chm-live', h('i'), 'JONLI'),
    h('h2', 'Chempionat ketmoqda!'),
    h('p.chm-jonli__son', h('b', son(r.cnt || 0)), ' kishi bellashmoqda'),
    h('div.chm-jonli__tugash', h('span', 'Tugashiga'), chSanoq({ ...r, open: r.close }, { tugadi: () => bor(YOL, { qayta: true }) })),
    h('a.chm-jonli__tug', { href: kirganmi() ? '/imtihon/chempionat' : '/kirish' }, 'Qatnashish', ikon('strelka', { o: 20 })),
  );
}

/* ---- o'z natijam: o'rin va rasmli ulashish ---- */
function menNatija(r) {
  const m = r.my;
  const kun = m.k === 'chemp2911' ? '2026-11-29' : m.k.slice(5, 9) + '-' + m.k.slice(9, 11) + '-' + m.k.slice(11, 13);
  const matn = 'Doyse yakshanba chempionatida ' + (m.orin ? m.orin + '-o‘rin, ' : '') + m.togri + ' / ' + m.jami + ' ball! Sen-chi? Keyingi yakshanba 20:00 da.';
  return h(
    'section.chm-men',
    h('div.chm-men__o', m.orin ? h('b', String(m.orin)) : ikon('soat', { o: 28 }), h('small', m.orin ? 'o‘rin' : 'kutilmoqda')),
    h('div.chm-men__m', h('small', 'Sizning natijangiz · ' + sanaMatn(kun)), h('strong', m.togri + ' / ' + m.jami + ' ball')),
    m.orin ? h('button.chm-men__ul', { type: 'button', onclick: () => rasmUlash({ tur: 'men', ism: S.ism || 'Men', ball: m.togri + ' / ' + m.jami, sana: sanaMatn(kun), orin: m.orin }, matn) }, ikon('ulash', { o: 18 }), 'Ulashish') : null,
  );
}

/* ---- «Doyse chempioni» ---- */
function chempion(c) {
  const matn = 'Doyse chempioni: ' + c.name + ' — ' + ball(c.score) + ' / ' + c.n + ' ball (' + sanaMatn(c.d) + '). Keyingi yakshanba sen ham bellash!';
  return h(
    'section.chm-champ',
    { 'aria-label': 'Doyse chempioni' },
    h('div.chm-champ__nur', { 'aria-hidden': 'true' }),
    h('span.chm-champ__teg', 'Doyse chempioni'),
    h('div.chm-champ__avatar', tojBelgi(), h('span', bosHarf(c.name))),
    h('strong.chm-champ__ism', c.name),
    h('div.chm-champ__stat', h('span', h('b', ball(c.score)), ' / ' + c.n + ' ball'), h('span', sanaMatn(c.d)), h('span', son(c.k) + ' ishtirokchi')),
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
    h('div.chm-sek__bosh', h('h2', sanaMatn(w.d) + ' natijalari'), h('span.chm-sek__iz', son(m.k) + ' ishtirokchi')),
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
          h('summary', h('span.chm-hafta__sana', h('b', sanaMatn(w.d).split('-')[0]), sanaMatn(w.d).split('-')[1]), h('span.chm-hafta__g', tojBelgi(16), h('strong', g.name), h('small', ball(g.score) + ' / ' + m.n + ' · ' + son(m.k) + ' kishi')), ikon('ong', { o: 18, sinf: 'chm-hafta__s' })),
          h('div.chm-hafta__ichi', h('ol.chm-roy', ...m.top.map((x, i) => qator(x, i + 1))), ...w.list.filter(x => x !== m).map(fanBlok)),
        );
      }),
    ),
  );
}

