// Fan sahifasi (S5, F8): sarlavha + holat, ichki tablar Mavzular · Notes · Dosye.
// K11 (12.12 13:05, Sultan): Mashq va O'yin bitta «Mashq» tabida (mavzu → test yoki o'yin turi); /oyinlar tab manzili shu yerga.
// Mavzular: ro'yxat va o'quv yo'li (M10); har mavzuda 3 amal (M11): O'qish, Mashq, O'yin — hammasi mavzu sahifasining o'sha qismiga.
import '../styles/bolimlar.css';
import { h, son, mount } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { fanlar, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, xato, bosh, kirishKerak, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { bor } from '../core/router.js';
import { muqova } from './fanlar.js';
import './fan.css';
import { mavzuOyna } from './mavzu-tanlov.js';
import { ozlashFoiz } from '../core/ozlash.js';

// P66–P70 (12.12, Sultan): Notes tabi va mavzudagi «O'qish» yo'q; Mashq/O'yin alohida tab emas —
// mavzu bosilganda o'yin tanlash oynasi (barcha o'yin turlari + mavzuning hamma savollari bilan cheksiz mashq).
// U8 (13.12): bitta qator tab — O'quv yo'li · Ro'yxat · Dosye (ichma-ich ikkinchi qator yo'q)

export default async function fanSahifa({ p, query }) {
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
    if (g.type === 'quiz') by.get(g.t).savol = g.n || 0;
    // 17.12 (Sultan karta 2/13): ko'rsatiladigan son — bazadagi haqiqiy savollar (jami), viktorinadagi 10 ta emas
    if (g.jami) by.get(g.t).jami = Math.max(by.get(g.t).jami || 0, g.jami);
  }
  const bolim = p.bolim || '';
  if (bolim === 'oyinlar' || bolim === 'mashq' || bolim === 'notes') {
    bor('/fanlar/' + f.id, { almashtir: true });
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

  const qk = query?.get?.('k') || query?.k;
  if (qk === 'royxat' || qk === 'yol') localStorage.setItem('dy_mavzu_kor2', qk);
  const korTanlov = localStorage.getItem('dy_mavzu_kor2') === 'royxat' ? 'royxat' : 'yol'; // Q30: yo'l — asosiy
  // 18.12 (Sultan karta 11): O'quv yo'li / Ro'yxat / Dosye tablari yo'q — o'quv yo'li, ko'rinish kichik belgi bilan almashadi, Dosyelarim pastda
  const korBelgi = h(
    'a.ibtn.fan-kor',
    { href: url('') + '?k=' + (korTanlov === 'yol' ? 'royxat' : 'yol'), 'aria-label': korTanlov === 'yol' ? "Ro'yxat ko'rinishi" : "O'quv yo'li ko'rinishi", title: korTanlov === 'yol' ? "Ro'yxat ko'rinishi" : "O'quv yo'li ko'rinishi" },
    ikon(korTanlov === 'yol' ? 'menyu' : 'grafik', { o: 20 }),
  );
  const ichi = mavzular.length
    ? h('div.mavzu-bolim', h('div.mavzu-bolim__bosh', h('p.kichik.mavzu-bolim__iz', mavzular.length + ' ta mavzu'), korBelgi), korTanlov === 'yol' ? yolKor(f, mavzular) : royxatKor(f, mavzular))
    : bosh({ ikonka: 'fanlar', nom: 'Mavzular tayyorlanmoqda', matn: "Bu fan bo'yicha mavzular tez orada qo'shiladi." });
  const dosye = kirganmi() ? (await import('./fan-shaxsiy.js')).default({ fan: f, bolim: 'dosye', mavzular }) : null;
  if (bolim === 'dosye') setTimeout(() => document.getElementById('fs')?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 400);

  return {
    title: f.n,
    desc: `${f.n}: mavzular, mashqlar, testlar va o'yinlar — Doyse.`,
    node: h('div.sahifa', bosh_, ichi, dosye),
  };
}

const mUrl = (f, m, qism) => `/fanlar/${f.id}/mavzu/${m.t}${qism ? '#' + qism : ''}`;

const mOch = (f, m) => e => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  mavzuOyna({ fan: f.id, t: m.t, tur: new Set(m.oyinlar.map(g => g.type)) }, m.nom, m.savol);
};

