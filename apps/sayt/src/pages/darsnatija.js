// O'tkazilgan darslar natijasi (/studiya/natija[/:id], 11.12.2026): eski Creator «Natijalar» va doskadagi yakun oynasi o'rniga.
// Server o'zgarmaydi: web.dars.runs (ro'yxat / bitta), web.dars.run.del.
import { ushlab } from '../core/harakat.js';
import './darsmuharrir.css';
import './imtihon.css';
import './jonli.css';
import { h, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, xato } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const YOL = [
  { nom: 'Bosh', url: '/' },
  { nom: 'Studiya', url: '/studiya' },
];

export default async function darsNatija({ p }) {
  if (!kirganmi()) return { title: 'Natijalar', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Natijalar' }), kirishKerak('Dars natijalari')) };
  return p.id ? bitta(p.id) : royxat();
}

async function royxat() {
  const r = await api('web.dars.runs', { token: S.token });
  const nom = "O'tkazilgan darslar";
  if (r.err) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), xato(r.err)) };
  const L = r.runs || [];
  return {
    title: nom,
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom, izoh: 'Doskada o‘tkazilgan har dars: qatnashchilar, aniqlik, qiyin savollar va uyga vazifa.' }),
      L.length
        ? h(
            'div.dm-royxat',
            L.map(x =>
              h(
                'a.dm-qator',
                { href: '/studiya/natija/' + x.id },
                h('span.dm-qator__ikon', ikon('grafik', { o: 22 })),
                h('span.dm-qator__matn', h('strong', x.nm), h('small', [x.n + ' qatnashchi', x.acc + '% aniqlik', (x.tags || []).join(', ')].filter(Boolean).join(' · '))),
                h('span.dm-qator__sana', x.ts ? sana(x.ts) : ''),
                ikon('ong', { o: 18 }),
              ),
            ),
          )
        : bosh({ ikonka: 'grafik', nom: 'Hali dars o‘tkazilmagan', matn: 'Darsni doskada boshlang — yakunlagach natija shu yerda saqlanadi.', amal: tugma('Darslarim', { href: '/studiya/darslar' }) }),
    ),
  };
}

/** Bitta o'tkazish: ko'rsatkichlar, jadval, qiyin savollar, vazifa bajarganlar. Doska yakunida ham shu sahifa ochiladi. */
async function bitta(id) {
  const r = await api('web.dars.runs', { token: S.token, id });
  const yol = [...YOL, { nom: 'Natijalar', url: '/studiya/natija' }];
  if (r.err) return { title: 'Natija', node: h('div.sahifa', sarlavha({ yol, nom: 'Natija topilmadi' }), xato(r.err)) };
  const run = r.run;
  const ochir = ushlab(tugma("Bosib turib o'chirish", { tur: 'oq', kichik: true }), async () => {
    const x = await api('web.dars.run.del', { token: S.token, id });
    if (x.ok) bor('/studiya/natija', { almashtir: true });
  });
  const rows = run.rows || [];
  const node = h(
    'div.sahifa',
    sarlavha({ yol, nom: run.nm, izoh: [run.ts && sana(run.ts), (run.tags || []).join(', ')].filter(Boolean).join(' · ') }),
    h(
      'div.jl-kp',
      [
        [run.acc + '%', 'aniqlik'],
        [run.n, 'qatnashdi'],
        [(run.hard || []).length, 'qiyin savol'],
        [(r.tasks || []).length, 'vazifa'],
      ].map(([a, b]) => h('div.karta', h('strong', String(a)), h('span', b))),
    ),
    (run.hard || []).length ? h('section.karta', h('h2.h3', 'Eng qiyin savollar'), h('ol', run.hard.map(q => h('li', q)))) : null,
    h(
      'section.karta',
      h('h2.h3', 'Jurnal (' + rows.length + ')'),
      rows.length
        ? h('table.jd', h('thead', h('tr', h('th', '#'), h('th', 'Ism'), h('th', 'To‘g‘ri'), h('th', 'Foiz'), h('th', 'Ball'))), h('tbody', rows.map((x, i) => h('tr', h('td', i + 1), h('td', x.n), h('td', x.ok + ' / ' + x.tot), h('td', x.b ?? '—'), h('td', h('strong', x.s ?? '—'))))))
        : h('p.kichik', 'Bu darsda javob bergan talaba yo‘q.'),
    ),
    // S54 (13.12): guruh darsi — kelmaganlar «qatnashmadi», vazifa ularga ham boradi
    (r.kelmadi || []).length ? h('section.karta', h('h2.h3', 'Qatnashmadi (' + r.kelmadi.length + ')'), h('p.kichik', 'Uyga vazifa ularga ham yuborildi.'), h('ul.ug-top', r.kelmadi.map(n => h('li', h('span', n), h('span.belgi.belgi--xato', 'qatnashmadi'))))) : null,
    // S30 (13.12): talaba × savol jadvali — eng qiyin savol tepada; Excel (CSV) yuklab olish
    (run.xato || []).length && rows.length ? jurnalJadval(run, rows) : null,
    ...(r.tasks || []).map(t => h('section.karta', h('h2.h3', 'Vazifa: ' + t.title), h('p.kichik', 'Muddat: ' + sana(t.until) + ' · bajardi: ' + t.done.length), t.done.length ? h('ul.ug-top', t.done.map(d => h('li', h('span', d.n), h('strong', d.b + '%')))) : null)),
    h('div.imt-ball__amal', tugma('Darslarim', { href: '/studiya/darslar', kichik: true }), tugma('Excelga yuklash', { tur: 'oq', kichik: true, ikonka: 'grafik', onclick: () => excel(run, rows, r.kelmadi || []) }), ochir),
  );
  return { title: 'Natija: ' + run.nm, node };
}

