// Mavzu sahifasi (M11): O'qish → Mashq → O'yin. Tushunchalar /fan/<id>/<t>.json dan (scripts/eski.mjs, SEO sahifalar bilan bir manba).
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { fanlar, songgiQosh } from '../core/malumot.js';
import { sarlavha, tugma, bosh, blok, qator } from '../ui/komponent.js';

const OYIN_TUR = { quiz: 'Viktorina', tasnif: 'Tasnif', xotira: 'Xotira juftlari' };

export default async function mavzu({ p }) {
  const [r, o] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  const f = (r.fans || []).find(x => x.id === p.id);
  const oy = (o.list || []).filter(g => g.fan === p.id && String(g.t) === String(p.t));
  if (!f || !oy.length) return (await import('./topilmadi.js')).default();
  let matn = null;
  try {
    matn = await fetch(`/fan/${p.id}/${p.t}.json`).then(x => (x.ok && /json/.test(x.headers.get('content-type') || '') ? x.json() : null));
  } catch {}
  const nom = matn?.nom || oy[0].title;
  songgiQosh({ nom, url: location.pathname, ikonka: 'maqola' });
  const fanUrl = '/fanlar/' + f.id;
  const tush = matn?.tushunchalar || [];
  return {
    title: nom,
    desc: `${f.n}: ${nom} — asosiy tushunchalar, mashq va o'yinlar.`,
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Fanlar', url: '/fanlar' }, { nom: f.n, url: fanUrl }], nom, izoh: [tush.length && tush.length + ' ta tushuncha', matn?.savollar && matn.savollar + ' ta savol'].filter(Boolean).join(' · ') }),
      blok(
        "1. O'qish",
        { id: 'm-oq', izoh: 'Asosiy tushunchalar va ularning ta’rifi' },
        tush.length
          ? h('dl.tushuncha', ...tush.flatMap(k => [h('dt', k.f), h('dd', k.b)]))
          : bosh({ ikonka: 'maqola', nom: 'Mavzu matni tayyorlanmoqda', matn: "Hozircha mashq va o'yinlar orqali o'rganing." }),
      ),
      blok(
        '2. Mashq',
        { id: 'm-mashq', izoh: 'Mavzu savollari, har biriga izoh bilan' },
        h('div.karta.qator-amal', h('p', matn?.savollar ? `${matn.savollar} ta savoldan mashq: xato qilganingiz qayta chiqadi.` : 'Mavzu savollaridan mashq.'), tugma('Mashqni boshlash', { href: '/mashq/mavzu?set=' + p.id + '-' + p.t, ikonka: 'vazifa' })),
      ),
      blok("3. O'yin", { id: 'm-oy', izoh: "Shu mavzu savollari o'yin shaklida" }, h('div.ruyxat', ...oy.map(g => qator({ url: '/oyin/' + g.id, nom: OYIN_TUR[g.type] || "O'yin", izoh: g.n ? g.n + ' savol' : '', ikonka: 'oyinlar' })))),
    ),
  };
}
