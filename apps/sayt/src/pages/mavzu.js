// Mavzu sahifasi (P11): O'qish · Mashq · O'yin. Matn eski statik sahifalardan (SEO) /fan/<id>/<t>.json orqali keladi.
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
  const nom = oy[0].title;
  songgiQosh({ nom, url: location.pathname, ikonka: 'maqola' });
  let matn = null;
  try {
    const j = await fetch(`/fan/${p.id}/${p.t}.json`).then(x => (x.ok && /json/.test(x.headers.get('content-type') || '') ? x.json() : null));
    matn = j?.matn || j?.text || null;
  } catch {}
  const fanUrl = '/fanlar/' + f.id;
  return {
    title: nom,
    desc: `${f.n}: ${nom} — mavzu matni, mashq va o'yinlar.`,
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Fanlar', url: '/fanlar' }, { nom: f.n, url: fanUrl }], nom }),
      h('div.qator-amal', tugma('Mashq', { href: '/oyna/mashq/' + p.id + '-' + p.t, ikonka: 'vazifa' }), tugma("O'yin", { tur: 'oq', href: '/oyna/oyin/' + oy[0].id, ikonka: 'oyinlar' })),
      blok(
        "O'qish",
        { id: 'm-oq' },
        matn
          ? h('article.matn-blok', ...String(matn).split(/\n{2,}/).map(x => h('p', x)))
          : bosh({ ikonka: 'maqola', nom: 'Mavzu matni tayyorlanmoqda', matn: "Hozircha mashq va o'yinlar orqali o'rganing." }),
      ),
      blok("Shu mavzu o'yinlari", { id: 'm-oy' }, h('div.ruyxat', ...oy.map(g => qator({ url: '/oyna/oyin/' + g.id, nom: OYIN_TUR[g.type] || "O'yin", izoh: g.n ? g.n + ' savol' : '', ikonka: 'oyinlar' })))),
    ),
  };
}