/** 15.12 (Sultan): har mavzuda ikkita aniq tugma — o'qish va test. */
const mAmal = (f, m) =>
  h(
    'div.mavzu__amal',
    tugma('O‘qish', { kichik: true, tur: 'oq', href: mUrl(f, m), ikonka: 'maqola' }),
    m.savol > 0 && tugma('Test', { kichik: true, href: `/mashq/mavzu?set=${f.id}-${m.t}`, ikonka: 'vazifa' }),
  );

/** P69: mavzu ostida savollar soni va natijam (o'zlashtirilgan %); bosilganda o'yin tanlash oynasi (P70). */
function royxatKor(f, mavzular) {
  const keyingi = mavzular.findIndex(m => !(ozlashFoiz(f.id + '-' + m.t, m.savol) >= 80));
  return h(
    'ol.mavzular',
    ...mavzular.map((m, i) => {
      const foiz = ozlashFoiz(f.id + '-' + m.t, m.savol);
      return h(
        'li.mavzu',
        { class: 'mavzu--bosiladi' + (i === keyingi ? ' mavzu--keyingi' : ''), onclick: e => !e.target.closest('a') && mOch(f, m)(e) },
        h('span.mavzu__raqam', { class: foiz >= 80 ? 'mavzu__raqam--tayyor' : '' }, foiz >= 80 ? ikon('tasdiq', { o: 16 }) : String(i + 1)),
        h(
          'div.mavzu__matn',
          h('h3.mavzu__nom', h('a.mavzu__havola', { href: mUrl(f, m), onclick: mOch(f, m) }, m.nom)),
          h('span.kichik', [m.savol ? (m.jami || m.savol) + ' ta savol' : null, foiz != null && foiz > 0 ? 'o‘zlashtirildi ' + foiz + '%' : 'hali boshlanmagan'].filter(Boolean).join(' · ')),
          foiz > 0 && h('span.mavzu__chiziq', h('i', { style: { width: foiz + '%' } })),
        ),
        mAmal(f, m),
      );
    }),
  );
}

/** M10 + U21 (13.12): o'quv yo'li — bitta to'g'ri chiziq, nom o'ngda; holat rangi: o'zlashtirilgan yashil, joriy sariq, qolgani kulrang. */
function yolKor(f, mavzular) {
  const foizlar = mavzular.map(m => ozlashFoiz(f.id + '-' + m.t, m.savol) || 0);
  const keyingi = foizlar.findIndex(x => x < 80);
  return h(
    'ol.yol',
    ...mavzular.map((m, i) => {
      const holat = foizlar[i] >= 80 ? 'tayyor' : i === keyingi ? 'joriy' : 'kutmoqda';
      return h(
        'li.yol__qadam',
        { class: 'yol__qadam--' + holat },
        h('a.yol__tugun', { href: mUrl(f, m), onclick: mOch(f, m), 'aria-label': `${i + 1}-mavzu: ${m.nom}` }, holat === 'tayyor' ? ikon('tasdiq', { o: 20 }) : String(i + 1)),
        h(
          'a.yol__nom',
          { href: mUrl(f, m), onclick: mOch(f, m) },
          m.nom,
          h('small', holat === 'tayyor' ? 'O‘zlashtirildi' : foizlar[i] > 0 ? 'O‘zlashtirildi ' + foizlar[i] + '%' : m.savol ? (m.jami || m.savol) + ' ta savol' : ''),
        ),
        mAmal(f, m),
      );
    }),
  );
}
