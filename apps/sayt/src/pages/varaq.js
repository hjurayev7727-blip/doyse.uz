// Chop etiladigan varaqa (/studiya/varaq?les= | ?run=[&xato=1] | ?gid=, 16.12.2026): savollar, javoblar kaliti alohida sahifada. PDF — brauzerning chop etish oynasidan.
import './natija.css';
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, bosh, tugma, xato } from '../ui/komponent.js';

const HARF = 'ABCDEFGH';

export default async function varaq({ query }) {
  const nom = 'Chop etish uchun varaqa';
  const yol = [{ nom: 'Studiya', url: '/studiya' }];
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), kirishKerak('Varaqa')) };
  const q = Object.fromEntries(['gid', 'les', 'run', 'xato'].map(k => [k, query?.get(k) || undefined]));
  const r = await api('web.varaq', { token: S.token, ...q });
  if (r.err) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), xato(r.err)) };
  if (!r.qs.length) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), bosh({ ikonka: 'vazifa', nom: 'Savol topilmadi', matn: 'Darsga savol qo‘shing, varaqa shu savollardan tayyorlanadi.', amal: tugma('Ishlarim', { href: '/studiya?tab=mening' }) })) };
  return {
    title: r.title, // PDF fayl nomi ham shu
    node: h(
      'div.sahifa.vq',
      sarlavha({ yol, nom, amal: tugma('Chop etish', { ikonka: 'kitob', onclick: () => print() }) }),
      h(
        'article.vq-bet',
        h('h1', r.title),
        h('div.vq-kim', h('span', 'Ism-familiya:'), h('span', 'Guruh:'), h('span', 'Sana:')),
        h('ol.vq-savol', r.qs.map(x => h('li', h('p', x.q), x.o ? h('ol.vq-v', x.o.map((v, i) => h('li', h('b', (x.tr ? '__' : HARF[i]) + ') '), v))) : h('div.vq-chiziq')))),
      ),
      h('article.vq-bet.vq-kalit', h('h1', 'Javoblar kaliti'), h('p', r.title), h('ol', r.qs.map(x => h('li', x.c != null && x.o ? h('b', HARF[x.c] + ') ') : null, x.j)))),
    ),
  };
}
