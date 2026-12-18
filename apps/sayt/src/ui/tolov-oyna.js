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

export const YO_NOM = { s: 'Milliy sertifikat', f: 'Fanlar' };
// Joriy sahifadan yo'nalish: sertifikat bo'limi — 's', qolgani — 'f'
export const joriyYo = (yol = location.pathname) => (/^\/(sertifikat|kitob)/.test(yol) ? 's' : 'f');

// Nima ochiladi: [saytning chiziqli ikonkasi, matn] — emoji emas (sayt uslubi)
const OCHILADI = {
  s: [
    ['kitob', '28 variant + GIPER'],
    ['maqola', 'Barcha konspektlar'],
    ['video', 'Video darslar'],
    ['ai', 'AI ustoz · kuniga 20'],
  ],
  f: [
    ['vazifa', 'Cheksiz test'],
    ['xato', 'Xatolar jildi'],
    ['kubok', 'Duel va imtihon'],
    ['ai', 'AI ustoz · kuniga 20'],
  ],
  v: [
    ['sertifikat', 'Sertifikat + Fanlar'],
    ['ai', 'AI ustoz cheksiz'],
    ['kalendar', 'AI shaxsiy reja'],
    ['yulduz', 'VIP belgisi'],
  ],
};
// Uslub varianti (Sultan tanlaguncha sinov uchun): a | b | c
const USLUB = () => document.documentElement.dataset.tov || 'a';

export async function tolovOyna({ yo = joriyYo(), tarif = 'premium' } = {}) {
  if (!kirganmi()) return location.assign(kirishUrl(location.pathname + location.search));
  document.querySelector('dialog.to-oyna')?.remove();
  const st = await statistika().catch(() => ({}));
  const p = st.p || {};
  const tejash = p.m && p.q ? Math.round((1 - p.q / (p.m * 3)) * 100) : 0;
  let k = p.q ? 'q' : 'm';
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
  const kartaM = (kod, nom, narx, kun) =>
    h(
      'button.to-reja',
      { type: 'button', 'data-k': kod, onclick: () => ((k = kod), chiz()) },
      kod === 'q' && tejash > 0 && h('i.to-reja__nishon', 'Eng foydali · −' + tejash + '%'),
      h('span.to-reja__nom', nom),
      h('b.to-reja__narx', son(narx || 0)),
      h('small', kun),
    );
  const rejalar = h('div.to-rejalar', kartaM('m', '1 oy', p.m, 'so‘m · 30 kun'), p.q ? kartaM('q', '3 oy', p.q, 'oyiga ' + son(Math.round(p.q / 3))) : null);
  const vipNarx = h('div.to-vip-narx', h('b', son(p.v || 0)), h('span', 'so‘m · 30 kun'));
  const ctaMatn = h('span');
  const cta = h('button.to-cta', { type: 'button', onclick: () => ol() }, ctaMatn);

  const d = h(
    'dialog.to-oyna.to-oyna--' + USLUB(),
    { 'aria-label': 'Premium olish' },
    h('button.to-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop', { o: 18 })),
    hero,
    h(
      'div.to-tana',
      p.m && p.v ? h('div.to-tablar', tabP, tabV) : null,
      yoQator,
      rejalar,
      vipNarx,
      cta,
      h('div.to-ishonch', h('span', ikon('qulf', { o: 14 }), 'Payme'), h('span', ikon('tasdiq', { o: 14 }), 'Darhol ochiladi'), h('span', ikon('yangila', { o: 14 }), 'Avto-yechim yo‘q')),
      boshqaYo && h('button.to-almash', { type: 'button', onclick: almashtir }, YO_NOM[y] + 'ga almashtirish (oyda 1 marta)'),
      st.n?.talaba ? h('p.to-isbot', ikon('odamlar', { o: 16 }), h('b', son(st.n.talaba)), ' talaba Doyse bilan tayyorlanmoqda') : null,
      h('a.to-hammasi', { href: '/tariflar' + (vip ? '?tarif=vip' : ''), onclick: () => d.close() }, 'Hamma tariflar →'),
    ),
  );
  function chiz() {
    d.classList.toggle('to-oyna--vip', vip);
    tabP.setAttribute('aria-pressed', String(!vip));
    tabV.setAttribute('aria-pressed', String(vip));
    for (const b of yoQator.children) b.setAttribute('aria-pressed', String(b.dataset.y === y));
    for (const b of rejalar.children) b.setAttribute('aria-pressed', String(b.dataset.k === k));
    yoQator.hidden = vip;
    rejalar.hidden = vip;
    vipNarx.hidden = !vip;
    sarlavha.textContent = boshqaYo ? 'Bu ' + YO_NOM[y] + ' bo‘limi' : vip ? 'VIP — hammasi ochiq' : 'Premium bilan oching';
    ostSarlavha.textContent = boshqaYo ? 'Sizda Premium · ' + YO_NOM[S.yo] + '. VIP bilan ikkalasi.' : vip ? 'Sertifikat ham, fanlar ham' : YO_NOM[y] + ' · to‘liq';
    royxat.replaceChildren(...OCHILADI[vip ? 'v' : y].map(([e, t]) => h('li', h('span.to-royxat__ikon', { 'aria-hidden': 'true' }, ikon(e, { o: 20 })), t)));
    ctaMatn.textContent = vip ? 'VIP olish · ' + son(p.v || 0) + ' so‘m' : 'Premium olish · ' + son((k === 'q' ? p.q : p.m) || 0) + ' so‘m';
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
    if (band) return;
    band = true;
    cta.classList.add('to-yuklanmoqda');
    const r = vip ? await api('web.vip.buy', { token: S.token, method: 'payme' }) : await api('pay.new', { stok: S.stok, plan: k, yo: y, method: 'payme', site: 1 });
    band = false;
    cta.classList.remove('to-yuklanmoqda');
    if (r.url) return tolovgaOt(r);
    xabarnoma(r.err === 'slow' ? 'Biroz kutib, qayta urinib ko‘ring' : 'To‘lov ochilmadi, qayta urinib ko‘ring', 'xato');
  }
  chiz();
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

// Router: /tariflar havolasi yoki qulfli qator — oynani ochadi (VIP egasi va tariflar sahifasining o'zi bundan mustasno)
export function qulfTutqich(u) {
  if (!kirganmi() || S.vip || S.rol === 'admin') return false;
  const t = u.searchParams.get('tarif');
  tolovOyna({ yo: u.pathname === '/tariflar' ? joriyYo() : joriyYo(u.pathname), tarif: t === 'vip' ? 'vip' : 'premium' });
  return true;
}
