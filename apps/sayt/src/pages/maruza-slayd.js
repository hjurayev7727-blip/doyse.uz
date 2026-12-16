// 17.12: ma'ruza slaydlari — doska (efir.js, butun ekran 16:9) va talaba telefoni (jonli.js) uchun bitta ko'rinish.
// Uslub — M12/M13 pptx va veb-darsdagidek: oq sahifa, to'q ko'k serif sarlavha, qizil tagsarlavha, oltin chiziq.
// Turlar: t (matn yoki rasmli muqova), kr (kartalar: oddiy | son — katta raqam | raqam — tartib), tb (jadval), iq (iqtibos),
// tl (vaqt chizig'i), fl (ag'darma kartalar), zr (vaqt yo'laklari: to'xtatish/uzilish). Hammasida ixtiyoriy: sub, note, tag (mj|mm).
import './maruza-slayd.css';
import { h } from '../core/dom.js';

export const mp4Url = f => (f.startsWith('/') ? f : '/api/tq/' + f);
const rasmUrl = f => (f.startsWith('/') ? f : '/api/tq/' + f);
const RANG = ['#2a5d7c', '#8e2c4f', '#3d7a2a', '#8a6a1c', '#2f5f9e', '#5a3d8a'];
const TAG = { mj: 'MAJBURIY', mm: 'MUMKIN' };
const PASTEL = ['#e7eef7', '#f7e4ea', '#e5f1e3', '#f6efdc', '#e4eef8', '#ece6f5'];
// **qalin** — matn ichida ajratish (pptx dagi qalin so'zlar)
const qalin = t =>
  String(t || '')
    .split(/\*\*(.+?)\*\*/)
    .map((x, i) => (i % 2 ? h('b', x) : x));
const bosh = g =>
  g.h || g.sub
    ? h('header.md-bosh', h('h2', qalin(g.h)), h('i.md-chz'), g.sub ? h('div.md-sub', g.sub) : null)
    : null;
const burchak = g => (g.tag ? h('span.md-burchak.md-tag--' + g.tag, TAG[g.tag]) : null);
const lenta = () => h('i.md-lenta', h('i'), h('i'), h('i'), h('i'));
const izoh = g => (g.note ? h('p.md-note', { style: { '--i': 9 } }, qalin(g.note)) : null);
const ag = e => e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true'));
// «**Kim?** — matn» yoki «Kim? — matn»: bosh so'z rangli
const qator = t => {
  const m = String(t).match(/^\*?\*?(.{1,60}?)\*?\*?\s+—\s+(.*)$/);
  return m ? [h('b.md-qb', m[1]), ' — ', qalin(m[2])] : qalin(t);
};

