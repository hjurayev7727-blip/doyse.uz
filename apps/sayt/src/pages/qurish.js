// A2–A5 / S4 (15.12, Sultan — @evannicolini reellari): bir gap → AI quradi → izoh qoldirib tuzatasiz.
// Chapda suhbat (gap, qadamlar, izoh maydoni), o'ngda jonli natija: savollar birma-bir paydo bo'ladi.
// Tayyor bo'lgach avtomatik saqlanadi (Mening ishlarim) va 4 tugma: Yakka · Jonli o'yin · Guruhga vazifa · Havola.
// Server o'zgarmaydi: web.ug.ai (src free/text) · web.ug.save.
import './qurish.css';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { kirishKerak, tugma } from '../ui/komponent.js';
import { aiQuti } from '../ui/aiquti.js';
import { ishlarimYangila } from '../ui/ishlarim.js';
import { ikon } from '../ui/ikon.js';

const tok = () => ({ token: S.token, stok: S.stok || undefined });
const XATO = {
  off: 'AI hozir o‘chiq. Studiyada qo‘lda yoki Doyse bazasidan yarating.',
  budget: 'Bu oy AI byudjeti tugadi — Studiyada bazadan yarating.',
  coins: 'AI bilan yaratish 60 coin turadi — coin yetmadi.',
  limit: 'Bugungi AI limiti tugadi (kuniga 10 ta). Ertaga yana urinib ko‘ring.',
  month: 'Bu oy AI limiti tugadi.',
  src: 'Gap juda qisqa — mavzuni aniqroq yozing.',
  refusal: 'Bu mavzuda savol tuzib bo‘lmadi — boshqacha yozib ko‘ring.',
  ai: 'AI javob bermadi — bir ozdan keyin qayta urinib ko‘ring.',
  prem: 'AI bilan yaratish Premium foydalanuvchilarga ochiq.',
};
const xm = e => XATO[e] || xatoMatni(e);

/** Gapdan tur va savollar soni. */
export function gapTahlil(matn) {
  const m = matn.toLowerCase();
  const type = /millioner/.test(m) ? 'millioner' : /kazus|holat|bahs/.test(m) ? 'bahs' : 'quiz';
  const raqam = +(m.match(/\b(\d{1,2})\s*(ta|savol)/)?.[1] || m.match(/\b(\d{1,2})\b/)?.[1] || 10);
  return { type, n: Math.max(3, Math.min(raqam, 15)) };
}

const QADAM = ['Mavzu va daraja aniqlanmoqda', 'Savollar yozilmoqda', 'Har biriga izoh va modda qo‘shilmoqda', 'Lex.uz bilan tekshirilmoqda', 'Saqlanmoqda'];

