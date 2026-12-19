// 18.12 (Sultan, 9-karta): qulf yoki «Premium olish» bosilganda — sahifadan chiqmay, pastdan to'lov oynasi.
// 2-variant (Sultan: «juda oddiy, yarim sahifa»): baland oyna, to'q ko'k hero (maskotsiz — pet bor), nima ochilishi, katta tarif kartalari.
// Faqat brend ranglari: sariq #FFC800, qizil #D6283A, to'q ko'k #0F172A, oq. Premium — bitta yo'nalish, VIP — hammasi.
// Narxlar faqat serverdan (stats.p). To'lov — Payme (pay.new / web.vip.buy).
import '../styles/tolov-oyna.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { statistika } from '../core/malumot.js';
import { tolovgaOt } from '../core/tolov.js';
import { kirishUrl, xabarnoma } from './komponent.js';
import { ikon } from './ikon.js';
import { hodisa } from '../core/hodisa.js'; // 19.12: to'lov voronkasi (PostHog, server orqali)

export const YO_NOM = { s: 'Milliy sertifikat', f: 'Fanlar' };
// Joriy sahifadan yo'nalish: sertifikat bo'limi — 's', qolgani — 'f'
export const joriyYo = (yol = location.pathname) => (/^\/(sertifikat|kitob)/.test(yol) ? 's' : 'f');

// Nima ochiladi: [saytning chiziqli ikonkasi, matn] — emoji emas (sayt uslubi)
const OCHILADI = {
  s: [
    ['kitob', '28 variant'],
    ['maqola', 'Konspekt'],
    ['video', 'Video'],
    ['ai', 'AI ustoz'],
  ],
  f: [
    ['vazifa', 'Test'],
    ['xato', 'Xatolar'],
    ['kubok', 'Duel'],
    ['ai', 'AI ustoz'],
  ],
  v: [
    ['sertifikat', 'Hammasi'],
    ['ai', 'AI cheksiz'],
    ['kalendar', 'AI reja'],
    ['yulduz', 'Belgi'],
  ],
};

