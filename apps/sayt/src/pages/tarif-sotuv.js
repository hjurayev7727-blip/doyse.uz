// 18.12 (Sultan: «Premium va VIP sahifalari kreativ, vau, sotuvchi bo'lsin»; 14 karta, tavsiyalar bo'yicha):
// /tariflar — bitta sotuv sahifasi: to'q ko'k + oltin hero, toj kiygan maskot, haqiqiy raqamlar, 3 kunlik sinov,
// Oylik / 3 oylik («Eng foydali») / VIP kartalari — Payme shu yerning o'zida, solishtirish jadvali, FAQ, pastda yopishqoq tugma.
// Narxlar faqat serverdan (stats.p, sub.status.plans) — sahifada narx yozib qo'yilmaydi.
import '../styles/tarif-sotuv.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api, apiGet } from '../core/api.js';
import { statistika, imtihongacha } from '../core/malumot.js';
import { tolovgaOt } from '../core/tolov.js';
import { tugma, qator, kirishUrl, xabarnoma } from '../ui/komponent.js';
import { maskot, konfetti } from '../ui/maskot.js';
import { tariflar as TARIF_MATN } from '../data/tariflar.js';

const SOM = n => son(n) + ' so‘m';

// Solishtirish: [nom, bepul, premium, vip] — true = ✓, false = —, matn = o'zi
const JADVAL = [
  ['Barcha fanlar va mavzular', true, true, true],
  ['Kunlik test', true, true, true],
  ['O‘yinlar', 'kuniga 3 ta', 'cheksiz', 'cheksiz'],
  ['Mashq va sinov imtihonlari', 'cheklangan', 'cheksiz', 'cheksiz'],
  ['Xatolar jildi (1, 3, 7 kun takrori)', false, true, true],
  ['AI ustoz va AI generator', false, true, true],
  ['Konspektlar, 28 variant, GIPER', false, true, true],
  ['Batafsil statistika va zaif mavzular', false, true, true],
  ['Ustoz bilan guruh darslari', false, false, true],
  ['Shaxsiy reja va ustoz nazorati', false, false, true],
];

const FAQ = [
  ['To‘lov qanday qilinadi?', 'Kartadagi «Payme» tugmasini bosing — Payme sahifasida Uzcard yoki Humo karta bilan to‘laysiz. Telegram ilovasida to‘lov havolasi bot chatiga keladi.'],
  ['Premium qachon ochiladi?', 'To‘lov o‘tishi bilan avtomatik, odatda bir necha soniyada. Bot sizga xabar yuboradi.'],
  ['Avtomatik yechib olinadimi?', 'Yo‘q. Payme orqali bir marta to‘laysiz, muddat tugagach o‘zingiz xohlasangiz uzaytirasiz.'],
  ['Kartaga o‘tkazma bilan to‘lasa bo‘ladimi?', 'Ha. «Karta orqali» ni tanlab, chek rasmini yuboring — tekshirilgach Premium ochiladi.'],
  ['VIP Premiumdan nimasi bilan farq qiladi?', 'VIP — Premiumdagi hammasi va ustoz bilan jonli guruh darslari, shaxsiy reja va nazorat.'],
  ['Savolim bor, kimga yozaman?', 'Profil → Murojaat yoki Telegram botimizga yozing, tez javob beramiz.'],
];

