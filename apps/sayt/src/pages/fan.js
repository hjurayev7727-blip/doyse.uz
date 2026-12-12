// Fan sahifasi (S5, F8): sarlavha + holat, ichki tablar Mavzular · Notes · Dosye.
// K11 (12.12 13:05, Sultan): Mashq va O'yin bitta «Mashq» tabida (mavzu → test yoki o'yin turi); /oyinlar tab manzili shu yerga.
// Mavzular: ro'yxat va o'quv yo'li (M10); har mavzuda 3 amal (M11): O'qish, Mashq, O'yin — hammasi mavzu sahifasining o'sha qismiga.
import '../styles/bolimlar.css';
import { h, son, mount } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { fanlar, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, xato, bosh, kirishKerak, tugma, chiplar } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { bor } from '../core/router.js';
import { muqova } from './fanlar.js';
import './fan.css';

const TABLAR = [
  { id: '', nom: 'Mavzular' },
  { id: 'mashq', nom: 'Mashq' }, // K11 (12.12): mashq va o'yin bitta tabda — mavzu, keyin rejim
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
  if (bolim === 'oyinlar') {
    bor('/fanlar/' + f.id + '/mashq', { almashtir: true });
    return { title: 'Mashq', node: h('div') };
  }
  const url = b => '/fanlar/' + f.id + (b ? '/' + b : '');

  const bosh_ = h(
    'header.fan-bosh',
    h('img.fan-bosh__rasm', { src: muqova(f.id), alt: '', width: 160, height: 160, decoding: 'async', loading: 'eager' }),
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
    // M10: yo'l va ro'yxat ko'rinishi (tanlov eslab qolinadi)
    let kor = localStorage.getItem('dy_mavzu_kor') === 'yol' ? 'yol' : 'royxat';
    const joy = h('div');
    const chiz = () => {
      if (!mavzular.length)
        return mount(joy, bosh({ ikonka: 'fanlar', nom: 'Mavzular tayyorlanmoqda', matn: "Bu fan bo'yicha mavzular tez orada qo'shiladi." }));
      mount(joy, kor === 'yol' ? yolKor(f, mavzular) : royxatKor(f, mavzular));
    };
    const almash = chiplar(
      [{ id: 'royxat', nom: "Ro'yxat" }, { id: 'yol', nom: "O'quv yo'li" }],
      kor,
      v => {
        kor = v;
        localStorage.setItem('dy_mavzu_kor', v);
        chiz();
      },
      { nom: "Ko'rinish" },
    );
    chiz();
    ichi = h(
      'div.mavzu-bolim',
      mavzular.length > 0 && h('div.mavzu-bolim__bosh', h('p.kichik', mavzular.length + ' ta mavzu · har birida O‘qish, Mashq, O‘yin'), almash),
      joy,

    );
  } else if (bolim === 'mashq') {
    ichi = mavzular.length
      ? mashqKor(f, mavzular)
      : bosh({ ikonka: 'oyinlar', nom: 'Mashqlar hali yo‘q', matn: 'Bu fan bo‘yicha savollar tayyorlanmoqda.', amal: tugma('Studiyada AI bilan tuzish', { href: '/studiya/yarat?tur=quiz&mavzu=' + f.id }) });
  } else if (bolim === 'notes' || bolim === 'dosye') {
    const nom = bolim === 'notes' ? 'Notes — konspektlaringiz' : 'Dosyelarim';
    ichi = kirganmi()
      ? (await import('./fan-shaxsiy.js')).default({ fan: f, bolim, mavzular })
      : blok(nom, { id: 'fs' }, kirishKerak(bolim === 'notes' ? 'Konspekt yozish' : 'Dosyelarni ko‘rish'));
  }

  return {
    title: f.n,
    desc: `${f.n}: mavzular, mashqlar, testlar va o'yinlar — Doyse.`,
    node: h('div.sahifa', bosh_, tab, ichi),
  };
}

const mUrl = (f, m, qism) => `/fanlar/${f.id}/mavzu/${m.t}${qism ? '#' + qism : ''}`;

function royxatKor(f, mavzular) {
  return h(
    'ol.mavzular',
    ...mavzular.map((m, i) =>
      h(
        'li.mavzu',
        h('span.mavzu__raqam', String(i + 1)),
        h('div.mavzu__matn', h('h3.mavzu__nom', h('a.mavzu__havola', { href: mUrl(f, m) }, m.nom)), h('span.kichik', m.oyinlar.length + " ta o'yin")),
        h(
          'div.mavzu__amal',
          tugma("O'qish", { tur: 'oq', kichik: true, href: mUrl(f, m, 'm-oq') }),
          tugma('Mashq', { tur: 'oq', kichik: true, href: mUrl(f, m, 'm-mashq') }),
          tugma("O'yin", { tur: 'oq', kichik: true, href: mUrl(f, m, 'm-oy') }),
        ),
      ),
    ),
  );
}

const OYIN_TUR = { quiz: 'Viktorina', tasnif: 'Tasnif', xotira: 'Xotira juftlari' };
/** K11: Mashq tabi — har mavzuda rejim tanlanadi: test yoki o'yin turi. */
function mashqKor(f, mavzular) {
  return h(
    'ol.mavzular',
    ...mavzular.map((m, i) =>
      h(
        'li.mavzu',
        h('span.mavzu__raqam', String(i + 1)),
        h('div.mavzu__matn', h('h3.mavzu__nom', h('a.mavzu__havola', { href: mUrl(f, m) }, m.nom))),
        h(
          'div.mavzu__amal',
          tugma('Test', { kichik: true, href: mUrl(f, m, 'm-mashq') }),
          ...m.oyinlar.map(g => tugma(OYIN_TUR[g.type] || "O'yin", { tur: 'oq', kichik: true, href: '/oyin/' + g.id })),
        ),
      ),
    ),
  );
}

/** M10: o'quv yo'li — mavzular ketma-ket tugunlar; tugun bosilsa mavzu sahifasi. */
function yolKor(f, mavzular) {
  return h(
    'ol.yol',
    ...mavzular.map((m, i) =>
      h(
        'li.yol__qadam',
        { class: i % 2 ? 'yol__qadam--ong' : '' },
        h('a.yol__tugun', { href: mUrl(f, m), 'aria-label': `${i + 1}-mavzu: ${m.nom}` }, String(i + 1)),
        h('a.yol__nom', { href: mUrl(f, m) }, m.nom),
      ),
    ),
  );
}
