// 18.12 (Sultan, 9-karta): qulf yoki «Premium olish» bosilganda — sahifadan chiqmay, pastdan kichik to'lov oynasi.
// Premium — bitta yo'nalish (Sertifikat yoki Fanlar), VIP — hammasi. Narxlar faqat serverdan (stats.p). To'lov — Payme (pay.new / web.vip.buy).
import '../styles/tolov-oyna.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { statistika } from '../core/malumot.js';
import { tolovgaOt } from '../core/tolov.js';
import { kirishUrl, xabarnoma } from './komponent.js';

export const YO_NOM = { s: 'Milliy sertifikat', f: 'Fanlar' };
// Joriy sahifadan yo'nalish: sertifikat bo'limi — 's', qolgani — 'f'
export const joriyYo = (yol = location.pathname) => (/^\/(sertifikat|kitob)/.test(yol) ? 's' : 'f');

export async function tolovOyna({ yo = joriyYo(), tarif = 'premium' } = {}) {
  if (!kirganmi()) return location.assign(kirishUrl(location.pathname + location.search));
  document.querySelector('dialog.to-oyna')?.remove();
  const p = (await statistika().catch(() => ({}))).p || {};
  const tejash = p.m && p.q ? Math.round((1 - p.q / (p.m * 3)) * 100) : 0;
  let k = p.q ? 'q' : 'm';
  let y = yo === 's' || yo === 'f' ? yo : 'f';
  // Boshqa yo'nalishli Premium egasi — VIP taklifi va yo'nalishni almashtirish (oyda bir marta)
  const boshqaYo = S.premium && !S.vip && S.yo && S.yo !== y;
  let vip = tarif === 'vip' || !p.m || boshqaYo;

  const narxEl = h('b.to-narx');
  const izohEl = h('small.to-izoh');
  const ctaMatn = h('span');
  const cta = h('button.to-cta', { type: 'button', onclick: () => ol() }, ctaMatn);
  const yoTugma = v => h('button.to-yo', { type: 'button', 'data-y': v, onclick: () => ((y = v), chiz()) }, v === 's' ? '🎓 ' : '📚 ', YO_NOM[v]);
  const yoQator = h('div.to-yolar', yoTugma('s'), yoTugma('f'));
  const muddat = (kod, nom) => h('button.to-muddat', { type: 'button', 'data-k': kod, onclick: () => ((k = kod), chiz()) }, nom, kod === 'q' && tejash > 0 && h('i', '−' + tejash + '%'));
  const muddatQator = h('div.to-muddatlar', muddat('m', '1 oy'), p.q ? muddat('q', '3 oy') : null);
  const tabP = h('button.to-tab', { type: 'button', onclick: () => ((vip = false), chiz()) }, 'Premium');
  const tabV = h('button.to-tab.to-tab--vip', { type: 'button', onclick: () => ((vip = true), chiz()) }, '💎 VIP');
  const vipIzoh = h('p.to-vip-izoh', 'Sertifikat + Fanlar · AI cheksiz · AI shaxsiy reja');

  const d = h(
    'dialog.to-oyna',
    { 'aria-label': 'Premium olish' },
    h('div.to-tutqich', { 'aria-hidden': 'true' }),
    h('button.to-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, '✕'),
    h('div.to-qulf', { 'aria-hidden': 'true' }, '🔒'),
    h('strong.to-sarlavha', boshqaYo ? 'Bu ' + YO_NOM[y] + ' bo‘limi' : 'Bu Premium’da'),
    boshqaYo && h('p.to-vip-izoh', 'Sizda Premium · ' + YO_NOM[S.yo] + '. VIP bilan ikkalasi ochiq.'),
    p.m && p.v ? h('div.to-tablar', tabP, tabV) : null,
    yoQator,
    vipIzoh,
    muddatQator,
    h('div.to-narxlar', narxEl, h('span', 'so‘m'), izohEl),
    cta,
    boshqaYo && h('button.to-almash', { type: 'button', onclick: almashtir }, YO_NOM[y] + 'ga almashtirish (oyda 1 marta)'),
    h('a.to-hammasi', { href: '/tariflar' + (vip ? '?tarif=vip' : ''), onclick: () => d.close() }, 'Hamma tariflar'),
  );
  function chiz() {
    d.classList.toggle('to-oyna--vip', vip);
    tabP.setAttribute('aria-pressed', String(!vip));
    tabV.setAttribute('aria-pressed', String(vip));
    for (const b of yoQator.children) b.setAttribute('aria-pressed', String(b.dataset.y === y));
    for (const b of muddatQator.children) b.setAttribute('aria-pressed', String(b.dataset.k === k));
    yoQator.hidden = vip;
    muddatQator.hidden = vip || !p.q;
    vipIzoh.hidden = !vip;
    const n = vip ? p.v : k === 'q' ? p.q : p.m;
    narxEl.textContent = son(n || 0);
    izohEl.textContent = vip ? '30 kun · hammasi' : k === 'q' ? '90 kun · oyiga ' + son(Math.round(p.q / 3)) : '30 kun · ' + YO_NOM[y];
    ctaMatn.textContent = vip ? 'VIP olish · Payme' : 'Premium olish · Payme';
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
