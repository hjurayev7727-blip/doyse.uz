// Studiya (16.12.2026, Sultan 12 karta): tabsiz bosh ekran — «+ Yangi dars», Darslarim, Tayyor qoliplar, kichik havolalar (Ishlarim, Kutubxona, Natijalar).
// Yaratish: «Nima yaratamiz?» (6 tur) → Dars generatori (3 qadam: mavzu → format → to'ldirish) → qoliplar (Jazo tayinlash darsi — bitta namuna)
// → interaktiv elementlar → jonli ma'ruza (doskada slayd, telefonda pult). Hamma yarata oladi (bepul limit); AI va katta hajm — Premium.
// Yaratish: dars generatori (/studiya/dars), o'yin/test (/studiya/yarat), jonli o'yin (/jonli/yangi) — hammasi yangi dizaynda.
import '../styles/bolimlar.css';
import './studiya.css';
import { h, son, mount } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bolimBosh, sekSarlavha, ommabopQator, kirishKerak, bosh, tugma, chiplar, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { api, apiGet } from '../core/api.js';
import { bor } from '../core/router.js';
import { OZ_K, oyinTanlovi, sinovda, DOSKA_NOM, KON_QOSHIMCHA, yangiOyin } from '../core/darsQurish.js';
import { KUYLAR, qoshiqlarYukla } from '../core/ovoz.js';
import { mavzuQidiruv, mavzuSavollari } from './mavzu-select.js';
import { ishlarim } from './studiya-ish.js';
import { belgilar } from './toplam.js';
import { yozibAlmash } from '../ui/yozib.js';
import './studiya-sehr.css';
import { komp } from '../ui/komp.js';

const TURLAR = [
  { id: 'dars', nom: 'Dars', tavsif: '3 qadam: mavzu, savollar, o‘yin uslubi', rasm: '/rasm/oyin/byuro.webp' },
  { id: 'jonli', nom: "Jonli o'yin", tavsif: 'Sinf PIN bilan qo‘shiladi, doskada natija', rasm: '/rasm/oyin/race.webp' },
  { id: 'maruza', nom: "Jonli ma'ruza", tavsif: 'Slaydlar doskada, pult telefonda, ichida savollar', rasm: '/rasm/kampus/auditoriya.webp' },
  { id: 'viktorina', nom: 'Test / viktorina', tavsif: 'Istalgan o‘yin mexanikasida o‘ynaladi', rasm: '/rasm/oyin/quiz.webp' },
  { id: 'kazus', nom: 'Kazus', tavsif: 'Holat → savol → ochiq javob, AI baho', rasm: '/rasm/oyin/dalil.webp' },
  { id: 'kartochka', nom: 'Kartochkalar', tavsif: 'Atama va ta’riflarni yodlash to‘plami', rasm: '/rasm/oyin/juft.webp' },
];

const TABLAR = [
  { id: '', nom: 'Yaratish' },
  { id: 'mening', nom: 'Ishlarim' }, // P83
  { id: 'kutubxona', nom: 'Kutubxona' },
  { id: 'natijalar', nom: 'Natijalar' },
];

/** Studiya turi → yangi sahifa (11.12.2026: eski /oyna/studiya/* o'rniga). */
const MANZIL = {
  viktorina: '/studiya/yarat?tur=quiz',
  kartochka: '/studiya/yarat?tur=xotira',
  kazus: '/studiya/yarat?tur=bahs',
  jonli: '/jonli/yangi',
  dars: '/studiya?format=oyinli#st-gen',
  maruza: '/studiya?format=maruza#st-gen',
  mening: '/studiya?tab=mening',
  natijalar: '/studiya?tab=natijalar',
};
const kir = u => (kirganmi() ? u : '/kirish?qayt=' + encodeURIComponent(u));
const oyna = (tur, q = {}) => {
  const u = tur === 'maruza' && q.fan ? '/studiya?format=maruza&fan=' + q.fan + '#st-gen' : MANZIL[tur] || '/studiya';
  return kirganmi() ? u : '/kirish?qayt=' + encodeURIComponent(u);
};

export default async function studiya({ query }) {
  const tab = TABLAR.some(t => t.id === query?.get('tab')) ? query.get('tab') : '';
  const r = await fanlar().catch(() => ({ fans: [] }));
  const F = (r.fans || []).filter(f => f.st !== 'soon');

  const ichi = tab === 'mening' ? mening() : tab === 'kutubxona' ? kutubxona(F) : tab === 'natijalar' ? natijalar() : yaratish(F, query?.get('tur'), query?.get('format'), query?.get('fan'), { set: query?.get('set') || '', mavzu: query?.get('mavzu') || '' });

  const node = h(
    'div.sahifa.st-ish',
    bolimBosh({
      nom: 'Studio',
      izoh: 'Dars va o‘yin yarating — yaratgan har kim Creator',
      rasm: '/rasm/kampus/kinozal.webp',
      // 16.12 (47 karta, 17A): Kutubxona va Natijalar — sarlavha yonida ixcham ikonkalar; «Barcha ishlarim» yo'q
      amal: h(
        'nav.st-ikonlar',
        { 'aria-label': 'Studiya bo‘limlari' },
        ...[
          ['Kutubxona', '/studiya?tab=kutubxona', 'kitob'],
          ['Natijalar', '/studiya?tab=natijalar', 'grafik'],
        ].map(([n, u, ik]) => h('a', { href: u, 'aria-current': tab && u.endsWith(tab) ? 'page' : null }, ikon(ik, { o: 20 }), h('span', n))),
      ),
    }),
    ...[ichi].flat(),
  );
  return { title: 'Studio', desc: "Uch qadamda dars yaratish, tayyor qoliplar, jonli o'yin va jonli ma'ruza. Bepul limit bilan hamma uchun.", node };
}

