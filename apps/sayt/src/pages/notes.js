// Mavzu konspekti (/notes/:set, 11.12.2026): eski #/konspekt/<set> o'rniga. Manba — mavzu viktorinasidagi izohlar (qoidalar) va manbalar.
import './imtihon.css';
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { fanlar } from '../core/malumot.js';
import { sarlavha, bosh, tugma, qator } from '../ui/komponent.js';

export default async function notes({ p }) {
  const set = String(p.set || '');
  const [fan, t] = [set.split('-')[0], set.split('-').slice(1).join('-')];
  const [F, R] = await Promise.all([fanlar().catch(() => ({ fans: [] })), apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}))]);
  const f = (F.fans || []).find(x => x.id === fan);
  const G = (R.list || []).filter(g => g.fan === fan && g.t === t);
  const yol = [{ nom: 'Fanlar', url: '/fanlar' }, ...(f ? [{ nom: f.n, url: '/fanlar/' + f.id + '/notes' }] : [])];
  if (!set) {
    const ochiq = (F.fans || []).filter(x => x.st !== 'soon');
    return { title: 'Notes', node: h('div.sahifa', sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: 'Notes — konspektlar', izoh: 'Har fan mavzulari bo‘yicha qisqa konspekt: qoidalar, manba, tekshiruv savollari.' }), h('div.ruyxat', ...ochiq.map(x => qator({ url: '/fanlar/' + x.id + '/notes', nom: x.n, izoh: (x.m || 0) + ' ta mavzu', ikonka: 'maqola' })))) };
  }
  if (!G.length) return { title: 'Konspekt', node: h('div.sahifa', sarlavha({ yol, nom: 'Konspekt topilmadi' }), bosh({ ikonka: 'maqola', nom: 'Mavzu topilmadi', matn: 'Havola eskirgan bo‘lishi mumkin.', amal: tugma('Fanlar', { href: '/fanlar' }) })) };
  const quiz = G.find(g => g.type === 'quiz');
  const q = quiz ? await apiGet('oyin', { id: quiz.id }, { ttl: 3600_000 }).catch(() => ({})) : {};
  const it = q.items || [];
  const qoida = it.filter(y => y.e && y.e.length > 40 && !/^(Bu|U|Ular|Ushbu|Shu)\s/.test(y.e)).sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0)).slice(0, 10);
  const savol = it.filter(y => y.o && y.o.length >= 2 && y.o.length <= 4 && y.q.length <= 220).slice(0, 3);
  const nom = G[0].title;
  return {
    title: 'Konspekt: ' + nom,
    desc: nom + ': asosiy qoidalar va manbalar — qisqa konspekt.',
    node: h(
      'div.sahifa',
      sarlavha({ yol, nom, izoh: 'Qisqa konspekt: asosiy qoidalar, manba va 3 ta tekshiruv savoli.' }),
      h(
        'section.karta.imt-tahlil-blok',
        h('h2.h3', 'Asosiy qoidalar'),
        qoida.length ? h('ol.nt-qoida', qoida.map(y => h('li', h('p', y.e), y.s ? h('cite', y.s) : null))) : h('p.kichik', 'Bu mavzuda qoidalar hali yozilmagan.'),
      ),
      savol.length
        ? h(
            'section.karta.imt-tahlil-blok',
            h('h2.h3', 'O‘zingizni tekshiring'),
            h(
              'ol.nt-savol',
              savol.map(y => {
                const javob = h('p.imt-tahlil__togri', { hidden: true }, "To'g'ri javob: ", h('strong', y.o[y.c]), y.e ? ' — ' + y.e : '');
                return h('li', h('p', y.q), javob, tugma('Javobni ko‘rsatish', { tur: 'oq', kichik: true, onclick: e => ((javob.hidden = false), e.currentTarget.remove()) }));
              }),
            ),
          )
        : null,
      h('div.imt-ball__amal', tugma('Mavzuni o‘qish', { href: `/fanlar/${fan}/mavzu/${t}` }), tugma('Mashq qilish', { tur: 'oq', href: '/mashq/mavzu?set=' + set }), tugma("O'ynash", { tur: 'oq', href: '/oyin/quiz?set=' + set })),
    ),
  };
}
