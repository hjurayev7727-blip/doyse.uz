// O'tkazilgan darslar natijasi (/studiya/natija[/:id], 11.12.2026): eski Creator «Natijalar» va doskadagi yakun oynasi o'rniga.
// Server: web.dars.runs (ro'yxat / bitta: run.rows[].a — har savoldagi belgi, qs — savollar), web.dars.run.del.
import { ushlab } from '../core/harakat.js';
import './darsmuharrir.css';
import './imtihon.css';
import './jonli.css';
import './natija.css';
import { h, sana } from '../core/dom.js';
import { csvYukla } from '../core/csv.js';
import { api, xatoMatni } from '../core/api.js';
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
        : bosh({ ikonka: 'grafik', nom: 'Hali dars o‘tkazilmagan', matn: 'Darsni doskada boshlang — yakunlagach natija shu yerda saqlanadi.', amal: tugma('Ishlarim', { href: '/studiya?tab=mening' }) }),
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
  // 16.12: savol bo'yicha xato ulushi — javob bermagan ham xato; «?» (zanjir xonasi) va «-» (qatnashmagan) hisobga kirmaydi
  const Q = (r.qs || []).map((q, i) => {
    const B = rows.map(x => x.a?.[i]);
    const n = B.filter(v => v && '10.'.includes(v)).length;
    const x = B.filter(v => v === '0' || v === '.').length;
    return { ...q, i, x, foiz: n && !B.includes('?') ? Math.round((100 * x) / n) : rows.length ? Math.round((100 * x) / rows.length) : 0 };
  });
  const qiyin = Q.filter(q => q.x).sort((a, b) => b.foiz - a.foiz || b.x - a.x);
  const chiqqan = rows.some(x => x.f);
  const ogoh = h('p.imt-ogoh', { role: 'status', hidden: true });
  const xatoOyin = async e => {
    const t = e.currentTarget;
    t.disabled = true;
    const M = await api('web.varaq', { token: S.token, run: id, xato: 1 });
    const qs = (M.qs || []).filter(q => q.o && q.c != null && !q.tr).map(q => ({ q: q.q, o: q.o, c: q.c, e: q.e || '' }));
    const x = qs.length ? await api('web.live.new', { token: S.token, stok: S.stok, title: M.title, qs, faqatOz: 1, o: { tm: 20, mk: 'q', mv: qs.length } }) : M.err ? M : { err: 'type' };
    if (x.code) return bor('/doska/' + x.code);
    t.disabled = false;
    ogoh.hidden = false;
    ogoh.textContent = x.err === 'type' ? 'Bu darsda qayta o‘ynaladigan variantli savol yo‘q.' : xatoMatni(x.err);
  };
  const node = h(
    'div.sahifa',
    sarlavha({ yol, nom: run.nm, izoh: [run.ts && sana(run.ts), (run.tags || []).join(', ')].filter(Boolean).join(' · ') }),
    h(
      'div.jl-kp',
      [
        [run.acc + '%', 'aniqlik'],
        [run.n, 'qatnashdi'],
        [Q.length || (run.hard || []).length, Q.length ? 'savol' : 'qiyin savol'],
        [(r.tasks || []).length, 'vazifa'],
      ].map(([a, b]) => h('div.karta', h('strong', String(a)), h('span', b))),
    ),
    qiyin.length
      ? h(
          'section.karta',
          h('h2.h3', 'Eng qiyin savollar'),
          h('ol.nt-qiyin', qiyin.slice(0, 5).map(q => h('li', h('strong', q.foiz + '%'), h('div', h('p', q.q), q.j ? h('p.kichik', 'To‘g‘ri javob: ' + q.j) : null)))),
          h('div.imt-ball__amal', qiyin.some(q => q.o) ? [tugma('Xatolardan o‘yin ochish', { kichik: true, ikonka: 'strelka', onclick: xatoOyin }), tugma('Xatolarni uyga berish', { tur: 'oq', kichik: true, href: '/studiya/vazifa?run=' + id + '&xato=1' })] : null),
          ogoh,
        )
      : (run.hard || []).length ? h('section.karta', h('h2.h3', 'Eng qiyin savollar'), h('ol', run.hard.map(q => h('li', q)))) : null,
    h(
      'section.karta',
      h('h2.h3', 'Jurnal (' + rows.length + ')'),
      rows.length
        ? h('div.dn-jadval__o', h('table.jd', h('thead', h('tr', h('th', '#'), h('th', 'Ism'), h('th', 'To‘g‘ri'), h('th', 'Foiz'), h('th', 'Ball'), chiqqan ? h('th', 'Oynadan chiqish') : null)), h('tbody', rows.map((x, i) => h('tr', h('td', i + 1), h('td', x.n), h('td', x.ok + ' / ' + x.tot), h('td', x.b ?? '—'), h('td', h('strong', x.s ?? '—')), chiqqan ? h('td', x.f ? h('span.belgi.belgi--xato', x.f + ' marta') : '—') : null)))))
        : h('p.kichik', 'Bu darsda javob bergan talaba yo‘q.'),
    ),
    // S54 (13.12): guruh darsi — kelmaganlar «qatnashmadi», vazifa ularga ham boradi
    (r.kelmadi || []).length ? h('section.karta', h('h2.h3', 'Qatnashmadi (' + r.kelmadi.length + ')'), h('p.kichik', 'Uyga vazifa ularga ham yuborildi.'), h('ul.ug-top', r.kelmadi.map(n => h('li', h('span', n), h('span.belgi.belgi--xato', 'qatnashmadi'))))) : null,
    // S30 (13.12): talaba × savol jadvali — eng qiyin savol tepada; Excel (CSV) yuklab olish
    Q.length && rows.length ? jadval(Q, rows) : (run.xato || []).length && rows.length ? jurnalJadval(run, rows) : null,
    ...(r.tasks || []).map(t => h('section.karta', h('h2.h3', 'Vazifa: ' + t.title), String(t.gid).startsWith('n-') ? tugma('Nazoratni kuzatish', { tur: 'oq', kichik: true, href: '/studiya/nazorat/' + t.gid.slice(2) }) : null, h('p.kichik', 'Muddat: ' + sana(t.until) + ' · bajardi: ' + t.done.length), t.done.length ? h('ul.ug-top', t.done.map(d => h('li', h('span', d.n), h('strong', d.b + '%')))) : null)),
    h('div.imt-ball__amal', tugma('Uyga vazifa berish', { href: '/studiya/vazifa?run=' + id, kichik: true, ikonka: 'vazifa' }), tugma('Excelga yuklash', { tur: 'oq', kichik: true, ikonka: 'grafik', onclick: () => excel(run, rows, r.kelmadi || [], Q) }), tugma('Varaqa', { tur: 'oq', kichik: true, ikonka: 'kitob', href: '/studiya/varaq?run=' + id }), tugma('Ishlarim', { tur: 'oq', href: '/studiya?tab=mening', kichik: true }), ochir),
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

const BELGI = { 1: ['✓', 'to‘g‘ri'], 0: ['✗', 'xato'], '.': ['·', 'javobsiz'] };
/** 16.12: talaba × savol — har talabaning to'liq qatori; ustun raqami quyidagi ro'yxatdagi savol */
function jadval(Q, rows) {
  return h(
    'section.karta',
    h('h2.h3', 'Talaba va savollar'),
    h(
      'div.nt-jadval',
      { tabindex: 0, role: 'region', 'aria-label': 'Talaba va savollar jadvali' },
      h(
        'table.jd',
        h('thead', h('tr', h('th', 'Ism'), Q.map(q => h('th', { title: q.q }, q.i + 1)))),
        h(
          'tbody',
          rows.map(x =>
            h(
              'tr',
              h('th', { scope: 'row', title: x.n }, x.n),
              Q.map(q => {
                const b = BELGI[x.a?.[q.i]];
                return b ? h('td.nt-b', { class: 'nt-b--' + x.a[q.i], title: b[1] }, b[0]) : h('td.nt-b');
              }),
            ),
          ),
          h('tr', h('th', 'Xato'), Q.map(q => h('td', q.foiz + '%'))),
        ),
      ),
    ),
    h('details', h('summary', 'Savollar ro‘yxati'), h('ol.nt-qoida.nt-raqam', Q.map(q => h('li', h('p', q.q), q.j ? h('p.kichik', q.j) : null)))),
  );
}

function excel(run, rows, kelmadi, Q) {
  // 15.12: yo'qlama, har o'yin balli va umumiy ball; 16.12: har savol — to'liq (eski natijalarda faqat xatolar)
  const X = Q.length ? Q.map(q => [q.i + 1 + '. ' + q.q, x => BELGI[x.a?.[q.i]]?.[1] || '']) : (run.xato || []).map(q => [q.q, x => (q.k.includes(x.n) ? 'xato' : '')]);
  const O = [...new Set(rows.flatMap(x => (x.bl || []).map(b => b.t)))];
  const bosh = ['#', 'Ism', 'Yo‘qlama ' + (run.ts ? sana(run.ts) : ''), ...O, 'Umumiy ball', 'To‘g‘ri', 'Jami savol', 'Foiz', 'Oynadan chiqish', ...X.map(x => x[0])];
  csvYukla((run.nm || 'dars') + ' natija', [
    bosh,
    ...rows.map((x, i) => [i + 1, x.n, 'keldi', ...O.map(t => (x.bl || []).filter(b => b.t === t).reduce((a, b) => a + b.s, 0)), x.s ?? '', x.ok, x.tot, x.b ?? '', x.f || 0, ...X.map(q => q[1](x))]),
    ...kelmadi.map(n => ['', n, 'kelmadi']),
    ...(Q.length ? [['', 'Xato qilganlar, %', '', ...O.map(() => ''), '', '', '', '', '', ...Q.map(q => q.foiz)]] : []),
  ]);
}
