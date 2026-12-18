// Talaba «Dosyelarim» (/dosye, /dosye/:id, /dosye/:id/xulosa — 11.12.2026): eski #/talaba (Dosye stoli) o'rniga, v21-A ro'yxat uslubida.
// Dosye = ustoz darsi: bosqichlar, uyga vazifalar va o'z natijasi; xulosa — shohsupa va o'z o'rni.
// Server o'zgarmaydi: web.dosye.my, web.dosye.run.
import './imtihon.css';
import './jonli.css';
import './natija.css';
import { h, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, bosh, tugma, xato, qator, blok } from '../ui/komponent.js';
import { TURLAR } from '../core/darsQurish.js';
import { o_ynat } from './oyin.js';

const YOL = [{ nom: 'Dars', url: '/dars' }];
const DAY = 864e5;
const muddat = ms => {
  const d = Math.ceil((ms - Date.now()) / DAY);
  return d <= 0 ? 'bugun' : d === 1 ? 'ertaga' : d + ' kun';
};
/** Vazifa → o'ynash manzili: katalog to'plami, foydalanuvchi o'yini yoki nazorat ishi (n-). */
export const vazifaUrl = gid => ({ 'u-': '/u/', 'n-': '/nazorat/' })[String(gid).slice(0, 2)]?.concat(gid.slice(2)) || '/oyin/' + gid;
const ochiqmi = r => (r.tasks || []).some(t => t.open && t.best == null);

export default async function dosye({ p }) {
  if (!kirganmi()) return { title: 'Dosyelarim', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Dosyelarim' }), kirishKerak('Dosyelaringiz')) };
  if (p.id && p.bolim === 'xulosa') return xulosa(p.id);
  if (p.id && p.bolim === 'xato') return xatolar(p.id);
  const r = await api('web.dosye.my', { token: S.token });
  if (r.err) return { title: 'Dosyelarim', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Dosyelarim' }), xato(r.err)) };
  const runs = r.runs || [];
  if (p.id) {
    const x = runs.find(y => y.id === p.id);
    return x ? bitta(x) : (await import('./topilmadi.js')).default();
  }
  // 18.12 (Sultan karta 5): «Dosyelarim» ro'yxati hamma joydan olindi — vazifalar Profilda
  (await import('../core/router.js')).bor('/kabinet/vazifalar', { almashtir: true });
  return { title: 'Vazifalar', node: h('div') };
}

function royxat(runs, yopiq) {
  const L = runs.filter(x => ochiqmi(x) !== yopiq);
  const T0 = runs.flatMap(x => (x.tasks || []).filter(t => t.open && t.best == null).map(t => ({ ...t, r: x }))).sort((a, b) => a.until - b.until)[0];
  return {
    title: 'Dosyelarim',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: 'Dosyelarim', izoh: 'Ustoz darslarida qatnashganingiz: bosqichlar, uyga vazifa va natijangiz.' }),
      T0
        ? h('section.karta.ug-bosh', h('div', h('strong', 'Uyga vazifa: ' + T0.title), h('p.kichik', T0.r.nm + ' · muddat: ' + muddat(T0.until))), tugma('Bajarish', { href: vazifaUrl(T0.gid), ikonka: 'strelka' }))
        : null,
      h('nav.ichki-tab', { 'aria-label': 'Dosyelar' }, h('a', { href: '/dosye', class: yopiq ? '' : 'faol', 'aria-current': yopiq ? null : 'page' }, 'Ochiq'), h('a', { href: '/dosye?t=yopilgan', class: yopiq ? 'faol' : '', 'aria-current': yopiq ? 'page' : null }, 'Yopilgan')),
      L.length
        ? h('div.ruyxat', ...L.map(x => qator({ url: '/dosye/' + x.id, nom: x.nm, izoh: [x.fanN, x.ust, x.ts && sana(x.ts)].filter(Boolean).join(' · '), ikonka: 'vazifa', belgi: ochiqmi(x) ? 'Vazifa' : x.b != null ? x.b + ' ball' : null })))
        : bosh({ ikonka: 'vazifa', nom: yopiq ? 'Yopilgan dosye yo‘q' : 'Ochiq dosye yo‘q', matn: 'Ustoz darsiga kod bilan qo‘shiling — dars shu yerda saqlanadi.', amal: tugma('Kod bilan kirish', { href: '/kod' }) }),
    ),
  };
}

