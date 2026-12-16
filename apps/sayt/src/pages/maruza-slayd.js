// 17.12: ma'ruza slaydlari — doska (efir.js, butun ekran 16:9) va talaba telefoni (jonli.js) uchun bitta ko'rinish.
// Uslub — M12/M13 pptx va veb-darsdagidek: oq sahifa, to'q ko'k serif sarlavha, qizil tagsarlavha, oltin chiziq.
// Turlar: t (matn yoki rasmli muqova), kr (kartalar: oddiy | son — katta raqam | raqam — tartib), tb (jadval), iq (iqtibos),
// tl (vaqt chizig'i), fl (ag'darma kartalar), zr (vaqt yo'laklari: to'xtatish/uzilish). Hammasida ixtiyoriy: sub, note, tag (mj|mm).
import './maruza-slayd.css';
import { h } from '../core/dom.js';

export const mp4Url = f => (f.startsWith('/') ? f : '/api/tq/' + f);
const rasmUrl = f => (f.startsWith('/') ? f : '/api/tq/' + f);
const RANG = ['#1f3a5f', '#b4233a', '#0f8a5f', '#9a6b12', '#1f5fbf', '#6b3fa0'];
const TAG = { mj: 'MAJBURIY', mm: 'MUMKIN' };
// **qalin** — matn ichida ajratish (pptx dagi qalin so'zlar)
const qalin = t =>
  String(t || '')
    .split(/\*\*(.+?)\*\*/)
    .map((x, i) => (i % 2 ? h('b', x) : x));
const bosh = g =>
  g.h || g.sub || g.tag
    ? h('header.md-bosh', h('h2', qalin(g.h)), g.sub || g.tag ? h('div.md-sub', g.tag ? h('span.md-tag.md-tag--' + g.tag, TAG[g.tag]) : null, g.sub ? h('span', g.sub) : null) : null)
    : null;
const izoh = g => (g.note ? h('p.md-note', { style: { '--i': 9 } }, qalin(g.note)) : null);
const ag = e => e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true'));

function tana(g) {
  if (g.k === 'tl')
    return h('ol.md-tl', (g.it || []).map((y, i) => h('li', { style: { '--i': i } }, h('b', y.d), h('span', qalin(y.t)))));
  if (g.k === 'fl')
    return h('div.md-fl', { style: { '--n': Math.min(4, (g.it || []).length) } }, (g.it || []).map((y, i) => h('button.md-fl__k', { type: 'button', style: { '--i': i }, 'aria-pressed': 'false', onclick: ag }, h('span.md-fl__old', qalin(y.a)), h('span.md-fl__orqa', qalin(y.b)))));
  if (g.k === 'tb')
    return h('table.md-tb', h('thead', h('tr', g.cols.map(c => h('th', c)))), h('tbody', g.rows.map((r, i) => h('tr', { style: { '--i': i } }, r.map(c => h('td', qalin(c)))))));
  if (g.k === 'iq')
    return h('blockquote.md-iq', h('p', qalin(g.txt)), g.src ? h('cite', g.src) : null);
  if (g.k === 'kr') {
    const v = g.v || '';
    return h(
      'div.md-kr' + (v ? '.md-kr--' + v : ''),
      { style: { '--n': ((n) => (n === 4 ? 4 : Math.min(v === 'son' ? 4 : 3, n)))((g.it || []).length) } },
      (g.it || []).map((y, i) =>
        h(
          'div.md-kr__k',
          { style: { '--i': i, '--c': RANG[(y.c ?? i) % RANG.length] } },
          v === 'son' ? [h('strong', y.a), y.u ? h('em', y.u) : null, h('p', qalin(y.b))] : [v === 'raqam' ? h('i', String(i + 1)) : null, h('h3', qalin(y.a)), y.b ? h('p', qalin(y.b)) : null],
        ),
      ),
    );
  }
  if (g.k === 'zr')
    return h(
      'div.md-zr',
      (g.it || []).map((y, i) =>
        h('div.md-zr__q', { style: { '--i': i } }, h('h3', y.a, y.b ? h('small', y.b) : null), h('div.md-zr__y', (y.s || []).map((z, j) => h('i.md-zr--' + (z.c || 'g'), { style: { '--w': z.w + '%', '--j': j } }, z.t)))),
      ),
    );
  const L = String(g.txt || '').split('\n').filter(Boolean);
  return L.length > 1 ? h('ul.md-ul', L.map((t, i) => h('li', { style: { '--i': i } }, qalin(t)))) : L.map(t => h('p.md-lead', qalin(t)));
}

/** Bitta slayd. Rasmli `t` — muqova (rasm o'ngda, matn chapda, pptx dagi kabi); qolganlari — sarlavha + tana + izoh. */
export function slaydKorinish(g) {
  if (g.k === 't' && g.img) {
    const L = String(g.txt || '').split('\n').filter(Boolean);
    return h(
      'div.md.md--muqova',
      h('div.md-muqova__rasm', { style: { backgroundImage: 'url(' + rasmUrl(g.img) + ')' } }),
      h('div.md-muqova__matn', g.no ? h('small.md-no', g.no) : null, h('h1', qalin(g.h)), g.tag ? h('span.md-tag.md-tag--' + g.tag, TAG[g.tag]) : h('i.md-chiziq'), L.map((t, i) => h('p', { style: { '--i': i } }, qalin(t)))),
    );
  }
  return h('div.md.md--' + (g.k || 't'), g.no ? h('small.md-no', g.no) : null, bosh(g), tana(g), izoh(g));
}

/** Taqdimot ichidagi so'rov — doskada butun ekran: savol, harfli variantlar, jonli foiz (natija ochilganda to'g'risi yashil). */
export function sorovSlayd(g, c, N, ochiq) {
  const pct = i => (N ? Math.round(((c[i] || 0) * 100) / N) : 0);
  return h(
    'div.md.md--q',
    h('header.md-bosh', h('div.md-sub', h('span.md-tag.md-tag--q', 'SO‘ROV'), h('span', 'Telefoningizda javob bering')), h('h2', qalin(g.q))),
    h('div.md-q__son', h('b', N), h('small', 'javob')),
    h(
      'div.md-q',
      g.o.map((t, i) => h('div.md-q__v' + (ochiq ? (i === g.c ? '.md-q__v--ok' : '.md-q__v--yoq') : ''), { style: { '--i': i, '--p': pct(i) + '%', '--c': RANG[i % RANG.length] } }, h('i', 'ABCDEF'[i]), h('span', t), h('em', c[i] || 0), h('b', pct(i) + '%'))),
    ),
  );
}

/* ---- 17.12: chempion sertifikati (doska; telefonda — jonli.js) ---- */
export const sertifikat = (ism, dars) =>
  h(
    'div.ef-sert',
    h('small', 'DOYSE · SERTIFIKAT'),
    h('h2', 'Duel turnir chempioni'),
    h('strong', ism),
    h('p', dars),
    h('span', new Date().toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })),
  );
