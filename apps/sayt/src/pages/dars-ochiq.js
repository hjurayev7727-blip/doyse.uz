// Ochiq dars sahifasi (17.12): doyse.uz/<fan>/<nom> va /darslar — kirmagan odam ham ko'radi; nusxa olish uchun kirish kerak.
import { h } from '../core/dom.js';
import './darsmuharrir.css';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { bosh, sarlavha, tugma, xabarnoma } from '../ui/komponent.js';
import { ulashish } from '../ui/ulashish.js';

const FAN = { jh: 'Jinoyat huquqi', dhn: 'Davlat va huquq nazariyasi', fh: 'Fuqarolik huquqi', kh: 'Konstitutsiyaviy huquq', mah: 'Ma’muriy huquq' };
const YOL = [{ nom: 'Darslar', url: '/darslar' }];
const yoq = () => bosh({ ikonka: 'dars', nom: 'Dars topilmadi', matn: 'Havola eskirgan yoki dars yopilgan bo‘lishi mumkin.', amal: tugma('Barcha darslar', { href: '/darslar' }) });

/** doyse.uz/<fan>/<nom> */
export async function ochiqDars({ p, path }) {
  const fan = path.split('/')[1];
  const r = await apiGet('dars', { fan, sl: p.sl }, { ttl: 15_000 });
  if (r.err) return { title: 'Dars topilmadi', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Dars' }), yoq()) };
  // nom o'zgargan bo'lsa — eski havola yangisiga o'tadi
  if (r.sl && r.sl !== p.sl) bor('/' + r.fk + '/' + r.sl, { almashtir: true });
  const nusxa = async e => {
    if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent('/' + r.fk + '/' + r.sl));
    const b = e.currentTarget;
    b.disabled = true;
    const n = await api('web.dars.nusxa', { token: S.token, id: r.id });
    if (n.ok) return bor('/studiya/dars/' + n.id);
    b.disabled = false;
    xabarnoma(xatoMatni(n.err), 'xato');
  };
  const nom = r.nm;
  return {
    title: nom + ' — ' + (r.fanN || FAN[r.fk] || ''),
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom, amal: ulashish(nom, '/' + r.fk + '/' + r.sl, { oldin: async () => ({ yol: '/' + r.fk + '/' + r.sl, matn: [nom, r.fanN, r.min + ' daqiqa'].filter(Boolean).join(' · ') }) }) }),
      h(
        'section.dm-karta',
        h('p.dm-meta', [r.fanN || FAN[r.fk], r.min + ' daqiqa', r.sg.length + ' bosqich', r.by && 'Creator: ' + r.by].filter(Boolean).join(' · ')),
        h('ol.dm-ulash', ...r.sg.map((s, i) => h('li', h('span.dm-raqam', String(i + 1)), h('strong', s.name), h('small', s.min + ' daqiqa')))),
        tugma('O‘zimga nusxalash', { ikonka: 'plus', onclick: nusxa }),
      ),
    ),
  };
}

/** /darslar va /darslar/<fan> */
export async function darslarRoyxati({ p }) {
  const fan = FAN[p.fan] ? p.fan : '';
  const r = await apiGet('darslar', fan ? { fan } : {}, { ttl: 30_000 });
  const L = r.err ? [] : r.list;
  const royxat = Array.isArray(L) ? L : [];
  const chip = (k, nom) => h('a.chip' + (k === fan ? '.chip--on' : ''), { href: k ? '/darslar/' + k : '/darslar' }, nom);
  return {
    title: 'Ochiq darslar' + (fan ? ' — ' + FAN[fan] : ''),
    node: h(
      'div.sahifa',
      sarlavha({ nom: 'Ochiq darslar', izoh: royxat.length + ' ta dars' }),
      h('div.chiplar', chip('', 'Hammasi'), ...Object.entries(FAN).map(([k, v]) => chip(k, v))),
      royxat.length
        ? h('div.dm-royxat', ...royxat.map(l => h('a.dm-qator', { href: '/' + l.fk + '/' + l.sl }, h('span.dm-qator__matn', h('strong', l.nm), h('small', [FAN[l.fk], l.min ? l.min + ' daqiqa' : ''].filter(Boolean).join(' · '))))))
        : bosh({ ikonka: 'dars', nom: 'Hozircha ochiq dars yo‘q', matn: 'Ustozlar darsni «Ochiq» qilsa, shu yerda ko‘rinadi.' }),
    ),
  };
}
