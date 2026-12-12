// Kartochkalar — yangi dizaynda (11.12.2026, eski #/kartochka o'rniga). Server o'zgarmaydi: cards → {cards} yoki {err:'premium', sample}.
// Mavzu tanlanadi (ro'yxat, chiplar emas), karta bosilganda orqasi ochiladi; ←/→ va bo'sh joy tugmalari ishlaydi.
import './imtihon.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];

export default async function kartochka({ query }) {
  const nom = 'Kartochkalar';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak(nom)) };
  const [r, o] = await Promise.all([api('cards', { stok: S.stok }), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  const demo = r.err === 'premium';
  const L = demo ? r.sample || [] : r.cards || [];
  if ((r.err && !demo) || !L.length)
    return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), bosh({ ikonka: 'fanlar', nom: 'Kartochkalar ochilmadi', matn: xatoMatni(r.err || 'kam'), amal: tugma("O'yinlar", { href: '/oyinlar', tur: 'oq' }) })) };
  const fan = r.fan || 'jh';
  const nomlar = new Map((o.list || []).filter(g => g.fan === fan).map(g => [g.t, g.title]));
  const mNom = t => nomlar.get(t) || (/^m\d\d$/.test(t) ? Number(t.slice(1)) + '-mavzu' : t);
  const mavzular = [...new Set(L.map(c => c.t))].sort();

  let tanlangan = query.get('t') && mavzular.includes(query.get('t')) ? query.get('t') : '';
  let ro = [];
  let i = 0;
  let orqa = false;
  const ildiz = h('div.sahifa.kart');
  const tanlov = h('select.kiritma', { 'aria-label': 'Mavzu', onchange: e => ((tanlangan = e.target.value), boshla()) }, h('option', { value: '' }, 'Barcha mavzular (' + L.length + ')'), mavzular.map(t => h('option', { value: t, selected: t === tanlangan }, mNom(t) + ' · ' + L.filter(c => c.t === t).length)));
  const karta = h('button.kart-karta', { type: 'button', 'aria-live': 'polite', onclick: () => ((orqa = !orqa), chiz()) });
  const hisob = h('span.imt-hisob');
  const chiziq = h('i');

  function boshla() {
    ro = tanlangan ? L.filter(c => c.t === tanlangan) : L.slice();
    i = 0;
    orqa = false;
    chiz();
  }
  function ot(d) {
    i = (i + d + ro.length) % ro.length;
    orqa = false;
    chiz();
  }
  function chiz() {
    const c = ro[i];
    hisob.textContent = i + 1 + ' / ' + ro.length;
    chiziq.style.width = ((i + 1) / ro.length) * 100 + '%';
    karta.classList.toggle('kart-karta--orqa', orqa);
    karta.setAttribute('aria-label', orqa ? 'Javob. Old tomonga qaytish uchun bosing' : 'Savol. Javobni ko‘rish uchun bosing');
    mount(
      karta,
      h('span.kart-karta__mavzu', mNom(c.t)),
      h('strong.kart-karta__matn', orqa ? c.b : c.f),
      orqa && (c.a || c.s) ? h('span.kart-karta__manba', ikon('maqola', { o: 14 }), c.a ? 'JK ' + c.a + '-modda' : c.s) : null,
      h('span.kart-karta__ishora', orqa ? 'Old tomoni' : 'Javobni ko‘rish uchun bosing'),
    );
  }
  const tugmalar = e => {
    if (!ildiz.isConnected) return removeEventListener('keydown', tugmalar);
    if (e.target.closest?.('select,input,textarea')) return;
    if (e.key === 'ArrowRight') ot(1);
    else if (e.key === 'ArrowLeft') ot(-1);
    else if (e.key === ' ' && e.target === document.body) (e.preventDefault(), (orqa = !orqa), chiz());
  };
  addEventListener('keydown', tugmalar);

  mount(
    ildiz,
    sarlavha({ yol: YOL, nom, izoh: 'Atama va qoidalarni yodlang: savolni o‘qing, javobni o‘ylang, keyin kartani oching.' }),
    demo && h('p.imt-ogoh', 'Namuna: 3 ta kartochka. Barcha kartochkalar Premium tarifda.'),
    h('div.kart-boshqa', h('label.kart-tanlov', h('span', 'Mavzu'), tanlov), h('div.imt-progress.kart-progress', { 'aria-hidden': 'true' }, chiziq)),
    karta,
    h('nav.imt-pastki', tugma('Oldingi', { tur: 'oq', onclick: () => ot(-1) }), hisob, tugma('Keyingi', { onclick: () => ot(1), ikonka: 'strelka' })),
    demo && h('div.imt-ball__amal', tugma('Premium olish', { href: '/tariflar' })),
  );
  boshla();
  return { title: nom, node: ildiz };
}