export default async function qurish({ query }) {
  const gap = (query.get('q') || '').trim();
  if (!kirganmi()) return { title: 'Yaratish', node: h('div.sahifa', kirishKerak('Bir gapdan test yaratish')) };
  if (!gap)
    return {
      title: 'Yangi yaratish',
      node: h('div.sahifa.qr-bosh', h('h1.qr-bosh__nom', 'Nima quramiz?'), h('p.qr-bosh__iz', 'Bir gap yozing — test, kazus yoki o‘yin ko‘z oldingizda tayyor bo‘ladi.'), aiQuti()),
    };

  const { type, n } = gapTahlil(gap);
  const G = { id: '', type, title: '', items: [], set: { tm: 0, sh: 1 }, pub: 0 };
  const suhbat = h('div.qr-suhbat', { 'aria-live': 'polite' }, h('div.qr-men', gap));
  const kartalar = h('div.qr-kartalar');
  const nom = h('h1.qr-nom', 'Qurilmoqda…');
  const meta = h('span.qr-meta', n + ' ta savol');
  const amal = h('div.qr-amal');
  let band = false;

  const izoh = h('textarea.qr-izoh__matn', {
    rows: 1,
    placeholder: 'Izoh qoldiring: “3-savolni qiyinroq qil”',
    'aria-label': 'Izoh qoldiring',
    onkeydown: e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), yuborIzoh()),
  });
  const izohForma = h('form.qr-izoh', { onsubmit: e => (e.preventDefault(), yuborIzoh()) }, izoh, h('button.aiq__yub', { type: 'submit', 'aria-label': 'Yuborish' }, '↑'));

  const savolKarta = (x, i, yangi) =>
    h(
      'article.qr-sav',
      { class: yangi ? 'qr-sav--yangi' : '', style: `--k:${i}` },
      h('small', i + 1 + '-savol'),
      h('p', x.q),
      h('div.qr-var', ...(x.o || []).filter(Boolean).map((o, j) => h('span', { class: j === x.c ? 't' : '' }, o, j === x.c ? ' ✓' : ''))),
      x.e ? h('p.qr-sav__iz', x.e) : null,
    );
  const skeletlar = k => Array.from({ length: k }, (_, i) => h('article.qr-sav.qr-sav--skelet', { 'aria-hidden': 'true', style: `--k:${i}` }, h('small', i + 1 + '-savol'), h('p', ' '), h('div.qr-var', h('span', ' '), h('span', ' '), h('span', ' '))));

  /** Qadamlar ro'yxati: AI javobigacha birma-bir yonadi. */
  function qadamlar(sarlavha) {
    const li = QADAM.map(t => h('li.k', h('i'), t));
    const blok = h('div.qr-ai', h('p', sarlavha), h('ol.qr-qadam', ...li));
    suhbat.append(blok);
    let k = 0;
    const yoq = () => {
      li.forEach((l, i) => (l.className = i < k ? 'ok' : i === k ? 'h' : 'k'));
    };
    yoq();
    const tm = setInterval(() => k < QADAM.length - 2 && (k++, yoq()), 2600);
    return {
      tugat: ok => {
        clearInterval(tm);
        k = ok ? QADAM.length : k;
        li.forEach((l, i) => (l.className = ok || i < k ? 'ok' : i === k ? 'x' : 'k'));
        // tugagan qadamlar bitta qatorga yig'iladi — suhbat qisqa qoladi
        if (ok) setTimeout(() => blok.querySelector('ol')?.replaceWith(h('p.qr-qisqa', '✓ ' + QADAM.length + ' qadam bajarildi')), 900);
      },
      saqla: () => ((k = QADAM.length - 1), yoq()),
    };
  }

  async function saqla() {
    const r = await api('web.ug.save', { ...tok(), g: { id: G.id || undefined, type: G.type, title: G.title, set: G.set, pub: 0, items: G.items.map(x => ({ ...x, o: (x.o || []).filter(Boolean) })) } });
    if (!r.ok) return r;
    G.id = r.id;
    ishlarimYangila();
    return r;
  }

  function amallar() {
    const url = location.origin + '/u/' + G.id;
    mount(
      amal,
      tugma('Yakka ishlash', { href: '/u/' + G.id, ikonka: 'oyinlar' }),
      tugma('Jonli o‘yin (PIN)', { tur: 'oq', href: '/jonli/yangi?ug=' + G.id }),
      tugma('Guruhga vazifa', { tur: 'oq', href: '/ustoz' }),
      tugma('Havola', { tur: 'oq', onclick: e => (navigator.clipboard?.writeText(url), (e.currentTarget.textContent = 'Nusxalandi ✓')) }),
      h('a.qr-tahrir', { href: '/studiya/yarat?id=' + G.id }, 'Qo‘lda tahrir'),
    );
  }

  async function qur(src, text, eski = []) {
    band = true;
    izohForma.classList.add('band');
    const q = qadamlar(src === 'free' ? 'Quryapman. Bir necha soniya — savollar birma-bir paydo bo‘ladi.' : 'Izohingiz bo‘yicha o‘zgartiryapman.');
    if (!eski.length) mount(kartalar, skeletlar(Math.min(n, 6)));
    const r = await api('web.ug.ai', { ...tok(), type: G.type, src, topic: gap, text, n: src === 'free' ? n : Math.max(3, eski.length || n) });
    if (r.err || !r.items?.length) {
      q.tugat(false);
      band = false;
      izohForma.classList.remove('band');
      suhbat.append(h('div.qr-ai.qr-ai--xato', h('p', xm(r.err || 'ai')), r.err === 'off' || r.err === 'budget' ? h('a', { href: '/studiya/yarat?mavzu=' + encodeURIComponent(gap) }, 'Studiyada ochish →') : null));
      if (!eski.length) mount(kartalar);
      return;
    }
    const eskiQ = new Set(eski.map(x => x.q));
    G.title = G.title || r.title || gap.slice(0, 60);
    G.items = r.items.map(x => ({ ...x, o: (x.o || []).slice(0, 4) }));
    nom.textContent = G.title;
    meta.textContent = G.items.length + ' ta savol · ' + (G.type === 'bahs' ? 'kazus' : G.type === 'millioner' ? 'Millioner' : 'test');
    mount(kartalar, G.items.map((x, i) => savolKarta(x, i, eski.length && !eskiQ.has(x.q))));
    q.saqla();
    const s = await saqla();
    q.tugat(!!s.ok);
    band = false;
    izohForma.classList.remove('band');
    if (!s.ok) return suhbat.append(h('div.qr-ai.qr-ai--xato', h('p', xm(s.err))));
    suhbat.append(h('div.qr-ai', h('p', eski.length ? 'O‘zgartirdim — sariq ramkadagilar yangi.' : 'Tayyor. «Mening ishlarim»ga saqlandi. Biror narsa yoqmasa — pastga izoh yozing.')));
    amallar();
    suhbat.scrollTop = suhbat.scrollHeight;
  }

  function yuborIzoh() {
    const t = izoh.value.trim();
    if (!t || band || !G.items.length) return;
    izoh.value = '';
    suhbat.append(h('div.qr-men', t));
    const matn = 'AMALDAGI SAVOLLAR (JSON):\n' + JSON.stringify(G.items) + '\n\nO‘QITUVCHI IZOHI — shu o‘zgarishni kiriting, qolgan savollarni imkon qadar o‘zgarishsiz qoldiring: ' + t;
    qur('text', matn, G.items);
  }

  const node = h(
    'div.qr-sahifa',
    h(
      'div.qr',
      h('div.qr-chap', suhbat, izohForma),
      h('section.qr-ong', { 'aria-label': 'Natija' }, h('div.qr-bosh2', nom, meta), kartalar, amal),
    ),
  );
  queueMicrotask(() => qur('free', ''));
  return { title: 'Yaratish: ' + gap.slice(0, 40), node };
}