/** S30: savollar (eng ko'p xato tepada) × talabalar; ✗ — shu savolda xato qilgan */
function jurnalJadval(run, rows) {
  const Q = run.xato.slice(0, 15);
  return h(
    'section.karta.dn-jadval',
    h('h2.h3', 'Savollar bo‘yicha jurnal'),
    h('p.kichik', 'Eng ko‘p xato qilingan savol tepada. ✗ — talaba shu savolda xato qildi.'),
    h(
      'div.dn-jadval__o',
      h(
        'table.jd',
        h('thead', h('tr', h('th', 'Savol'), h('th', 'Xato'), rows.map(x => h('th.dn-ism', { title: x.n }, x.n.split(' ')[0])))),
        h('tbody', Q.map(q => h('tr', h('td.dn-savol', q.q), h('td', h('strong', q.k.length + ' / ' + rows.length)), rows.map(x => h('td.dn-k', q.k.includes(x.n) ? '✗' : ''))))),
      ),
    ),
  );
}

function excel(run, rows, kelmadi) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const Q = run.xato || [];
  // 15.12: yo'qlama, har o'yin balli va umumiy ball
  const O = [...new Set(rows.flatMap(x => (x.bl || []).map(b => b.t)))];
  const kun = run.ts ? sana(run.ts) : '';
  const satr = [['#', 'Ism', 'Yo‘qlama ' + kun, ...O, 'Umumiy ball', 'To‘g‘ri', 'Jami savol', 'Foiz', ...Q.map(x => x.q)].map(q).join(';')];
  rows.forEach((x, i) => satr.push([i + 1, x.n, 'keldi', ...O.map(t => (x.bl || []).filter(b => b.t === t).reduce((a, b) => a + b.s, 0)), x.s ?? '', x.ok, x.tot, x.b ?? '', ...Q.map(y => (y.k.includes(x.n) ? 'xato' : ''))].map(q).join(';')));
  for (const n of kelmadi) satr.push(['', n, 'kelmadi'].map(q).join(';'));
  const blob = new Blob(['\ufeff' + satr.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: (run.nm || 'dars').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) + '-natija.csv' });
  document.body.append(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}