function bitta(x) {
  const yol = [...YOL, { nom: 'Vazifalar', url: '/kabinet/vazifalar' }];
  const bosqich = (x.sgL || []).filter(s => s.t !== 'uy');
  return {
    title: x.nm,
    node: h(
      'div.sahifa',
      sarlavha({ yol, nom: x.nm, izoh: [x.fanN, x.ust && 'Ustoz: ' + x.ust, x.ts && sana(x.ts)].filter(Boolean).join(' · ') }),
      h(
        'div.jl-kp',
        [
          [x.b ?? '—', 'ball'],
          [x.place ? x.place + '-o‘rin' : '—', x.n + ' ishtirokchi'],
          [(x.acc || 0) + '%', 'sinf aniqligi'],
        ].map(([a, b]) => h('div.karta', h('strong', String(a)), h('span', b))),
      ),
      blok(
        'Uyga vazifa',
        { id: 'ds-v' },
        (x.tasks || []).length
          ? h('div.ruyxat', ...x.tasks.map(t => qator({ url: t.open || t.best == null ? vazifaUrl(t.gid) : undefined, nom: t.title, izoh: t.best != null ? 'Bajarildi: ' + t.best + ' / ' + t.n : t.open ? 'Muddat: ' + muddat(t.until) : 'Muddat o‘tdi', ikonka: 'vazifa', belgi: t.best != null ? Math.round((t.best / Math.max(t.n, 1)) * 100) + '%' : t.open ? 'Bajarish' : 'Qarz' })))
          : h('p.kichik', 'Bu darsga vazifa berilmagan.'),
      ),
      blok('Dars bosqichlari', { id: 'ds-b' }, h('ol.nt-qoida', bosqich.map(s => h('li', h('p', h('strong', s.name), ' · ', TURLAR[s.t]?.[0] || s.t))))),
      h('div.imt-ball__amal', tugma('Dars xulosasi', { href: '/dosye/' + x.id + '/xulosa' }), tugma('Xatolarim ustida ishlash', { tur: 'oq', href: '/dosye/' + x.id + '/xato' })),
    ),
  };
}

async function xulosa(id) {
  const r = await api('web.dosye.run', { token: S.token, id });
  const yol = [...YOL, { nom: 'Vazifalar', url: '/kabinet/vazifalar' }];
  if (r.err) return { title: 'Dars xulosasi', node: h('div.sahifa', sarlavha({ yol, nom: 'Dars xulosasi' }), bosh({ ikonka: 'grafik', nom: 'Natija hali yo‘q', matn: 'Ustoz darsni yakunlagach chiqadi. Javob bermagan bo‘lsangiz, natija yozilmaydi.', amal: tugma('Vazifalar', { href: '/kabinet/vazifalar' }) })) };
  const R = r.run;
  const top = R.top || [];
  const tartib = [top[1], top[0], top[2]].map((x, k) => x && { ...x, o: [2, 1, 3][k] }).filter(Boolean);
  return {
    title: 'Xulosa: ' + R.nm,
    node: h(
      'div.sahifa',
      sarlavha({ yol, nom: R.nm, izoh: 'Dars xulosasi' }),
      tartib.length ? h('div.jl-podium', tartib.map(x => h('div.jl-podium__u', { class: 'jl-podium__u--' + x.o }, h('strong', x.n), h('span', x.b + ' ball'), h('div.jl-podium__t', String(x.o))))) : null,
      h(
        'div.jl-kp',
        [
          [R.place ? R.place + '-o‘rin' : '—', R.n + ' ishtirokchi'],
          [R.b ?? '—', 'ballingiz'],
          [R.acc + '%', 'sinf aniqligi'],
          [(R.hard || []).length, 'qiyin savol'],
        ].map(([a, b]) => h('div.karta', h('strong', String(a)), h('span', b))),
      ),
      (R.hard || []).length ? h('section.karta.imt-tahlil-blok', h('h2.h3', 'Sinf uchun eng qiyin savollar'), h('ol.nt-qoida', R.hard.map(q => h('li', h('p', q))))) : null,
      h('div.imt-ball__amal', tugma('Xatolarim ustida ishlash', { href: R.xn == null || R.xn ? '/dosye/' + id + '/xato' : '/mashq/xatolar' }), tugma('Uyga vazifa', { tur: 'oq', href: '/dosye/' + id })),
    ),
  };
}

/** 16.12: shu darsdagi o'z xatolari — to'g'ri javobi bilan ro'yxat va qayta o'ynash */
async function xatolar(id) {
  const r = await api('web.dosye.run', { token: S.token, id, xato: 1 });
  const nom = 'Xatolarim';
  const yol = [...YOL, { nom: 'Vazifalar', url: '/kabinet/vazifalar' }, ...(r.run ? [{ nom: r.run.nm, url: '/dosye/' + id }] : [])];
  if (r.err) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), xato(r.err)) };
  const L = r.xato || [];
  if (!L.length) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), bosh({ ikonka: 'tasdiq', nom: 'Bu darsda xato yo‘q', matn: 'Boshqa darslardagi xatolaringizni ham takrorlashingiz mumkin.', amal: tugma('Barcha xatolarim', { href: '/mashq/xatolar' }) })) };
  const T = L.filter(q => q.o);
  const ildiz = h(
    'div.sahifa',
    sarlavha({ yol, nom, izoh: r.run.nm }),
    T.length
      ? h(
          'div.imt-ball__amal',
          tugma('Qayta o‘ynash', {
            ikonka: 'strelka',
            onclick: () => o_ynat(ildiz, { m: { nom: r.run.nm, fan: 'u', id }, MAV: new Map(), zanjir: ['quiz'], D: { q: T, p: [], t: [], w: [], o: [], i: {} }, son: { quiz: T.length }, chiqish: '/dosye/' + id + '/xato', natijada: () => {} }),
          }),
        )
      : null,
    h('section.karta.imt-tahlil-blok', h('ol.nt-qoida.nt-raqam', L.map(q => h('li', h('p', h('strong', q.q)), h('p', q.o ? q.o[q.c] : q.j), q.e ? h('p.kichik', q.e) : null)))),
  );
  return { title: nom, node: ildiz };
}
