// Shaxsiy sahifalar: vazifalar, bildirishnomalar, to'lovlar, sozlamalar, ustoz, tariflar, maqolalar.
import { vazifaUrl } from './dosye.js';
import { temaQoy } from '../core/harakat.js';
import '../styles/bolimlar.css';
import { sana, h, son } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { api, apiGet } from '../core/api.js';
import { statistika } from '../core/malumot.js';
import { sarlavha, blok, qator, kirishKerak, bosh, tugma, xato, chiplar, xabarnoma } from '../ui/komponent.js';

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
    // Doyse sinf topshiriqlari (web.gt.my) + A+ guruh topshiriqlari (web.aplus → dars.extra). Muddati yaqinlari birinchi, bajarilgani oxirida.
    const [gt, ap] = await Promise.all([api('web.gt.my', { token: S.token }), api('web.aplus', { token: S.token, x: 'dars.extra' })]);
    const L = [
      ...(gt.list || []).map(t => ({ nom: t.title, url: vazifaUrl(t.gid), n: t.n, muddat: t.until, tayyor: t.best != null, guruh: t.cls })),
      ...(ap.tasks || []).map(t => ({ nom: t.title, url: '/dars', n: t.question_count, muddat: t.due_at && Date.parse(t.due_at), tayyor: !!t.done, guruh: 'A+' })),
    ].sort((a, b) => a.tayyor - b.tayyor || (a.muddat || 9e15) - (b.muddat || 9e15));
    if (!L.length) return bosh({ ikonka: 'vazifa', nom: "Vazifa yo'q", matn: "Ustoz topshiriq bersa, shu yerda ko'rinadi.", amal: tugma("Dars bo'limi", { href: '/dars', tur: 'oq' }) });
    const kech = v => v.muddat && v.muddat < Date.now() && !v.tayyor;
    return h('div.ruyxat', ...L.map(v => qator({ url: v.url, nom: v.nom, izoh: [v.guruh, v.n && v.n + ' savol', v.muddat && 'muddat: ' + sana(v.muddat)].filter(Boolean).join(' · '), ikonka: 'vazifa', belgi: v.tayyor ? 'Bajarildi' : kech(v) ? 'Qarz' : null })));
  },
  bildirishnomalar() {
    return bosh({ ikonka: 'qongiroq', nom: "Yangi xabar yo'q", matn: 'Dars, vazifa va natijalar haqidagi xabarlar shu yerda va Telegram botda.' });
  },
  async tolovlar() {
    // Talaba uchun: sub.status (tarif holati va rejalar) + pay.new (to'lov havolasi). pay.list — faqat admin.
    const st = S.stok ? await api('sub.status', { stok: S.stok }) : { err: 'nofan' };
    const reja = st.plans || [];
    const tolov = async (plan, method) => {
      const r = await api('pay.new', { stok: S.stok, plan, method, site: 1 });
      if (r.url) location.assign(r.url);
      else xabarnoma(r.err === 'tgonly' ? 'Bu usul faqat Telegram ilovasida' : "To'lov ochilmadi, qayta urinib ko'ring", 'xato');
    };
    const usullar = Object.entries(st.methods || {}).filter(([k, v]) => v && k !== 'manual' && k !== 'stars').map(([k]) => k);
    return h(
      'div',
      h(
        'div.vidjetlar',
        h('div.vidjet', h('span.kichik', 'Coin'), h('strong.h2', son(S.tanga || 0))),
        h('div.vidjet', h('span.kichik', 'Tarif'), h('strong.h2', S.vip ? 'VIP' : S.premium ? 'Premium' : 'Bepul'), st.until && h('span.kichik', 'gacha: ' + sana(st.until))),
      ),
      st.err === 'nofan'
        ? bosh({ ikonka: 'hamyon', nom: 'Avval fan tanlang', amal: tugma('Fanlar', { href: '/fanlar' }) })
        : st.err
          ? xato(st.err)
          : blok(
              'Premium olish',
              { id: 't-reja' },
              h(
                'div.tariflar',
                ...reja.map(p =>
                  h(
                    'section.karta.tarif',
                    h('h3.h3', p.k === 'y' ? 'Yillik' : p.k === 'q' ? '3 oylik' : 'Oylik'),
                    h('strong.h2', son(p.price) + " so'm"),
                    p.perMonth && h('span.kichik', 'oyiga ' + son(p.perMonth) + " so'm"),
                    h('div.qator-amal', ...usullar.map(m => tugma(m === 'payme' ? 'Payme' : m === 'click' ? 'Click' : m, { tur: 'oq', kichik: true, onclick: () => tolov(p.k, m) }))),
                  ),
                ),
              ),
            ),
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
          temaQoy(() => (v === 'avto' ? delete document.documentElement.dataset.tema : (document.documentElement.dataset.tema = v)));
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
      qator({ url: '/panel', nom: 'Boshqaruv paneli', izoh: 'Guruhlar, topshiriqlar, natijalar', ikonka: 'ustoz', yangiOyna: true }),
      qator({ url: '/doska', nom: 'Doska', izoh: 'Darsni ekranda olib borish', ikonka: 'oyna', yangiOyna: true }),
      qator({ url: '/shtab', nom: 'Shtab', izoh: "Jonli o'yin pulti", ikonka: 'oyinlar', yangiOyna: true }),
      qator({ url: '/od/', nom: 'Ochiq dars', ikonka: 'dars', yangiOyna: true }),
      qator({ url: '/studiya?tur=dars', nom: 'Dars yaratish', ikonka: 'studiya' }),
    );
  },
  async tariflar() {
    // stats.p: { m (oylik Premium), y (yillik), v (VIP oylik), trial } — so'mda
    const s = await statistika();
    const pr = s.p || {};
    const T = [
      { nom: 'Bepul', narx: null, L: ['Barcha fanlar va mavzular', "O'yinlar va mashqlar", 'Kunlik test'] },
      { nom: 'Premium', narx: pr.m, yil: pr.y, L: ['AI ustoz va AI generator', 'Cheksiz sinov imtihonlari', 'Batafsil statistika'] },
      { nom: 'VIP', narx: pr.v, L: ['Premiumdagi hammasi', 'Ustoz bilan guruh darslari', 'Natija kafolati'] },
    ];
    return h(
      'div.tariflar',
      ...T.map((t, i) =>
        h(
          'section.karta.tarif',
          { 'data-asosiy': i === 1 ? '' : null },
          h('h2.h3', t.nom),
          h('strong.h2', t.narx ? son(t.narx) + " so'm" : i ? '—' : "0 so'm"),
          h('span.kichik', i ? 'oyiga' : 'doim bepul'),
          t.yil > 0 && h('span.kichik', 'Yillik: ' + son(t.yil) + " so'm"),
          h('ul', ...t.L.map(x => h('li', x))),
          i > 0 && tugma('Tanlash', { href: kirganmi() ? '/tolovlar?tarif=' + t.nom.toLowerCase() : '/kirish?qayt=/tariflar', tur: i === 1 ? 'sariq' : 'oq', keng: true }),
        ),
      ),
    );
  },
  maqolalar() {
    return bosh({ ikonka: 'maqola', nom: 'Maqolalar tez orada', matn: "Qonun moddalari bo'yicha qisqa va aniq maqolalar shu yerda bo'ladi." });
  },
};