function tana(g) {
  if (g.k === 'tl')
    return h('ol.md-tl', (g.it || []).map((y, i) => h('li', { style: { '--i': i } }, h('b', y.d), h('span', qalin(y.t)))));
  if (g.k === 'fl')
    return h('div.md-fl', { style: { '--n': Math.min(4, (g.it || []).length) } }, (g.it || []).map((y, i) => h('button.md-fl__k', { type: 'button', style: { '--i': i, '--c': RANG[i % RANG.length] }, 'aria-pressed': 'false', onclick: ag }, h('span.md-fl__old', h('small', 'bosing'), qalin(y.a)), h('span.md-fl__orqa', qalin(y.b)))));
  if (g.k === 'tb')
    return h('table.md-tb', h('thead', h('tr', g.cols.map(c => h('th', c)))), h('tbody', g.rows.map((r, i) => h('tr', { style: { '--i': i, '--c': PASTEL[i % PASTEL.length] } }, r.map(c => h('td', qalin(c)))))));
  if (g.k === 'iq')
    return h('blockquote.md-iq', h('p', qalin(g.txt)), g.src ? h('cite', '— ' + g.src) : null);
  if (g.k === 'kr') {
    const v = g.v || '';
    const it = g.it || [];
    const st = (y, i) => ({ '--i': i, '--c': RANG[(y.c ?? i) % RANG.length], '--pc': PASTEL[(y.c ?? i) % PASTEL.length] });
    if (v === 'qator')
      return h('div.md-qt', it.map((y, i) => h('div.md-qt__q', { style: st(y, i) }, y.b ? [h('b.md-qb', qalin(y.a)), ' — ', qalin(y.b)] : qator(y.a))));
    if (v === 'bar') {
      const max = Math.max(...it.map(y => +y.w || parseFloat(y.a) || 1));
      return h('div.md-bar', it.map((y, i) => h('div.md-bar__q', { style: st(y, i) }, h('span', qalin(y.b)), h('i', { style: { '--w': ((+y.w || parseFloat(y.a) || 1) * 100) / max + '%' } }, h('b', y.a + (y.u ? ' ' + y.u : ''))))));
    }
    if (v === 'daraxt')
      return h('div.md-dr', { style: { '--n': it.length } }, h('div.md-dr__ildiz', qalin(g.r || '')), h('div.md-dr__shox', it.map((y, i) => h('div.md-dr__k', { style: st(y, i) }, h('h3', qalin(y.a)), y.b ? h('p', qalin(y.b)) : null))));
    if (v === 'ikki')
      return h('div.md-ik', { style: { '--n': it.length } }, it.map((y, i) => h('div.md-ik__u', { style: st(y, i) }, h('h3', qalin(y.a)), h('ul', String(y.b || '').split('\n').filter(Boolean).map((t, j) => h('li', { style: { '--j': j } }, qalin(t)))))));
    return h(
      'div.md-kr' + (v ? '.md-kr--' + v : ''),
      { style: { '--n': (n => (n === 4 ? (v === 'raqam' ? 2 : 4) : Math.min(v === 'son' ? 4 : 3, n)))(it.length) } },
      it.map((y, i) =>
        h(
          'div.md-kr__k',
          { style: st(y, i) },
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
  return L.length > 1 ? h('div.md-qt', L.map((t, i) => h('div.md-qt__q', { style: { '--i': i, '--c': RANG[i % RANG.length], '--pc': PASTEL[i % PASTEL.length] } }, qator(t)))) : L.map(t => h('p.md-lead', qalin(t)));
}

/** Bitta slayd. Rasmli `t` — muqova; `vz` — qorong'i vaziyat; qolganlari — markazdagi sarlavha + tana (+ yonida rasm) + izoh. */
export function slaydKorinish(g) {
  // 17.12 (Sultan): pptx slaydining o'zi — rasm butun slaydni egallaydi, ortiqcha matn yo'q
  if (g.k === 't' && g.img && !g.h && !g.txt) return h('div.md.md--rasm', h('img', { src: rasmUrl(g.img), alt: '', draggable: false }));
  if (g.k === 't' && g.img) {
    const L = String(g.txt || '').split('\n').filter(Boolean);
    return h(
      'div.md.md--muqova',
      h('div.md-muqova__rasm', h('i', { style: { backgroundImage: 'url(' + rasmUrl(g.img) + ')' } })),
      h('div.md-muqova__matn', g.no ? h('small.md-no', g.no) : null, h('h1', qalin(g.h)), g.tag ? h('span.md-tag.md-tag--' + g.tag, TAG[g.tag]) : h('i.md-chiziq'), L.map((t, i) => h('p', { style: { '--i': i } }, qalin(t)))),
      lenta(),
    );
  }
  if (g.k === 'vz') {
    const L = String(g.txt || '').split('\n').filter(Boolean);
    return h(
      'div.md.md--vz',
      g.img ? h('i.md-vz__fon', { style: { backgroundImage: 'url(' + rasmUrl(g.img) + ')' } }) : null,
      h('div.md-vz__matn', g.no ? h('span.md-vz__tag', g.no) : null, h('h2', qalin(g.h)), h('i.md-chz'), L.map((t, i) => h('p', { style: { '--i': i } }, qalin(t)))),
      lenta(),
    );
  }
  const ri = g.img ? g.ri || 'yon' : '';
  const rasm = g.img ? h('div.md-rasm.md-rasm--' + ri, h('i', { style: { backgroundImage: 'url(' + rasmUrl(g.img) + ')' } })) : null;
  const t = tana(g);
  return h(
    'div.md.md--' + (g.k || 't') + (ri ? '.md--r-' + ri : ''),
    burchak(g),
    g.no ? h('small.md-no', g.no) : null,
    bosh(g),
    ri === 'tepa' ? rasm : null,
    ri === 'yon' || ri === 'doira' ? h('div.md-yon', ri === 'doira' ? [rasm, h('div.md-yon__t', t)] : [h('div.md-yon__t', t), rasm]) : t,
    izoh(g),
    lenta(),
  );
}

/** Taqdimot ichidagi so'rov — doskada butun ekran: savol, harfli variantlar, jonli foiz (natija ochilganda to'g'risi yashil). */
export function sorovSlayd(g, c, N, ochiq) {
  const pct = i => (N ? Math.round(((c[i] || 0) * 100) / N) : 0);
  return h(
    'div.md.md--q',
    h('header.md-qbosh', h('div.md-sub', h('span.md-tag.md-tag--q', 'SO‘ROV'), h('span', 'Telefoningizda javob bering')), h('h2', qalin(g.q))),
    h('div.md-q__son', h('b', N), h('small', 'javob')),
    h(
      'div.md-q',
      g.o.map((t, i) => h('div.md-q__v' + (ochiq ? (i === g.c ? '.md-q__v--ok' : '.md-q__v--yoq') : ''), { style: { '--i': i, '--p': pct(i) + '%', '--c': RANG[i % RANG.length] } }, h('i', 'ABCDEF'[i]), h('span', t), h('em', c[i] || 0), h('b', pct(i) + '%'))),
    ),
    lenta(),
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
