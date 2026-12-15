// Natija ekranining umumiy qismlari (15.12): zaif mavzular grafigi va xatolar ro'yxati — sinov (imtihon.js) va mashq (mashq.js) bitta koddan.
import { h } from '../core/dom.js';
import { ikon } from './ikon.js';
import { xatoTugma } from './ishonch.js';

/** [{ nom, ok }] → [{ nom, ok, n }], eng zaifi birinchi. */
export function guruhla(L) {
  const M = new Map();
  for (const x of L) {
    if (!x.nom) continue;
    const g = M.get(x.nom) || { nom: x.nom, ok: 0, n: 0 };
    g.n++;
    if (x.ok) g.ok++;
    M.set(x.nom, g);
  }
  return [...M.values()].sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
}

/** Zaif mavzular: xatosi bor mavzular, har biri chiziq va «to'g'ri / jami» bilan. Hammasi to'g'ri bo'lsa — chiqmaydi. */
export function zaifGrafik(G) {
  const L = G.filter(g => g.ok < g.n).slice(0, 5);
  if (!L.length) return null;
  return h(
    'section.karta.nt-zaif',
    { 'aria-labelledby': 'nt-zaif' },
    h('h2.h3', { id: 'nt-zaif' }, 'Zaif mavzular'),
    h(
      'ul.nt-zaif__r',
      ...L.map(g => {
        const f = Math.round((g.ok / g.n) * 100);
        return h('li', h('span.nt-zaif__nom', { title: g.nom }, g.nom), h('span.nt-zaif__son', g.ok + ' / ' + g.n), h('span.nt-zaif__yol', { 'aria-hidden': 'true' }, h('i', { class: f >= 50 ? 'orta' : '', style: { width: Math.max(f, 4) + '%' } })));
      }),
    ),
  );
}

/** Bitta savol tahlili: belgi, savol, javobingiz, to'g'ri javob, izoh, modda, «Xato topdingizmi?» (id, fan — xabarda savolni topish uchun). */
export function tahlilQator({ n, q, ok, siz, togri, izoh, modda, id, fan }) {
  return h(
    'li.imt-tahlil__qator',
    { class: ok ? 'imt-tahlil__qator--ok' : 'imt-tahlil__qator--xato' },
    h('span.imt-tahlil__belgi', { 'aria-label': ok ? "To'g'ri" : 'Xato' }, ikon(ok ? 'tasdiq' : 'yop', { o: 16 })),
    h(
      'div.imt-tahlil__ichi',
      h('p.imt-tahlil__savol', h('strong', n + '. '), q),
      !ok && h('p.imt-tahlil__siz', 'Sizning javobingiz: ', h('span', siz || 'javob berilmagan')),
      togri && h('p.imt-tahlil__togri', "To'g'ri javob: ", h('strong', togri)),
      izoh && h('p.imt-tahlil__izoh', izoh),
      modda && h('p.imt-tahlil__modda', ikon('maqola', { o: 14 }), modda),
      h('div', xatoTugma({ id, fan, q })),
    ),
  );
}