function yaratish(F, tanlangan, format, fanId, boshMavzu = {}) {
  const tur = TURLAR.some(t => t.id === tanlangan) ? tanlangan : format || fanId ? 'dars' : null;
  // 16.12 (Sultan, 47 karta 22A): tur chiplari yo'q — hammasi «Dars»; Kazus, Ma'ruza katalogda «Dars qismlari»
  if (tur) return [yangiDars(F, format, fanId, boshMavzu), !kirganmi() && kirishKerak('Yaratish')];
  // 16.12 (Sultan, 47 karta 5A, 10A, 15A, 17A-20A): bosh ekran — «+ Yangi dars» va bitta «Ishlarim» (oxirgi 4 ta + Barchasi).
  // Qoliplar Yaratish ichida; AI savol, Uyga vazifa, Takliflar havolalari yo'q (Yaratish, Natijalar va Kutubxona ichida).
  return [
    sehrliSahna(F),
    // 17.12 (telefon 42A): Kutubxona va Natijalar — «Yangi dars» ostida 2 tugma (faqat telefonda)
    h(
      'nav.st-tez',
      { 'aria-label': 'Studiya bo‘limlari' },
      h('a', { href: '/studiya?tab=kutubxona' }, ikon('kitob', { o: 22 }), h('span', 'Kutubxona')),
      h('a', { href: '/studiya?tab=natijalar' }, ikon('grafik', { o: 22 }), h('span', 'Natijalar')),
    ),
    kirganmi() && h('section', sekSarlavha('Ishlarim', { id: 'st-men', barchasi: '/studiya?tab=mening' }), ishlarim({ son: 4, bosh: true })),
    !kirganmi() && kirishKerak('Yaratish'),
  ];
}

/* 18.12 (Sultan 10-punkt): «Studio oddiy boshlanmasin — u mo'jiza yaratadi». To'q ko'k sahna, suzuvchi o'yin kartalari,
   mavzu shu yerning o'zida yoziladi (bazadan tanlansa — darhol o'sha mavzu bilan Yangi dars ochiladi). Faqat brend ranglari. */
const SEHR_OYIN = [
  ['race', 'Poyga'],
  ['quiz', 'Viktorina'],
  ['bal', 'Sharlar'],
  ['plane', 'Samolyot'],
  ['fish', 'Baliq ovi'],
  ['yol', 'Poyezd'],
];
const SEHR_MISOL = ['Jinoyat tarkibi', 'Davlat xizmati', 'Jazo tayinlash', 'Mulk huquqi', 'Konstitutsiyaviy tuzum asoslari'];
function sehrliSahna(F) {
  const ket = u => bor(kir(u));
  const m = mavzuQidiruv(F, {
    placeholder: SEHR_MISOL[0],
    ozgar: () => m.val() && ket('/studiya?tur=dars&set=' + encodeURIComponent(m.val())),
  });
  const kirit = m.node.querySelector('input');
  yozibAlmash(kirit, SEHR_MISOL.map(x => x + '…'));
  const yubor = e => {
    e.preventDefault();
    if (m.val()) return ket('/studiya?tur=dars&set=' + encodeURIComponent(m.val()));
    const t = m.matn();
    ket('/studiya?tur=dars' + (t ? '&mavzu=' + encodeURIComponent(t.slice(0, 120)) : ''));
  };
  return h(
    'section.st-sehr',
    { 'aria-labelledby': 'st-sehr-sar' },
    h('div.st-sehr__fon', { 'aria-hidden': 'true' }, h('i'), h('i'), ...Array.from({ length: 14 }, (_, i) => h('b', { style: { '--i': i, '--t': 10 + ((i * 37) % 80) + '%' } }))),
    h(
      'div.st-sehr__oyinlar',
      { 'aria-hidden': 'true' },
      ...SEHR_OYIN.map(([r, nom], i) => h('figure.st-sehr__k', { style: { '--i': i } }, h('img', { src: '/rasm/oyin/' + r + '.webp', alt: '', loading: i < 3 ? 'eager' : 'lazy' }), h('figcaption', nom))),
    ),
    h(
      'div.st-sehr__matn',
      h('h2#st-sehr-sar', 'Bugun qanday ', h('span', 'dars'), ' yaratamiz?'),
      h('form.st-sehr__forma', { onsubmit: yubor }, h('span.st-sehr__ik', ikon('qidiruv', { o: 20 })), m.node, h('button.st-sehr__tugma', { type: 'submit' }, ikon('uchqun', { o: 18 }), h('span', 'Yaratish'))),
    ),
  );
}

/** Format → eski konstruktor qolipi (TPL: toliq · maruza · nazorat · klassik; o'yinli — 3/5/7 o'yin zanjiri). */
const FORMAT_QOLIP = { maruza: 'maruza', teskari: 'maruza', seminar: 'klassik', nazorat: 'nazorat', oyinli: 'toliq', maruza12: 'maruza12' };
/** H9: mavzusi yo'q fan — kulrang holat + «AI bilan tuzish» (60 coin, Premium/ustozga bepul). */
function aiBosh(fanNom) {
  const tekin = S.premium || S.vip || S.ustoz;
  return h(
    'div.g-bo-sh',
    h('span', 'Bu fanda hali tayyor savol yo‘q. AI mavzu bo‘yicha savollar tuzib beradi.'),
    h('a.btn.btn--sariq.btn--kichik', { href: kir('/studiya/yarat?tur=quiz&mavzu=' + encodeURIComponent(fanNom)) }, ikon('uchqun', { o: 16 }), tekin ? 'AI bilan tuzish' : 'AI bilan tuzish · 60 coin'),
  );
}

