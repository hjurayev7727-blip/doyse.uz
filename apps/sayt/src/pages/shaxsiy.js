// Shaxsiy sahifalar: vazifalar, bildirishnomalar, to'lovlar, sozlamalar, ustoz, tariflar, maqolalar.
import '../styles/bolimlar.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { api, apiGet } from '../core/api.js';
import { statistika } from '../core/malumot.js';
import { sarlavha, blok, qator, kirishKerak, bosh, tugma, xato, chiplar } from '../ui/komponent.js';

const NOM = {
  vazifalar: 'Vazifalar',
  bildirishnomalar: 'Bildirishnomalar',
  tolovlar: "To'lovlar va hamyon",
  sozlamalar: 'Sozlamalar',
  ustoz: 'Ustoz kabineti',
  tariflar: 'Tariflar',
  maqolalar: 'Foydali maqolalar',
};
const OCHIQ = new Set(['tariflar', 'maqolalar']);

export default async function shaxsiy({ sahifa }) {
  const nom = NOM[sahifa];
  const yol = [{ nom: 'Bosh', url: '/' }];
  const ramka = (...k) => ({ title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), ...k) });
  if (!OCHIQ.has(sahifa) && !kirganmi()) return ramka(kirishKerak(nom));
  return ramka(await (QURUVCHI[sahifa] || (() => bosh({ nom })))());
}

const QURUVCHI = {
  async vazifalar() {
    const r = await api('dars.home', { token: S.token });
    if (r.err) return xato(r.err);
    const L = (r.tasks || r.vazifalar || []).slice().sort((a, b) => (a.done - b.done) || (a.deadline || 0) - (b.deadline || 0));
    if (!L.length) return bosh({ ikonka: 'vazifa', nom: "Vazifa yo'q", matn: "Ustoz topshiriq bersa, shu yerda ko'rinadi.", amal: tugma("Dars bo'limi", { href: '/dars', tur: 'oq' }) });
    return h('div.ruyxat', ...L.map(v => qator({ url: v.url || '/dars', nom: v.title || v.nom, izoh: [v.n && v.n + ' savol', v.deadline && 'muddat: ' + new Date(v.deadline).toLocaleDateString('uz')].filter(Boolean).join(' · '), ikonka: 'vazifa', belgi: v.done ? 'Bajarildi' : v.late ? 'Qarz' : null })));
  },
  bildirishnomalar() {
    return bosh({ ikonka: 'qongiroq', nom: "Yangi xabar yo'q", matn: 'Dars, vazifa va natijalar haqidagi xabarlar shu yerda va Telegram botda.' });
  },
  async tolovlar() {
    const r = await api('pay.list', { token: S.token });
    return h(
      'div',
      h('div.vidjetlar', h('div.vidjet', h('span.kichik', 'Tanga'), h('strong.h2', son(S.tanga || 0))), h('div.vidjet', h('span.kichik', 'Tarif'), h('strong.h2', S.vip ? 'VIP' : S.premium ? 'Premium' : 'Bepul'))),
      blok(
        "To'lovlar tarixi",
        { id: 't-tar' },
        r.err ? xato(r.err) : (r.list || []).length ? h('div.ruyxat', ...r.list.map(p => qator({ nom: p.title || p.tarif || "To'lov", izoh: [p.sum && son(p.sum) + " so'm", p.date && new Date(p.date).toLocaleDateString('uz')].filter(Boolean).join(' · '), ikonka: 'hamyon', belgi: p.status }))) : bosh({ ikonka: 'hamyon', nom: "To'lovlar yo'q" }),
      ),
      tugma('Tarifni tanlash', { href: '/tariflar' }),
    );
  },
  sozlamalar() {
    const tema = localStorage.getItem('dy_tema') || 'avto';
    return h(
      'div',
      blok(
        'Ko‘rinish',
        { id: 's-tema' },
        chiplar([{ id: 'avto', nom: 'Avto' }, { id: 'kun', nom: 'Yorug‘' }, { id: 'tun', nom: 'Qorong‘i' }], tema, v => {
          localStorage.setItem('dy_tema', v);
          if (v === 'avto') delete document.documentElement.dataset.tema;
          else document.documentElement.dataset.tema = v;
        }, { nom: 'Mavzu' }),
      ),
      blok('Hisob', { id: 's-his' }, h('div.ruyxat', qator({ url: '/profil', nom: 'Profilim', ikonka: 'profil' }), qator({ url: '/maxfiylik', nom: 'Maxfiylik siyosati', ikonka: 'maqola' }), qator({ url: '/shartlar', nom: 'Foydalanish shartlari', ikonka: 'maqola' }))),
      tugma('Chiqish', { tur: 'oq', ikonka: 'chiqish', onclick: () => chiqish() }),
    );
  },
  ustoz() {
    if (!S.ustoz && S.rol !== 'admin')
      return bosh({ ikonka: 'ustoz', nom: 'Faqat ustozlar uchun', matn: 'Ustoz bo‘lish uchun administratorga murojaat qiling: guruh ochiladi va kabinet yoqiladi.', amal: tugma('Yordam', { href: '/yordam', tur: 'oq' }) });
    return h(
      'div.ruyxat',
      qator({ url: '/panel', nom: 'Boshqaruv paneli', izoh: 'Guruhlar, topshiriqlar, natijalar', ikonka: 'ustoz' }),
      qator({ url: '/doska', nom: 'Doska', izoh: 'Darsni ekranda olib borish', ikonka: 'oyna' }),
      qator({ url: '/shtab', nom: 'Shtab', izoh: "Jonli o'yin pulti", ikonka: 'oyinlar' }),
      qator({ url: '/od', nom: 'Ochiq dars', ikonka: 'dars' }),
      qator({ url: '/studiya?tur=dars', nom: 'Dars yaratish', ikonka: 'studiya' }),
    );
  },
  async tariflar() {
    const s = await statistika();
    const pr = s.p || {};
    const narx = v => (v ? son(v) + " so'm" : '—');
    const T = [
      ['Bepul', 0, ['Barcha fanlar va mavzular', "O'yinlar va mashqlar", 'Kunlik test']],
      ['Premium', pr.premium ?? pr.prem, ['AI ustoz va AI generator', 'Cheksiz sinov imtihonlari', 'Batafsil statistika']],
      ['VIP', pr.vip, ['Premium hammasi', 'Ustoz bilan guruh darslari', 'Natija kafolati']],
    ];
    return h(
      'div.tariflar',
      ...T.map(([n, v, L], i) =>
        h('section.karta.tarif', { 'data-asosiy': i === 1 ? '' : null }, h('h2.h3', n), h('strong.h2', i ? narx(v) : 'Bepul'), i && h('span.kichik', 'oyiga'), h('ul', ...L.map(x => h('li', x))), i ? tugma('Tanlash', { href: kirganmi() ? '/oyna/tolov/' + n.toLowerCase() : '/kirish?qayt=/tariflar', tur: i === 1 ? 'sariq' : 'oq', keng: true }) : null),
      ),
    );
  },
  maqolalar() {
    return bosh({ ikonka: 'maqola', nom: 'Maqolalar tez orada', matn: "Qonun moddalari bo'yicha qisqa va aniq maqolalar shu yerda bo'ladi." });
  },
};