export default async function tarifSotuv() {
  const kirgan = kirganmi();
  const [s, st, gr, ak] = await Promise.all([
    statistika(),
    kirgan && S.stok ? api('sub.status', { stok: S.stok }).catch(() => null) : null,
    kirgan ? api('web.aplus', { token: S.token, x: 'dars.home' }).catch(() => null) : null,
    apiGet('ak', {}, { ttl: 600_000 }).catch(() => null),
  ]);
  const p = s.p || {};
  const reja = Object.fromEntries((st?.plans || []).map(x => [x.k, x]));
  const narx = {
    m: reja.m?.price || p.m || 0,
    q: reja.q?.price || p.q || 0,
    v: p.v || 0,
  };
  const qOy = narx.q ? Math.round(narx.q / 3) : 0;
  const tejash = narx.m && narx.q ? Math.round((1 - narx.q / (narx.m * 3)) * 100) : 0;
  const premiumda = !!(S.premium || st?.on);
  const qoldi = st?.until ? Math.max(0, Math.ceil((st.until - Date.now()) / 864e5)) : null;
  const sinovBor = kirgan && st && !st.on && !st.trialUsed && !st.trial && (p.trial || 0) > 0;
  const kun = imtihongacha(s.exam);
  const qs = new URLSearchParams(location.search);

  // --- to'lov ---
  const band = new Set();
  const premiumOl = k => async e => {
    if (!kirgan) return location.assign(kirishUrl('/tariflar'));
    if (band.has(k)) return;
    band.add(k);
    e.currentTarget.classList.add('ts-yuklanmoqda');
    const r = await api('pay.new', { stok: S.stok, plan: k, method: 'payme', site: 1 });
    band.delete(k);
    e.currentTarget?.classList.remove('ts-yuklanmoqda');
    if (r.url) return tolovgaOt(r);
    xabarnoma(r.err === 'slow' ? 'Biroz kutib, qayta urinib ko‘ring' : 'To‘lov ochilmadi, qayta urinib ko‘ring', 'xato');
  };
  const vipOl = async () => {
    if (!kirgan) return location.assign(kirishUrl('/tariflar'));
    const r = await api('web.vip.buy', { token: S.token, method: 'payme' });
    if (r.url) return tolovgaOt(r);
    xabarnoma(r.err === 'slow' ? 'Biroz kutib, qayta urinib ko‘ring' : 'To‘lov ochilmadi, qayta urinib ko‘ring', 'xato');
  };
  const sinovOl = async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const r = await api('sub.trial', { stok: S.stok });
    if (r.ok) {
      konfetti(btn);
      xabarnoma('Premium 3 kunga ochildi! Omad 🎉', 'ok');
      return setTimeout(() => location.reload(), 1400);
    }
    btn.disabled = false;
    xabarnoma(r.err === 'used' ? 'Bepul sinov avval ishlatilgan' : r.err === 'tgonly' ? 'Sinov uchun Telegram bilan kiring' : 'Bo‘lmadi, qayta urinib ko‘ring', 'xato');
  };
  const kartaOrqali = h('a.ts-karta-yol', { href: kirgan ? '/kabinet/tolovlar?tarif=premium' : kirishUrl('/kabinet/tolovlar?tarif=premium') }, 'Kartaga o‘tkazma bilan to‘lash');

  // --- hero ---
  const mask = maskot({ kay: 'quvonch', libos: 'toj', o: 150, gapir: true, cls: 'ts-maskot', ayt: true, gaplar: ['Premium — eng qisqa yo‘l!', 'Imtihonga birga tayyorlanamiz 💪', 'Toj sizga ham yarashadi 👑', 'Xatolaringizni eslab qolaman'] });
  const raqam = (n, nom) => h('div.ts-raqam', h('b', { 'data-son': n }, son(n)), h('span', nom));
  const hero = h(
    'header.ts-hero',
    h('div.ts-nur', { 'aria-hidden': 'true' }),
    h(
      'div.ts-hero__matn',
      h('span.ts-ust', '👑 Doyse Premium'),
      h('h1.ts-h1', 'Milliy sertifikatga ', h('em', 'ishonch bilan'), ' tayyorlaning'),
      h('p.ts-hero__izoh', 'Cheksiz mashq, AI ustoz va xatolaringizni eslab qoladigan takrorlash. Kuniga 15 daqiqa — aynan zaif mavzularingizga.'),
      kun != null && kun <= 365 && h('div.ts-sanoq', h('b', String(kun)), h('span', 'kun qoldi', h('small', 'Milliy sertifikat imtihonigacha'))),
      h(
        'div.ts-hero__amal',
        premiumda
          ? h('div.ts-faol', '✓ ', S.vip ? 'VIP' : 'Premium', ' faol', qoldi != null ? ' · ' + qoldi + ' kun qoldi' : '')
          : sinovBor
            ? tugma((p.trial || 3) + ' kun bepul sinab ko‘rish', { tur: 'sariq', onclick: sinovOl })
            : !kirgan
              ? tugma('Kirish va ' + (p.trial || 3) + ' kun bepul', { tur: 'sariq', href: kirishUrl('/tariflar') })
              : null,
        h('a.ts-pastga', { href: '#ts-narx' }, 'Tariflarni ko‘rish ↓'),
      ),
      s.n && h('div.ts-raqamlar', raqam(s.n.talaba || 0, 'talaba'), raqam(s.n.javob || 0, 'javob berilgan'), raqam((s.fans || []).length, 'fan')),
    ),
    h('div.ts-hero__maskot', mask),
  );

  // --- narx kartalari ---
  const foyda = L => h('ul.ts-foyda', ...L.map(x => h('li', x)));
  const T = TARIF_MATN(p);
  const karta = ({ kod, nom, narxi, birlik, eski, izoh, nishon, L, amal, cls = '' }) =>
    h(
      'article.ts-karta' + cls,
      { 'data-kod': kod },
      nishon && h('span.ts-nishon', nishon),
      h('h3.ts-karta__nom', nom),
      h('div.ts-karta__narx', h('b', narxi ? son(narxi) : '—'), h('span', ' so‘m', h('small', birlik))),
      eski && h('div.ts-karta__eski', eski),
      izoh && h('p.ts-karta__izoh', izoh),
      foyda(L),
      amal,
    );
  const payme = (matn, onclick, tur = 'sariq') => tugma(matn, { tur, keng: true, onclick });
  const kartalar = h(
    'section.ts-narxlar#ts-narx',
    { 'aria-label': 'Tariflar' },
    h('h2.ts-h2', 'O‘zingizga mosini tanlang'),
    h('p.ts-h2-izoh', 'Bir marta to‘lov, avtomatik yechib olinmaydi. Payme yoki kartaga o‘tkazma.'),
    h(
      'div.ts-kartalar',
      narx.m > 0 &&
        karta({
          kod: 'm',
          nom: 'Premium · Oylik',
          narxi: narx.m,
          birlik: '/ 30 kun',
          izoh: 'Sinab ko‘rish uchun qulay',
          L: T[1].L,
          amal: payme(premiumda && !S.vip ? 'Uzaytirish · Payme' : 'Payme orqali olish', premiumOl('m'), 'oq'),
        }),
      narx.q > 0 &&
        karta({
          kod: 'q',
          nom: 'Premium · 3 oylik',
          narxi: narx.q,
          birlik: '/ 90 kun',
          eski: qOy ? 'oyiga atigi ' + SOM(qOy) + (tejash > 0 ? ' · ' + tejash + '% tejaysiz' : '') : null,
          izoh: 'Imtihongacha butun tayyorgarlik',
          nishon: '⭐ Eng foydali',
          cls: '.ts-karta--asosiy',
          L: [...T[1].L, 'Imtihon mavsumiga yetadi'],
          amal: payme('Payme orqali olish', premiumOl('q')),
        }),
      narx.v > 0 &&
        karta({
          kod: 'v',
          nom: 'VIP',
          narxi: narx.v,
          birlik: '/ 30 kun',
          izoh: 'Natijani jiddiy oshirmoqchilar uchun',
          nishon: '👑 VIP',
          cls: '.ts-karta--vip',
          L: T[2].L,
          amal: payme(S.vip ? 'VIP ni uzaytirish' : 'VIP olish · Payme', vipOl, 'oltin'),
        }),
    ),
    kartaOrqali,
  );

  // --- solishtirish ---
  const belgi = v => (v === true ? h('span.ts-ha', { 'aria-label': 'bor' }, '✓') : v === false ? h('span.ts-yoq', { 'aria-label': 'yo‘q' }, '—') : h('span.ts-matn', v));
  const jadval = h(
    'section.ts-solish',
    h('h2.ts-h2', 'Nima ochiladi?'),
    h(
      'div.ts-jadval-ramka',
      h(
        'table.ts-jadval',
        h('thead', h('tr', h('th', ''), h('th', 'Bepul'), h('th.ts-ust-p', 'Premium'), h('th.ts-ust-v', 'VIP'))),
        h('tbody', ...JADVAL.map(([nom, ...v]) => h('tr', h('th', { scope: 'row' }, nom), ...v.map(x => h('td', belgi(x)))))),
      ),
    ),
  );

  // --- FAQ ---
  const faq = h('section.ts-faq', h('h2.ts-h2', 'Ko‘p beriladigan savollar'), ...FAQ.map(([q, j]) => h('details.ts-savol', h('summary', q), h('p', j))));

  // --- qo'shimcha: A+ guruhlar va kurslar (avvalgi Tariflar sahifasidan) ---
  const G = gr?.join?.groups || [];
  const K = (Array.isArray(ak?.kurslar) ? ak.kurslar : Object.values(ak?.kurslar || {})).filter(k => k && !k.hidden && k.tayyor !== false && k.tayyor !== 0);
  const qoshimcha = h(
    'section.ts-qoshimcha',
    h('h2.ts-h2', 'Yana'),
    h(
      'div.ruyxat',
      G.length
        ? G.map(g => qator({ url: '/dars/yozilish?g=' + g.id, nom: g.name, izoh: [g.teacher_name, 'A+ guruh darsi'].filter(Boolean).join(' · '), ikonka: 'odamlar' }))
        : qator({ url: '/dars/yozilish', nom: 'A+ guruh darslari', izoh: 'Ustoz bilan jonli guruh, to‘lov alohida', ikonka: 'odamlar' }),
      ...(K.length ? K.slice(0, 6).map(k => qator({ url: '/kurslar/' + k.kod, nom: k.nom, izoh: k.davomiylik || 'Kurs', ikonka: 'fanlar' })) : [qator({ url: '/kurslar', nom: 'Barcha kurslar', ikonka: 'fanlar' })]),
    ),
  );

  // --- pastdagi yopishqoq panel (telefon) ---
  const asosiy = narx.q ? { nom: '3 oylik', n: narx.q, k: 'q' } : { nom: 'Oylik', n: narx.m, k: 'm' };
  const panel =
    !S.vip && asosiy.n
      ? h(
          'div.ts-panel',
          h('div.ts-panel__matn', h('small', premiumda ? 'Uzaytirish' : 'Premium · ' + asosiy.nom), h('b', SOM(asosiy.n))),
          tugma(premiumda ? 'Uzaytirish' : 'Olish', { tur: 'sariq', onclick: premiumOl(asosiy.k) }),
        )
      : null;

  const node = h('div.sahifa.ts', hero, kartalar, jadval, faq, qoshimcha, panel);

  // panel faqat kartalar ko'rinmay qolganda chiqadi
  if (panel && 'IntersectionObserver' in window) {
    const kor = new Map();
    const ko = new IntersectionObserver(
      L => {
        for (const x of L) kor.set(x.target, x.isIntersecting);
        panel.classList.toggle('ts-panel--ochiq', !kor.get(hero) && !kor.get(kartalar));
      },
      { threshold: 0 },
    );
    requestAnimationFrame(() => (ko.observe(hero), ko.observe(kartalar)));
  }
  // to'lovdan qaytganda — bayram
  if (qs.get('paid')) setTimeout(() => konfetti(mask), 400);
  // kartalar silliq chiqishi
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ch = new IntersectionObserver(L => L.forEach(x => x.isIntersecting && (x.target.classList.add('ts-korindi'), ch.unobserve(x.target))), { threshold: 0.15 });
    requestAnimationFrame(() => node.querySelectorAll('.ts-karta, .ts-solish, .ts-faq').forEach(e => (e.classList.add('ts-yashir'), ch.observe(e))));
  }
  return { title: 'Premium va VIP', node };
}
