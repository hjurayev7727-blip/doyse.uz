// Fan sahifasi (S5, F8): sarlavha + holat, ichki tablar Mavzular · Mashq · O'yinlar · Notes · Dosye.
// Mavzu qatorida 3 amal (P11): O'qish, Mashq, O'yin.
import '../styles/bolimlar.css';
import { h, son } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { fanlar, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, xato, bosh, kirishKerak, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { MASHQLAR, MEXANIKA } from '../data/katalog.js';
import { muqova } from './fanlar.js';
import './fan.css';

const TABLAR = [
  { id: '', nom: 'Mavzular' },
  { id: 'mashq', nom: 'Mashq' },
  { id: 'oyinlar', nom: "O'yinlar" },
  { id: 'notes', nom: 'Notes' },
  { id: 'dosye', nom: 'Dosye' },
];

export default async function fanSahifa({ p }) {
  const [r, o] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  if (r.err) return xato(r.err, () => location.reload());
  const f = r.fans.find(x => x.id === p.id);
  if (!f) return (await import('./topilmadi.js')).default();
  songgiQosh({ nom: f.n, url: '/fanlar/' + f.id, ikonka: 'fanlar' });

  const mavzular = [];
  const by = new Map();
  for (const g of o.list || []) {
    if (g.fan !== f.id) continue;
    if (!by.has(g.t)) {
      by.set(g.t, { t: g.t, nom: g.title, oyinlar: [] });
      mavzular.push(by.get(g.t));
    }
    by.get(g.t).oyinlar.push(g);
  }
  const bolim = p.bolim || '';
  const url = b => '/fanlar/' + f.id + (b ? '/' + b : '');

  const bosh_ = h(
    'header.fan-bosh',
    h('img.fan-bosh__rasm', { src: muqova(f.id), alt: '', width: 160, height: 160, decoding: 'async' }),
    h(
      'div.fan-bosh__matn',
      sarlavha({ yol: [{ nom: 'Fanlar', url: '/fanlar' }, { nom: f.n }], nom: f.n }),
      h(
        'ul.fan-bosh__meta',
        h('li', ikon('fanlar', { o: 16 }), f.kurs + '-kurs'),
        mavzular.length > 0 && h('li', ikon('vazifa', { o: 16 }), son(mavzular.length) + ' ta mavzu'),
        f.q > 0 && h('li', ikon('yordam', { o: 16 }), son(f.q) + ' ta savol'),
        f.st !== 'open' && h('li', h('span.belgi', 'Tez kunda')),
      ),
    ),
  );

  const tab = h(
    'nav.ichki-tab',
    { 'aria-label': 'Fan bo‘limlari' },
    ...TABLAR.map(t => h('a', { href: url(t.id), class: t.id === bolim ? 'faol' : '', 'aria-current': t.id === bolim ? 'page' : null }, t.nom)),
  );

  let ichi;
  if (bolim === '') {
    ichi = mavzular.length
      ? h(
          'ol.mavzular',
          ...mavzular.map((m, i) =>
            h(
              'li.mavzu',
              h('span.mavzu__raqam', String(i + 1)),
              h('div.mavzu__matn', h('h3.mavzu__nom', m.nom), h('span.kichik', m.oyinlar.length + " ta o'yin turi")),
              h(
                'div.mavzu__amal',
                tugma("O'qish", { tur: 'oq', kichik: true, href: `/fanlar/${f.id}/mavzu/${m.t}` }),
                tugma('Mashq', { tur: 'oq', kichik: true, href: `/fanlar/${f.id}/mavzu/${m.t}?mashq=1` }),
                tugma("O'yin", { kichik: true, href: `/fanlar/${f.id}/oyinlar?mavzu=${encodeURIComponent(m.t)}` }),
              ),
            ),
          ),
        )
      : bosh({ ikonka: 'fanlar', nom: 'Mavzular tayyorlanmoqda', matn: "Bu fan bo'yicha mavzular tez orada qo'shiladi. «Xabar bering» — ochilganda Telegramga xabar keladi." });
  } else if (bolim === 'mashq') {
    ichi = h('div.ruyxat', ...MASHQLAR.map(m => qator({ url: `/oyinlar/${m.id}?fan=${f.id}`, nom: m.nom, izoh: m.tavsif, ikonka: m.ikonka, rang: '#1F4FB8' })));
  } else if (bolim === 'oyinlar') {
    ichi = h(
      'div.panjara',
      { style: { '--min': '200px' } },
      ...MEXANIKA.map(m =>
        h(
          'a.oyin-karta',
          { href: `/oyinlar/${m.id}?fan=${f.id}` },
          h('img', { src: m.rasm, alt: '', loading: 'lazy', decoding: 'async', width: 240, height: 160 }),
          h('span.oyin-karta__nom', m.nom),
          h('span.kichik', m.tavsif),
        ),
      ),
    );
  } else if (bolim === 'notes' || bolim === 'dosye') {
    const nom = bolim === 'notes' ? 'Notes — konspektlaringiz' : 'Dosyelarim';
    ichi = kirganmi()
      ? (await import('./fan-shaxsiy.js')).default({ fan: f, bolim })
      : blok(nom, { id: 'fs' }, kirishKerak(bolim === 'notes' ? 'Konspekt yozish' : 'Dosyelarni ko‘rish'));
  }

  return {
    title: f.n,
    desc: `${f.n}: mavzular, mashqlar, testlar va o'yinlar — Doyse.`,
    node: h('div.sahifa', bosh_, tab, ichi),
  };
}