export async function tolovOyna({ yo = joriyYo(), tarif = 'premium' } = {}) {
  if (!kirganmi()) return location.assign(kirishUrl(location.pathname + location.search));
  document.querySelector('dialog.to-oyna')?.remove();
  const d = await tolovBlok({ yo, tarif });
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

// 18.12: oyna ham, /tariflar sahifasi ham bir xil blok (Sultan: tariflar ham shu uslubda). sahifa — dialog emas, yopish tugmasisiz; mehmon «Olish» da kirishga
export async function tolovBlok({ yo = joriyYo(), tarif = 'premium', sahifa = false } = {}) {
  const st = await statistika().catch(() => ({}));
  const p = st.p || {};
  // 18.12 (Sultan): Premium va VIP bir xil — 1 oy / 3 oy / yillik («6 oy narxida»). Narx: tarif × muddat
  const NARX = { premium: { m: p.m, q: p.q, y: p.y }, vip: { m: p.v, q: p.vq, y: p.vy } };
  const narx = kod => NARX[vip ? 'vip' : 'premium'][kod] || 0;
  let k = 'm'; // Sultan (5-karta): oldindan 1 oy tanlangan
  let y = yo === 's' || yo === 'f' ? yo : 'f';
  // Boshqa yo'nalishli Premium egasi — VIP taklifi va yo'nalishni almashtirish (oyda bir marta)
  const boshqaYo = S.premium && !S.vip && S.yo && S.yo !== y;
  let vip = tarif === 'vip' || !p.m || boshqaYo;

  // --- hero (to'q ko'k) ---
  const sarlavha = h('strong.to-sarlavha');
  const ostSarlavha = h('span.to-ost');
  const royxat = h('ul.to-royxat');
  const hero = h('div.to-hero', h('div.to-hero__belgi', { 'aria-hidden': 'true' }, ikon('qulf', { o: 34 })), sarlavha, ostSarlavha, royxat);

  // --- tanlovlar ---
  const tabP = h('button.to-tab', { type: 'button', onclick: () => ((vip = false), chiz()) }, 'Premium');
  const tabV = h('button.to-tab.to-tab--vip', { type: 'button', onclick: () => ((vip = true), chiz()) }, 'VIP');
  const yoTugma = v => h('button.to-yo', { type: 'button', 'data-y': v, onclick: () => ((y = v), chiz()) }, h('span.to-yo__e', { 'aria-hidden': 'true' }, ikon(v === 's' ? 'sertifikat' : 'fanlar', { o: 26 })), h('b', YO_NOM[v]));
  const yoQator = h('div.to-yolar', yoTugma('s'), yoTugma('f'));
  const NOM = { m: '1 oy', q: '3 oy', y: '1 yil' };
  const rejalar = h('div.to-rejalar');
  function kartalar() {
    const bor = ['m', 'q', 'y'].filter(narx);
    if (!bor.includes(k)) k = bor.at(-1) || 'm';
    rejalar.replaceChildren(
      ...bor.map(kod => {
        const oy = { m: 1, q: 3, y: 12 }[kod];
        const tej = kod !== 'm' && narx('m') ? Math.round((1 - narx(kod) / (narx('m') * oy)) * 100) : 0; // Sultan (6-karta): yillikda ham foiz (−50%)
        return h(
          'button.to-reja',
          { type: 'button', 'data-k': kod, 'aria-pressed': String(kod === k), onclick: () => ((k = kod), chiz()) },
          tej > 0 ? h('i.to-reja__nishon', '−' + tej + '%') : null,
          h('span.to-reja__nom', NOM[kod]),
          h('b.to-reja__narx', son(narx(kod))),
        );
      }),
    );
  }
  const ctaMatn = h('span');
  const cta = h('button.to-cta', { type: 'button', onclick: () => ol() }, ctaMatn);

  const d = h(
    (sahifa ? 'section.to-oyna.to-sahifa' : 'dialog.to-oyna') + '.to-oyna--a',
    { 'aria-label': 'Premium olish' },
    sahifa ? null : h('button.to-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop', { o: 18 })),
    hero,
    h(
      'div.to-tana',
      p.m && p.v ? h('div.to-tablar', tabP, tabV) : null,
      yoQator,
      rejalar,
      cta,
      h('div.to-ishonch', h('span', ikon('qulf', { o: 14 }), 'Payme · darhol ochiladi')),
      boshqaYo && h('button.to-almash', { type: 'button', onclick: almashtir }, YO_NOM[y] + 'ga almashtirish'),
    ),
  );
  function chiz() {
    d.classList.toggle('to-oyna--vip', vip);
    tabP.setAttribute('aria-pressed', String(!vip));
    tabV.setAttribute('aria-pressed', String(vip));
    for (const b of yoQator.children) b.setAttribute('aria-pressed', String(b.dataset.y === y));
    kartalar();
    yoQator.hidden = vip || k === 'y'; // Premium yillik — ikkala yo'nalish (Sultan, 8-karta)
    sarlavha.textContent = boshqaYo ? 'Bu ' + YO_NOM[y] + ' bo‘limi' : vip ? 'VIP' : 'Premium';
    ostSarlavha.textContent = boshqaYo ? 'VIP bilan ikkalasi ochiladi' : '';
    ostSarlavha.hidden = !boshqaYo;
    royxat.replaceChildren(...OCHILADI[vip ? 'v' : y].map(([e, t]) => h('li', h('span.to-royxat__ikon', { 'aria-hidden': 'true' }, ikon(e, { o: 20 })), t)));
    ctaMatn.textContent = 'Olish · ' + son(narx(k)) + ' so‘m';
  }
  async function almashtir() {
    const r = await api('sub.yo', { stok: S.stok, y });
    if (r.ok) {
      xabarnoma('Premium endi: ' + YO_NOM[y], 'ok');
      return setTimeout(() => location.reload(), 900);
    }
    xabarnoma(r.err === 'soon' ? 'Yo‘nalishni oyda bir marta almashtirish mumkin' : 'Bo‘lmadi, qayta urinib ko‘ring', 'xato');
  }
  let band = false;
  async function ol() {
    hodisa('checkout.click', { tarif: vip ? 'vip' : 'premium', muddat: k, yo: y, summa: narx(k), mehmon: kirganmi() ? 0 : 1 });
    if (!kirganmi()) return location.assign(kirishUrl(location.pathname + location.search));
    if (band) return;
    band = true;
    cta.classList.add('to-yuklanmoqda');
    const r = vip ? await api('web.vip.buy', { token: S.token, method: 'payme', plan: k }) : await api('pay.new', { stok: S.stok, plan: k, yo: k === 'y' ? '' : y, method: 'payme', site: 1 });
    band = false;
    cta.classList.remove('to-yuklanmoqda');
    if (r.url) return tolovgaOt(r);
    xabarnoma(r.err === 'slow' ? 'Biroz kutib, qayta urinib ko‘ring' : 'To‘lov ochilmadi, qayta urinib ko‘ring', 'xato');
  }
  chiz();
  hodisa(sahifa ? 'pricing.viewed' : 'paywall.viewed', { tarif: vip ? 'vip' : 'premium', yo: y, joy: location.pathname.slice(0, 60) });
  return d;
}

// Router: /tariflar havolasi yoki qulfli qator — oynani ochadi (VIP egasi va tariflar sahifasining o'zi bundan mustasno)
export function qulfTutqich(u) {
  if (!kirganmi() || S.vip || S.rol === 'admin') return false;
  const t = u.searchParams.get('tarif');
  tolovOyna({ yo: u.pathname === '/tariflar' ? joriyYo() : joriyYo(u.pathname), tarif: t === 'vip' ? 'vip' : 'premium' });
  return true;
}