/* Yangi dars — bitta ekran (16.12, Sultan 47 karta 15A, 22A-31A, 41):
   chapda: «Mavzu yozing…» qidiruvi + «Qolipdan boshlash ▾», bir qatorli manba almashtirgich [Doyse bazasi | O'zim yozaman | AI],
   «15 savol · har o'yinga 5 ta» qatori, kichik «Doskada» ko'rinish, yig'ma Sozlamalar (musiqa, uyga vazifa).
   o'ngda: bitta o'yinlar katalogi — bosilgan o'yinga tartib raqami chiqadi, qayta bosilsa olinadi, raqamli kartalar sudrab almashtiriladi.
   pastda: «Yaratish va boshlash» + kichik «Faqat saqlash». Reyting chastotasi bu yerda yo'q (doskada tanlanadi). Holat qoralama bo'lib saqlanadi. */
const QORALAMA = 'dy_st_qoralama';
const KON_GURUH = () => [
  ['Savolli o‘yinlar', oyinTanlovi().map(([k, nom, izoh]) => ({ k, nom, izoh, rasm: k, sinov: sinovda(k) }))],
  ['Doska o‘yinlari · telefonsiz', DOSKA_NOM.map(([g, nom, rasm]) => ({ k: 'dg:' + g, nom, izoh: 'Doskada butun sinf', rasm }))],
  ['Dars qismlari', KON_QOSHIMCHA.map(([k, nom, rasm, izoh]) => ({ k, nom, izoh, rasm }))],
];
const konNom = k => KON_GURUH().flatMap(g => g[1]).find(x => x.k === k);
const savolliK = k => k.startsWith('dg:') || oyinTanlovi().some(([x]) => x === k);
function yangiDars(F, format, fanId, boshMavzu = {}) {
  const q0 = (() => {
    try {
      return JSON.parse(localStorage.getItem(QORALAMA)) || {};
    } catch {
      return {};
    }
  })();
  const st = { manba: q0.manba || 'baza', oyin: Array.isArray(q0.oyin) && q0.oyin.length ? [...new Set(q0.oyin.filter(konNom))] : ['quiz'], tm: q0.tm ?? 20, mus: q0.mus ?? 'kutish', uy: q0.uy ?? 1, tpl: q0.tpl || FORMAT_QOLIP[format] || 'toliq', tur: /^(maruza|seminar)(45|80)$/.test(q0.tpl || '') ? q0.tpl.replace(/\d+/, '') : '', sets: [...new Set(Array.isArray(q0.sets) && q0.sets.length ? q0.sets : q0.set ? [q0.set] : [])].filter(x => /^[a-z0-9]+-[a-z0-9]+$/.test(x)), sn: Math.max(0, Math.min(2000, +q0.sn || 0)) };
  const nomlar = new Map(); // 18.12: mavzu kodi → nomi
  const birinchi = () => st.sets[0] || m.val();
  const nomi = set => nomlar.get(set) || (set === m.val() ? m.nom() : set);
  const saqla = () => localStorage.setItem(QORALAMA, JSON.stringify({ ...st, set: birinchi() }));
  const m = mavzuQidiruv(F, { bosh: q0.set || (fanId ? '' : ''), ozgar: () => (qidiruvdanQosh(), saqla(), sanoq(), korish()) });
  /* 18.12 (Sultan): bir nechta mavzu — qidiruvdan tanlansa ro'yxatga qo'shiladi; fandan ptichka bilan ham belgilanadi (istalgan fandan) */
  const qidiruvdanQosh = () => {
    const v = m.val();
    if (!v) return;
    nomlar.set(v, m.nom());
    if (!st.sets.includes(v)) st.sets.push(v);
    m.qoy('');
    mavzuChiz();
  };
  const mavzular = new Map(); // set → { set, fan, nom, n }
  const mavzuRoy = apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({})).then(R => {
    for (const g of R.list || []) {
      const k = g.fan + '-' + g.t;
      const x = mavzular.get(k) || { set: k, fan: g.fan, nom: g.title, n: 0 };
      x.n = Math.max(x.n, g.jami || g.n || 0);
      mavzular.set(k, x);
      nomlar.set(k, x.nom);
    }
    // 18.12 (Studio sahnasi): ?set= yoki ?mavzu= bilan kelsa — mavzu darhol belgilanadi (nomi bo'yicha topilmasa qidiruvga yoziladi)
    const kichik = t => String(t || '').toLocaleLowerCase('uz').replace(/[‘’ʻʼ`']/g, "'").trim();
    const topil = boshMavzu.set && mavzular.has(boshMavzu.set) ? boshMavzu.set : boshMavzu.mavzu ? [...mavzular.values()].find(x => kichik(x.nom) === kichik(boshMavzu.mavzu))?.set || [...mavzular.values()].find(x => kichik(x.nom).includes(kichik(boshMavzu.mavzu)))?.set : '';
    if (topil && !st.sets.includes(topil)) ((st.sets = [topil, ...st.sets.filter(x => x !== topil)]), (fanTanla.value = topil.split('-')[0]), saqla());
    else if (!topil && boshMavzu.mavzu) {
      const k = m.node.querySelector('input');
      if (k) ((k.value = boshMavzu.mavzu), k.dispatchEvent(new Event('input')));
    }
    mavzuChiz();
    sanoq();
  });
  // 19.12 (Sultan): faqat bazadan emas — o'z fanini va mavzusini yozsa, AI Creator yaratib beradi
  const fanOz = h('input.kiritma.kon-mv__fanoz', { type: 'text', maxlength: 80, placeholder: 'Fan nomini yozing', 'aria-label': 'Fan nomi', hidden: true, oninput: () => (sanoq(), korish()) });
  const fanTanla = h('select.kiritma', { 'aria-label': 'Fan', onchange: () => { const oz = fanTanla.value === '_oz'; fanOz.hidden = !oz; mvYig.hidden = oz; if (oz) { st.sets = []; saqla(); manbaQoy('ai'); fanOz.focus(); } mavzuChiz(); sanoq(); korish(); } }, ...F.map(f => h('option', { value: f.id }, f.n)), h('option', { value: '_oz' }, 'Boshqa fan (o‘zim yozaman)'));
  fanTanla.value = (st.sets[0] || '').split('-')[0] || fanId || F[0]?.id || '';
  const mvRuyxat = h('div.kon-mv__ruy.kon-mv__lenta', { role: 'group', 'aria-label': 'Fan mavzulari' });
  const mvChip = h('div.kon-mv__chip', { 'aria-live': 'polite' });
  // 19.12 (Sultan): mavzular ro'yxati uzun turmasin — bosganda ochiladi
  const mvSon = h('span.kon-mv__son');
  const mvYig = h('details.kon-mv__yig', h('summary.kon-mv__sar', h('span', 'Mavzular'), mvSon), mvRuyxat);
  const belgi = (set, on) => {
    const i = st.sets.indexOf(set);
    if (on && i < 0) st.sets.push(set);
    if (!on && i >= 0) st.sets.splice(i, 1);
    saqla();
    mavzuChiz();
    sanoq();
    korish();
  };
  function mavzuChiz() {
    const T = [...mavzular.values()].filter(x => x.fan === fanTanla.value);
    mount(
      mvRuyxat,
      T.length
        ? h('button.btn.btn--oq.btn--kichik.kon-mv__hammasi', { type: 'button', onclick: () => ((T.every(x => st.sets.includes(x.set)) ? T.forEach(x => belgi(x.set, false)) : T.forEach(x => belgi(x.set, true)))) }, T.every(x => st.sets.includes(x.set)) ? 'Belgini olib tashlash' : 'Hammasini belgilash')
        : h('p.kichik', mavzular.size ? 'Bu fanda hali mavzu yo‘q.' : 'Mavzular yuklanmoqda…'),
      ...T.map(x => h('label.kon-mv__q', h('input', { type: 'checkbox', checked: st.sets.includes(x.set), onchange: e => belgi(x.set, e.target.checked) }), h('span', x.nom), x.n ? h('small', x.n + ' savol') : null)),
    );
    const tan = T.filter(x => st.sets.includes(x.set)).length;
    mvSon.textContent = T.length ? (tan ? tan + ' / ' : '') + T.length : '';
    mount(mvChip, ...st.sets.map(k => h('button.chip.kon-mv__c', { type: 'button', title: 'Olib tashlash', onclick: () => belgi(k, false) }, nomi(k) + ' ×')));
  }
  const xabar = h('p.g-izoh', { role: 'status' });

  /* 17.12 (34 karta, 9/10/29): yangi dars boshida 2 katta tugma — Ma'ruza / Seminar, har biri 45 yoki 80 daqiqa. Eski qolip ro'yxati olib tashlandi. */
  let qdur = 80; // 17.12: vaqt tanlanmaydi — qolip o'zi to'liq (80 daqiqalik) dars yig'adi, vaqtni ustoz muharrirda ko'radi
  const turBtn = [];
  const qolipQoy = () => {
    if (!st.tur) return;
    st.tpl = st.tur + (qdur <= 62 ? 45 : 80);
    st.oyin = yangiOyin(st.tpl, birinchi());
    for (const b of turBtn) b.setAttribute('aria-pressed', String(b.dataset.tur === st.tur));
    saqla();
    chizOyin();
  };
  // 22A (komp-vau): kompyuterda Ma'ruza/Seminar — rasmli katta kartalar
  const KOMP = komp();
  const TUR_RASM = { maruza: ['/rasm/kampus/auditoriya.webp', 'Slaydlar doskada, ichida savollar'], seminar: ['/rasm/kampus/kutubxona.webp', 'Savol-javob, o‘yin va kazus'] };
  const TURLAR2 = [
    ['maruza', 'Ma’ruza'],
    ['seminar', 'Seminar'],
  ];
  const qolip = h(
    'div.kon-turlar',
    h('div.kon-tur-q', { class: KOMP ? 'kv-tur-q' : '' }, ...TURLAR2.map(([tur, nom]) => { const b = h('button.kon-tur', { type: 'button', dataset: { tur }, 'aria-pressed': String(st.tur === tur), onclick: () => ((st.tur = tur), qolipQoy()) }, KOMP && h('img.kv-tur__rasm', { src: TUR_RASM[tur][0], alt: '', loading: 'lazy', decoding: 'async' }), h('strong', nom)); turBtn.push(b); return b; })),
  );

  /* savollar manbasi — bir qatorli almashtirgich (24A) */
  let ozSavol = null;
  const ozJoy = h('div.kon-oz', { hidden: true });
  const aiJoy = h('div.kon-ai', { hidden: true });
  const maqsad = h('textarea.kiritma', { rows: 2, maxlength: 400, placeholder: 'Maqsad (ixtiyoriy) — bo‘sh qolsa AI o‘zi yozadi', 'aria-label': 'Dars maqsadi (ixtiyoriy)' });
  let dur = Number(localStorage.getItem('dy_dars_dur')) === 45 ? 45 : 80;
  mount(
    aiJoy,
    h('div.g-dur', { role: 'radiogroup', 'aria-label': 'Dars davomiyligi' }, ...[45, 80].map(n => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String(dur === n), onclick: e => ((dur = n), localStorage.setItem('dy_dars_dur', n), [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget)))) }, n + ' daqiqa'))),
    maqsad,
    S.premium || S.vip || S.ustoz ? null : h('p.kichik', '100 coin'),
  );
  const MANBA = [
    ['baza', 'Doyse bazasi', 'kitob'],
    ['oz', 'O‘zim yozaman', 'qalam'],
    ['ai', 'AI', 'uchqun'],
  ];
  const manbaQoy = async v => {
    st.manba = v;
    for (const b of manba.children) b.setAttribute('aria-checked', String(b.dataset.v === v));
    ozJoy.hidden = v !== 'oz';
    svJoy.hidden = v !== 'baza';
    aiJoy.hidden = v !== 'ai';
    ong.classList.toggle('kon-ong--ai', v === 'ai');
    saqla();
    sanoq();
    korish();
    if (v !== 'oz' || ozSavol) return;
    const { savolYozish } = await import('./savol-yozish.js');
    ozSavol = savolYozish({ turlar: ['test', 'tf'], ozgar: () => ((xabar.textContent = ''), sanoq(), korish()) });
    mount(ozJoy, ozSavol.node);
  };
  const manba = h(
    'div.kon-seg',
    { role: 'radiogroup', 'aria-label': 'Savollar manbasi' },
    ...MANBA.map(([v, nom, ik]) => h('button', { type: 'button', role: 'radio', 'aria-checked': 'false', dataset: { v }, onclick: () => manbaQoy(v) }, ikon(ik, { o: 16 }), h('span', nom))),
  );

  /* savollar bo'linishi — bitta qator (29A) */
  const sanoqEl = h('p.kon-sanoq', { 'aria-live': 'polite' });
  const sanoq = () => {
    const sv = st.oyin.filter(savolliK).length;
    if (st.manba === 'ai') return void (sanoqEl.textContent = '');
    if (st.manba === 'oz') return void (sanoqEl.textContent = (ozSavol?.tayyor().length || 0) + ' ta o‘z savolingiz');
    if (!st.sets.length) return void (sanoqEl.textContent = m.matn() ? 'Bu mavzu bazada yo‘q — AI Creator yaratib beradi' : '');
    const jami = st.sets.reduce((a, k) => a + (mavzular.get(k)?.n || 0), 0);
    sanoqEl.textContent = [st.sets.length + ' mavzu', jami ? 'bazada ' + jami + ' savol' : '', st.sn ? 'darsda ' + st.sn + ' ta' + (jami && st.sn > jami ? ' (' + (st.sn - jami) + ' tasini AI yozadi)' : '') : sv ? '' : 'savolli o‘yin tanlanmagan'].filter(Boolean).join(' · ');
  };
  /* 18.12 (Sultan): savollar soni — tayyor tugmalar va o'zi yozadi; vaqt o'zi mos keladi */
  const snChip = [];
  const snYoz = h('input.kiritma.kon-sn__in', { type: 'number', min: 1, max: 2000, inputmode: 'numeric', placeholder: 'Boshqa son', 'aria-label': 'Savollar soni', onchange: e => snQoy(Math.max(0, Math.min(2000, Math.round(+e.target.value) || 0))) });
  const snQoy = n => {
    st.sn = n;
    for (const b of snChip) b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n));
    snYoz.value = [0, 20, 40, 80, 160].includes(n) ? '' : String(n || '');
    saqla();
    sanoq();
  };
  const svJoy = h(
    'div.kon-sn',
    h('strong', 'Savollar soni'),
    h('div.kon-sn__qator', ...[[0, 'Standart'], [20, '20'], [40, '40'], [80, '80'], [160, '160']].map(([n, nom]) => { const b = h('button.chip', { type: 'button', dataset: { n }, 'aria-pressed': String(st.sn === n), onclick: () => snQoy(n) }, nom); snChip.push(b); return b; }), snYoz),
    sanoqEl,
  );
  snQoy(st.sn);

  /* o'yinlar — bitta katalog, raqamli tanlov, sudrab almashtirish (27A, 28A, 31A) */
  const katalog = h('div.kon-katalog');
  const jamiEl = h('small.kon-jami');
  let surilgan = '';
  const chizOyin = () => {
    for (const b of katalog.querySelectorAll('.kon-k')) {
      const i = st.oyin.indexOf(b.dataset.k);
      b.classList.toggle('kon-k--on', i >= 0);
      b.draggable = i >= 0;
      b.setAttribute('aria-pressed', String(i >= 0));
      b.querySelector('.kon-k__son').textContent = i >= 0 ? String(i + 1) : '+';
    }
    jamiEl.textContent = st.oyin.length ? st.oyin.length + ' bosqich' + (st.oyin.length > 1 ? ' · sudrab tartiblang' : '') : 'Bosing — qo‘shiladi';
    saqla();
    sanoq();
    korish();
  };
  const kart = x =>
    h(
      'button.kon-k',
      {
        type: 'button',
        dataset: { k: x.k },
        title: x.izoh || '',
        'aria-label': x.nom,
        onclick: () => {
          const i = st.oyin.indexOf(x.k);
          if (i >= 0) st.oyin.splice(i, 1);
          else st.oyin.push(x.k);
          chizOyin();
        },
        ondragstart: e => ((surilgan = x.k), e.dataTransfer.setData('text/plain', x.k), e.currentTarget.classList.add('kon-k--sur')),
        ondragend: e => e.currentTarget.classList.remove('kon-k--sur'),
        ondragover: e => st.oyin.includes(x.k) && e.preventDefault(),
        ondrop: e => {
          e.preventDefault();
          const i = st.oyin.indexOf(surilgan);
          const j = st.oyin.indexOf(x.k);
          if (i < 0 || j < 0 || i === j) return;
          st.oyin.splice(i, 1);
          st.oyin.splice(j, 0, surilgan);
          chizOyin();
        },
      },
      h('img', { src: '/rasm/oyin/' + x.rasm + '.webp', alt: '', loading: 'lazy', width: 160, height: 90, draggable: 'false' }),
      h('span.kon-k__son', '+'),
      h('strong', x.nom),
      x.sinov ? h('span.belgi', 'Sinovda') : null,
    );
  mount(katalog, ...KON_GURUH().flatMap(([nom, L]) => [h('h3.kon-guruh', nom), h('div.kon-lenta', { role: 'group', 'aria-label': nom }, ...L.map(kart))]));

  /* sozlamalar (yig'ma): musiqa, uyga vazifa — reyting doskada (41) */
  const chipT = (nom, kalit, L) =>
    h(
      'div.kon-soz',
      h('span', nom),
      h('div.g-dur', { role: 'radiogroup', 'aria-label': nom }, ...L.map(([v, n]) => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String(st[kalit] === v), onclick: e => ((st[kalit] = v), [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget))), saqla()) }, n))),
    );
  const musSel = h('select.kiritma', { 'aria-label': 'Musiqa', onchange: e => ((st.mus = e.target.value), saqla()) });
  const musChiz = () => mount(musSel, ...Object.entries(KUYLAR).map(([k, n]) => h('option', { value: k, selected: st.mus === k }, n)));
  qoshiqlarYukla().then(musChiz);
  musChiz();
  const musJoy = h('div.kon-musiqam', { hidden: true });
  const sozlama = h(
    'details.kon-sozlama',
    h('summary', ikon('sozlama', { o: 18 }), ' Sozlamalar', h('small', 'musiqa, uyga vazifa')),
    h(
      'div.kon-soz',
      h('span', 'Musiqa'),
      h(
        'div.kon-mus',
        musSel,
        kirganmi()
          ? h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: async () => {
              if (!musJoy.childElementCount) mount(musJoy, (await import('./musiqam.js')).musiqam({ ozgar: musChiz }));
              musJoy.hidden = !musJoy.hidden;
            } }, ikon('plus', { o: 16 }), h('span', 'O‘z musiqam'))
          : null,
      ),
      musJoy,
    ),
    chipT('Oxirida uyga vazifa', 'uy', [[1, 'Ha'], [0, 'Yo‘q']]),
  );

  /* doskada ko'rinish — kichik (26A) */
  const doska = h('div.st-doska', { 'aria-label': 'Doskada ko‘rinishi' });
  const korish = async () => {
    const set = birinchi();
    const oz = st.manba === 'oz' && ozSavol ? ozSavol.tayyor().find(x => x.o?.length) : null;
    const x = oz || (st.manba !== 'oz' && set ? (await mavzuSavollari(set))[0] : null);
    if (birinchi() !== set) return;
    const k = konNom(st.oyin[0]);
    mount(doska, h('div.st-doska__bosh', h('strong', set ? nomi(set) : 'Dars mavzusi'), h('span', k?.nom || '')), h('p.st-doska__q', x?.q || 'Birinchi savol shu yerda chiqadi'), h('div.st-doska__v', ...(x?.o || ['', '', '', '']).slice(0, 4).map(v => h('span', v))));
    doska.style.setProperty('--fr', k ? `url(/rasm/oyin/${k.rasm}.webp)` : 'none');
    if (KOMP) jonliYangila(set);
  };
  /* 21A (komp-vau): kompyuterda o'ngda jonli ko'rinish — doska + tanlanganlar xulosasi */
  const jonliR = h('ul.kon-jonli__r');
  const jonli = KOMP ? h('aside.kon-jonli', { 'aria-label': 'Jonli ko‘rinish' }, h('div.kon-jonli__bosh', h('span.kon-jonli__nuqta'), h('strong', 'Jonli ko‘rinish')), doska, jonliR) : null;
  function jonliYangila(set) {
    const qator2 = (n, ...q) => h('li', h('span', n), h('b', ...q));
    mount(
      jonliR,
      qator2('Tur', st.tur === 'seminar' ? 'Seminar' : 'Ma’ruza'),
      qator2('Mavzu', st.sets.length > 1 ? st.sets.length + ' ta mavzu' : set ? nomi(set) : '—'),
      qator2('Savollar', st.manba === 'ai' ? 'AI tuzadi' : st.manba === 'oz' ? 'O‘zim yozaman' : 'Bazadan'),
      h('li.kon-jonli__oyin', h('span', 'Bosqichlar'), h('span.kon-jonli__chip', ...st.oyin.slice(0, 8).map((k, i) => { const x = konNom(k); return x ? h('i', h('img', { src: '/rasm/oyin/' + x.rasm + '.webp', alt: '', loading: 'lazy' }), i + 1 + '. ' + x.nom) : null; }))),
    );
  }

  const yubor = boshla => {
    const set = birinchi();
    // 17.12 (Sultan): ro'yxatda yo'q mavzu (masalan, Ma'muriy «Davlat xizmati») — AI va «O'zim yozaman»da yozilgan nom bilan
    const erkin = !set ? m.matn().slice(0, 120) : '';
    if (!set && erkin.length < 3) return void ((xabar.textContent = 'Mavzu nomini yozing.'), m.node.querySelector('input').focus());
    const nom = set ? nomi(set) : erkin;
    // bazada yo'q mavzu (yoki o'z fani) «Doyse bazasi»da qolsa ham — AI Creator yaratadi
    const ai = st.manba === 'ai' || (!set && st.manba === 'baza');
    const fanN = fanTanla.value === '_oz' ? fanOz.value.trim() : '';
    const goal = [fanN && 'Fan: ' + fanN, maqsad.value.trim()].filter(Boolean).join('. ');
    if (ai) return bor(kir('/studiya/dars/yangi?' + new URLSearchParams({ set, ai: goal || '-', mavzu: nom, dur, ...(boshla ? { boshla: 1 } : {}) })));
    if (!st.oyin.length) return void (xabar.textContent = 'Kamida bitta o‘yin tanlang.');
    const q = { set, ...(st.sets.length > 1 ? { sets: st.sets.join(',') } : {}), ...(st.sn > 0 && st.manba === 'baza' ? { sn: st.sn } : {}), ...(set ? {} : { mavzu: nom }), tpl: st.tpl, ...(st.tur && st.dq ? { dq: st.dq } : {}), kon: 1, oyin: st.oyin.join(','), tm: st.tm, mus: st.mus, uy: st.uy, ...(boshla ? { boshla: 1 } : {}) };
    if (st.manba === 'oz') {
      const L = ozSavol?.tayyor() || [];
      if (L.length < 3) return void (xabar.textContent = 'Kamida 3 ta savol yozing.');
      if (L.some(x => x.o && (x.o.length < 2 || x.c < 0))) return void (xabar.textContent = 'Har savolda kamida 2 ta variant yozing va to‘g‘risini belgilang.');
      sessionStorage.setItem(OZ_K, JSON.stringify(L));
      q.oz = 1;
    }
    localStorage.removeItem(QORALAMA);
    bor(kir('/studiya/dars/yangi?' + new URLSearchParams(q)));
  };
  const ong = h('div.kon-ong', h('div.kon-ong__bosh', h('strong', 'O‘yinlar'), jamiEl), katalog);
  const usta = h(
    'form.g-forma.kon.kon--bir',
    { onsubmit: e => (e.preventDefault(), yubor(true)) },
    h('div.kon-chap', qolip, h('div.kon-mavzu', m.node), h('div.kon-mv', h('label.kon-mv__fan', h('span', 'Fan'), fanTanla), fanOz, mvYig, mvChip), manba, svJoy, ozJoy, aiJoy, xabar),
    jonli,
    h('div.kon-pastki', h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => yubor(false) }, 'Faqat saqlash'), h('button.btn.btn--sariq.g-tugma', { type: 'submit' }, ikon('oyinlar', { o: 18 }), h('span', 'Yaratish va boshlash'))),
  );
  if (!st.tur) st.tur = 'maruza';
  qolipQoy();
  manbaQoy(st.manba);
  chizOyin();
  return h('section#st-gen.g-usta', usta);
}

// 16.12 (47 karta 5A): Ishlarim — darslar va o'yinlar bitta ro'yxatda, bosh ekrandagi kartalar bilan bir xil
function mening() {
  if (!kirganmi()) return kirishKerak('Yaratgan ishlaringiz');
  return [h('div.ish-bosh', sekSarlavha('Ishlarim', { id: 'st-men' }), tugma('Yangi dars', { href: '/studiya?tur=dars', ikonka: 'plus', kichik: true })), ishlarim()];
}

// 16.12 (47 karta 1A-4, 20A): Kutubxona — Creatorlar ishlari (talaba yoki ustoz; saqlangani avtomatik ochiq), har kartada
// «Creator: Ism» va shikoyat; «Talabalar savollari» shu yerda; tayyor ma'ruzalar pastda.
function shikoyat(tur, id) {
  return h('button.ish-shk', {
    type: 'button',
    title: 'Shikoyat qilish',
    'aria-label': 'Shikoyat qilish',
    onclick: async e => {
      if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent('/studiya?tab=kutubxona'));
      const why = prompt('Nima noto‘g‘ri? (masalan: xato javob, nojo‘ya matn)');
      if (why == null) return;
      const b = e.currentTarget;
      const r = await api('web.shikoyat', { token: S.token, tur, id, why });
      if (r.ok) ((b.disabled = true), (b.lastChild.textContent = 'Yuborildi'));
    },
  }, ikon('xato', { o: 16 }), h('span', 'Shikoyat'));
}
// 17.12 (Sultan karta 17): Creator ismi bosilsa — shu Creatorning barcha ochiq ishlari (Kutubxona filtri)
const creatorUrl = n => '/studiya?tab=kutubxona&creator=' + encodeURIComponent(n);
const creatorHavola = n => h('a.ish-creator', { href: creatorUrl(n) }, 'Creator: ' + n);
function kutubxona(F) {
  const cr = new URLSearchParams(location.search).get('creator') || '';
  const joy = h('div.ishlar', skelet('qator', 3));
  apiGet('hamjamiyat', {}, { ttl: 120_000 })
    .then(r => {
      const D = (r.les || []).map(l => ({
        ts: l.ts || 0,
        by: l.by || '',
        node: h(
          'article.ish',
          h('a.ish__bosh', { href: '/studiya/dars/' + l.id + '/nusxa' }, h('span.ish__rasm', ...(l.k || ['quiz']).map(k => h('img', { src: '/rasm/oyin/' + (k.startsWith('dg:') ? 'race' : { kazus: 'dalil', notes: 'kodeks', sorov: 'quiz' }[k] || k) + '.webp', alt: '', loading: 'lazy', width: 96, height: 54, onerror: e => e.target.remove() }))), h('span.ish__matn', h('strong', l.nm), h('small', ['Dars', l.n + ' bosqich', l.fanN].filter(Boolean).join(' · ')))),
          h('span.ish__belgi', 'Dars'),
          h('div.ish__amal', l.by ? creatorHavola(l.by) : null, shikoyat('dars', l.id), tugma('Ko‘rish', { href: '/studiya/dars/' + l.id + '/nusxa', kichik: true })),
        ),
      }));
      const O = (r.list || []).slice(0, 60).map(g => ({
        ts: g.ts || 0,
        by: g.by || '',
        node: h(
          'article.ish',
          h('a.ish__bosh', { href: '/u/' + g.id }, h('span.ish__rasm', h('img', { src: '/rasm/oyin/quiz.webp', alt: '', loading: 'lazy', width: 96, height: 54 })), h('span.ish__matn', h('strong', g.title), h('small', ['O‘yin', g.n + ' savol', g.p ? g.p + ' marta o‘ynaldi' : ''].filter(Boolean).join(' · ')))),
          h('span.ish__belgi', g.feat ? 'Tavsiya' : 'O‘yin'),
          h('div.ish__amal', g.by ? creatorHavola(g.by) : null, shikoyat('ug', g.id), tugma('Nusxa', { kichik: true, tur: 'oq', href: kir('/studiya/yarat?nusxa=' + g.id) }), tugma('O‘ynash', { kichik: true, href: '/u/' + g.id })),
        ),
      }));
      const L = [...D, ...O].filter(x => !cr || x.by === cr).sort((a, b) => b.ts - a.ts);
      mount(joy, ...(L.length ? L.map(x => x.node) : [bosh({ ikonka: 'studiya', nom: 'Hali ish yo‘q', matn: 'Studiyada yaratilgan har bir dars va o‘yin shu yerda chiqadi.', amal: tugma('Yaratish', { href: '/studiya?tur=dars' }) })]));
    })
    .catch(() => mount(joy, h('p.kichik', 'Yuklanmadi')));
  if (cr)
    return [
      h('div.ish-bosh', sekSarlavha(cr, { id: 'st-creator' }), tugma('Barcha ishlar', { href: '/studiya?tab=kutubxona', tur: 'oq', kichik: true })),
      h('p.st-izoh', 'Creator · ochiq dars va o‘yinlari'),
      joy,
    ];
  return [
    h('div.ish-bosh', sekSarlavha('Kutubxona', { id: 'st-kut-u' }), tugma('Talabalar savollari', { href: '/studiya/talaba-savol', tur: 'oq', kichik: true, ikonka: 'odamlar' })),
    h('p.st-izoh', 'Creatorlar — talaba va ustozlar — yaratgan dars va o‘yinlar. Nusxa oling, o‘zingizga moslang. Noto‘g‘ri ish bo‘lsa — «Shikoyat».'),
    joy,
    sekSarlavha("Tayyor ma'ruzalar", { id: 'st-kut' }),
    F.length
      ? h('div.omq-tor', ...F.map(f => h('div', ommabopQator({ url: oyna('maruza', { fan: f.id }), nom: f.n, izoh: son(f.m || 0) + " ta mavzu · ma'ruza va savollar", ikonka: 'fanlar' }))))
      : bosh({ ikonka: 'fanlar', nom: 'Kutubxona yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." }),
  ];
}

function natijalar() {
  if (!kirganmi()) return kirishKerak('O‘tkazilgan dars natijalari');
  return [
    sekSarlavha('Natijalar', { id: 'st-nat' }),
    h(
      'div.omq-tor',
      h('div', ommabopQator({ url: '/studiya/natija', nom: "O'tkazilgan darslar", izoh: 'Kim qatnashdi, ballar, eng qiyin savollar, vazifalar', ikonka: 'grafik' })),
      h('div', ommabopQator({ url: '/studiya?tab=mening', nom: "O'yinlarim natijalari", izoh: 'Havola orqali kim o‘ynadi', ikonka: 'oyinlar' })),
      h('div', ommabopQator({ url: '/studiya/vazifa', nom: 'Uyga vazifalar', izoh: 'Berilgan vazifalar va kim bajardi', ikonka: 'vazifa' })),
      h('div', ommabopQator({ url: '/dars/reyting', nom: 'Guruh reytingi', izoh: '«Dars» bo‘limida', ikonka: 'kubok' })),
    ),
  ];
}
