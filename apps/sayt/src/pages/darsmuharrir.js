// Studiya · Darslarim va dars muharriri (11.12.2026): eski #/ustoz konstruktori o'rniga yangi dizaynda.
// /studiya/darslar — ro'yxat; /studiya/dars/yangi?set&tpl&n&pre — mavzudan yig'ib saqlaydi; /studiya/dars/:id — muharrir (avtosaqlash).
// Server o'zgarmaydi: web.dars.list / save / del. Doskada boshlash — hozircha eski jonli doska (o'yin dvigateli).
import './darsmuharrir.css';
import { h, sana } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, xato, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { TURLAR, QOSHILADI, OYINLAR, oyinNomi, daqiqa, jamiDaqiqa, darsYasash } from '../core/darsQurish.js';

const YOL = [
  { nom: 'Bosh', url: '/' },
  { nom: 'Studiya', url: '/studiya' },
];
const XATO = { noust: 'Hisobingiz bloklangan. Admin bilan bog‘laning.', max: 'Darslar soni chegaraga yetdi (120). Keraksizini o‘chiring.', mavzu: 'Bu mavzuda savollar topilmadi. Boshqa mavzuni tanlang.' };
const xm = e => XATO[e] || xatoMatni(e);

export default async function darsMuharrir({ p, query }) {
  if (!kirganmi()) return { title: 'Darslarim', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Darslarim' }), kirishKerak('Dars tuzish')) };
  if (p.id === 'yangi') return yangi(query);
  const r = await api('web.dars.list', { token: S.token });
  if (r.err) return { title: 'Darslarim', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Darslarim' }), xato(r.err, () => location.reload())) };
  if (!p.id) return royxat(r.les || []);
  const l = (r.les || []).find(x => x.id === p.id);
  if (!l) return (await import('./topilmadi.js')).default();
  const F = await fanlar().catch(() => ({ fans: [] }));
  return muharrir(l, F.fans || []);
}

async function yangi(q) {
  const set = q.get('set') || '';
  const kut = h('div.sahifa', sarlavha({ yol: YOL, nom: "Dars yig'ilmoqda" }), h('div.dm-yuk', h('span.dm-aylana'), h('p', 'Mavzu bazasidan savollar, kazus va o‘yinlar olinmoqda…')));
  (async () => {
    const l = await darsYasash({ set, tpl: q.get('tpl') || 'toliq', n: q.get('n') || '', pre: q.get('pre') || 'Avto' });
    if (l.err) return kut.replaceChildren(sarlavha({ yol: YOL, nom: "Dars yig'ilmadi" }), xabarnoma(xm(l.err), 'xato'), tugma('Generatorga qaytish', { href: '/studiya#st-gen', tur: 'oq' }));
    const F = await fanlar().catch(() => ({ fans: [] }));
    l.fanN = (F.fans || []).find(f => f.id === set.split('-')[0])?.n || '';
    const r = await api('web.dars.save', { token: S.token, les: l });
    if (!r.ok) return kut.replaceChildren(sarlavha({ yol: YOL, nom: "Dars saqlanmadi" }), xabarnoma(xm(r.err), 'xato'), tugma('Generatorga qaytish', { href: '/studiya#st-gen', tur: 'oq' }));
    bor('/studiya/dars/' + r.les.id, { almashtir: true });
  })();
  return { title: "Dars yig'ilmoqda", node: kut };
}

function royxat(L) {
  const qatorlar = L.map(l =>
    h(
      'a.dm-qator',
      { href: '/studiya/dars/' + l.id },
      h('span.dm-qator__ikon', ikon('dars', { o: 22 })),
      h('span.dm-qator__matn', h('strong', l.nm), h('small', [l.fanN, l.sg.length + ' bosqich', jamiDaqiqa(l) + ' daqiqa'].filter(Boolean).join(' · '))),
      h('span.dm-qator__sana', l.ts ? sana(l.ts) : ''),
      ikon('ong', { o: 18 }),
    ),
  );
  const node = h(
    'div.sahifa',
    sarlavha({ yol: YOL, nom: 'Darslarim', izoh: L.length + ' ta dars', amal: tugma('Yangi dars', { href: '/studiya#st-gen', ikonka: 'plus' }) }),
    L.length ? h('div.dm-royxat', ...qatorlar) : bosh({ ikonka: 'dars', nom: 'Hali dars yo‘q', matn: 'Generatorda mavzu va formatni tanlang — dars bir bosishda yig‘iladi.', amal: tugma("Dars yig'ish", { href: '/studiya#st-gen' }) }),
  );
  return { title: 'Darslarim', node };
}

function muharrir(l, fans) {
  let vaqt;
  const holat = h('span.dm-holat', { 'aria-live': 'polite' }, 'Saqlangan');
  const saqla = () => {
    holat.textContent = 'Saqlanmoqda…';
    clearTimeout(vaqt);
    vaqt = setTimeout(async () => {
      const r = await api('web.dars.save', { token: S.token, les: l });
      holat.textContent = r.ok ? 'Saqlandi' : 'Saqlanmadi: ' + xm(r.err);
      holat.classList.toggle('dm-holat--xato', !r.ok);
    }, 600);
  };
  const meta = h('p.dm-meta');
  const metaYangila = () => meta.replaceChildren([l.fanN || fans.find(f => f.id === l.set.split('-')[0])?.n, l.sg.length + ' bosqich', jamiDaqiqa(l) + ' daqiqa'].filter(Boolean).join(' · '));
  const nom = h('input.kiritma.dm-nom', { value: l.nm, maxlength: 80, 'aria-label': 'Dars nomi', oninput: e => ((l.nm = e.target.value.trim() || 'Nomsiz dars'), saqla()) });

  const ro = h('ol.dm-bosqichlar');
  const chiz = () => {
    ro.replaceChildren(...l.sg.map((s, i) => bosqich(s, i)));
    metaYangila();
  };
  const ozgar = () => (chiz(), saqla());
  const bosqich = (s, i) => {
    const [tnom, birlik, min, maks] = TURLAR[s.t] || [s.t, '', 1, 1];
    const qadam = d => () => {
      s.n = Math.max(min, Math.min(maks, s.n + d));
      ozgar();
    };
    const sur = d => () => {
      const j = i + d;
      if (j < 0 || j >= l.sg.length) return;
      [l.sg[i], l.sg[j]] = [l.sg[j], l.sg[i]];
      ozgar();
    };
    const kichik = (ik, label, fn, off, sinf = '') => h('button.dm-kichik' + sinf, { type: 'button', 'aria-label': label, title: label, onclick: fn, disabled: off }, ik.length === 1 ? h('b', ik) : ikon(ik, { o: 18 }));
    return h(
      'li.dm-bosqich',
      h('span.dm-raqam', String(i + 1)),
      h(
        'div.dm-bosqich__asos',
        h('input.kiritma.dm-bosqich__nom', { value: s.name, maxlength: 60, 'aria-label': i + 1 + '-bosqich nomi', oninput: e => ((s.name = e.target.value.trim() || tnom), saqla()) }),
        h(
          'div.dm-bosqich__tur',
          h('span.dm-teg', tnom),
          s.t === 'zanjir' &&
            h(
              'select.kiritma.dm-oyin',
              { 'aria-label': "O'yin turi", onchange: e => ((s.k = e.target.value), (s.name = oyinNomi(s.k)), ozgar()) },
              ...OYINLAR.map(([k, n]) => h('option', { value: k, selected: k === s.k }, n)),
            ),
          s.t === 'kazus' && s.txt && h('small.dm-kazus', s.txt.slice(0, 140) + (s.txt.length > 140 ? '…' : '')),
          !QOSHILADI.includes(s.t) && s.t !== 'video' && h('small.dm-izoh', 'Mazmuni eski muharrirda tahrirlanadi'),
        ),
      ),
      birlik
        ? h('div.dm-son', kichik('−', 'Kamaytirish', qadam(-1), s.n <= min), h('span', h('b', String(s.n)), ' ' + birlik), kichik('+', 'Ko‘paytirish', qadam(1), s.n >= maks))
        : h('div.dm-son', h('span', daqiqa(s) + ' daqiqa')),
      h('div.dm-amallar', kichik('strelka', 'Yuqoriga', sur(-1), i === 0, '.dm-yuq'), kichik('strelka', 'Pastga', sur(1), i === l.sg.length - 1, '.dm-past'), kichik('yop', 'O‘chirish', () => (l.sg.splice(i, 1), ozgar()))),
    );
  };

  const turTanla = h('select.kiritma', { 'aria-label': 'Bosqich turi' }, ...QOSHILADI.map(t => h('option', { value: t }, TURLAR[t][0])));
  const qosh = h(
    'div.dm-qosh',
    turTanla,
    tugma('Bosqich qo‘shish', {
      tur: 'oq',
      ikonka: 'plus',
      onclick: () => {
        if (l.sg.length >= 20) return (holat.textContent = 'Ko‘pi bilan 20 bosqich');
        const t = turTanla.value;
        const [n, , min] = TURLAR[t];
        l.sg.push(t === 'zanjir' ? { t, name: 'Viktorina', n: 10, k: 'quiz' } : { t, name: n, n: Math.max(min, t === 'kazus' ? 12 : t === 'notes' ? 10 : 3) });
        ozgar();
      },
    }),
  );

  const ochir = async () => {
    if (!confirm('«' + l.nm + '» darsi o‘chirilsinmi?')) return;
    const r = await api('web.dars.del', { token: S.token, id: l.id });
    if (r.ok) bor('/studiya/darslar', { almashtir: true });
    else holat.textContent = 'O‘chirilmadi: ' + xm(r.err);
  };

  chiz();
  const node = h(
    'div.sahifa.dm',
    sarlavha({ yol: [...YOL, { nom: 'Darslarim', url: '/studiya/darslar' }], nom: l.nm }),
    h(
      'section.dm-bosh',
      h('div.dm-bosh__chap', nom, meta, holat),
      h(
        'div.dm-bosh__amal',
        tugma('Doskada boshlash', { href: '/oyna/studiya/efir?id=' + encodeURIComponent(l.id), ikonka: 'oyinlar' }),
        tugma('Kengaytirilgan muharrir', { href: '/oyna/studiya/tahrir?id=' + encodeURIComponent(l.id), tur: 'oq' }),
        tugma('', { tur: 'oq', ikonka: 'yop', ariaLabel: 'Darsni o‘chirish', onclick: ochir }),
      ),
    ),
    h('section.dm-karta', h('h2.dm-sar', 'Bosqichlar'), ro, qosh),
  );
  return { title: l.nm, node };
}
