// Mavzu sahifasi — P66–P70 (12.12, Sultan): «O'qish» (notes) yo'q; mavzuning BARCHA savollari bilan cheksiz mashq
// (har raund yangi aralash, xatolar qaytadi), natija = o'zlashtirilgan %, va mavzuga mos barcha o'yin turlari.
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { api, apiGet } from '../core/api.js';
import { fanlar, songgiQosh } from '../core/malumot.js';
import { sarlavha } from '../ui/komponent.js';
import { ozlashFoiz } from '../core/ozlash.js';
import { DOYSE_MUALLIF, mavzuManba, muallif } from '../ui/ishonch.js';
import { mavzuPanel } from './mavzu-tanlov.js';
import './fan.css';

export default async function mavzu({ p }) {
  const [r, o, bog] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 }), api('mavzu.bog', { fan: p.id, t: p.t })]);
  const f = (r.fans || []).find(x => x.id === p.id);
  const oy = (o.list || []).filter(g => g.fan === p.id && String(g.t) === String(p.t));
  if (!f || !oy.length) return (await import('./topilmadi.js')).default();
  const nom = oy[0].title;
  songgiQosh({ nom, url: location.pathname, ikonka: 'maqola' });
  const savol = oy.find(g => g.type === 'quiz')?.n || 0;
  const foiz = ozlashFoiz(p.id + '-' + p.t, savol);
  const m = { fan: p.id, t: p.t, tur: new Set(oy.map(g => g.type)) };
  return {
    title: nom,
    desc: `${f.n}: ${nom} — barcha savollar bilan mashq va o'yinlar.`,
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Fanlar', url: '/fanlar' }, { nom: f.n, url: '/fanlar/' + f.id }], nom, izoh: [savol && savol + ' ta savol', foiz != null && 'o‘zlashtirildi ' + foiz + '%'].filter(Boolean).join(' · ') }),
      mavzuManba(bog),
      mavzuPanel(m, { savol }),
      muallif({ tuzgan: DOYSE_MUALLIF }),
    ),
  };
}
