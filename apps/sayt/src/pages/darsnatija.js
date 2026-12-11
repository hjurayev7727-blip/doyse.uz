// O'tkazilgan darslar natijasi (/studiya/natija[/:id], 11.12.2026): eski Creator «Natijalar» va doskadagi yakun oynasi o'rniga.
// Server o'zgarmaydi: web.dars.runs (ro'yxat / bitta), web.dars.run.del.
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
  let tasdiq = false;
  const ochir = tugma("O'chirish", {
    tur: 'oq',
    kichik: true,
    onclick: async () => {
      if (!tasdiq) return ((tasdiq = true), (ochir.querySelector('span').textContent = 'Rostdan o‘chirilsinmi? Yana bosing'));
      const x = await api('web.dars.run.del', { token: S.token, id });
      if (x.ok) bor('/studiya/natija', { almashtir: true });
    },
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
        ? h('table.jd', h('thead', h('tr', h('th', '#'), h('th', 'Ism'), h('th', 'To‘g‘ri'), h('th', 'Ball'))), h('tbody', rows.map((x, i) => h('tr', h('td', i + 1), h('td', x.n), h('td', x.ok + ' / ' + x.tot), h('td', h('strong', x.b ?? '—'))))))
        : h('p.kichik', 'Bu darsda javob bergan talaba yo‘q.'),
    ),
    ...(r.tasks || []).map(t => h('section.karta', h('h2.h3', 'Vazifa: ' + t.title), h('p.kichik', 'Muddat: ' + sana(t.until) + ' · bajardi: ' + t.done.length), t.done.length ? h('ul.ug-top', t.done.map(d => h('li', h('span', d.n), h('strong', d.b + '%')))) : null)),
    h('div.imt-ball__amal', tugma('Darslarim', { href: '/studiya/darslar', kichik: true }), ochir),
  );
  return { title: 'Natija: ' + run.nm, node };
}
