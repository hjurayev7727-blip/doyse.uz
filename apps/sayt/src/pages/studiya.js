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
import { OZ_K, oyinTanlovi, sinovda, DOSKA_NOM, KON_QOSHIMCHA, QOLIPLAR as DQ } from '../core/darsQurish.js';
import { KUYLAR, qoshiqlarYukla } from '../core/ovoz.js';
import { QOLIPLAR } from '../data/fan-rang.js';
import { mavzuQidiruv, mavzuSavollari } from './mavzu-select.js';
import { ishlarim } from './studiya-ish.js';
import { belgilar } from './toplam.js';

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

  const ichi = tab === 'mening' ? mening() : tab === 'kutubxona' ? kutubxona(F) : tab === 'natijalar' ? natijalar() : yaratish(F, query?.get('tur'), query?.get('format'), query?.get('fan'));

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

function yaratish(F, tanlangan, format, fanId) {
  const tur = TURLAR.some(t => t.id === tanlangan) ? tanlangan : format || fanId ? 'dars' : null;
  // 16.12 (Sultan, 47 karta 22A): tur chiplari yo'q — hammasi «Dars»; Kazus, Ma'ruza katalogda «Dars qismlari»
  if (tur) return [yangiDars(F, format, fanId), !kirganmi() && kirishKerak('Yaratish')];
  // 16.12 (Sultan, 47 karta 5A, 10A, 15A, 17A-20A): bosh ekran — «+ Yangi dars» va bitta «Ishlarim» (oxirgi 4 ta + Barchasi).
  // Qoliplar Yaratish ichida; AI savol, Uyga vazifa, Takliflar havolalari yo'q (Yaratish, Natijalar va Kutubxona ichida).
  return [
    h(
      'section.st-hero',
      h('div.st-hero__matn', h('h2', 'Yangi dars'), h('p', 'Mavzuni yozing, o‘yinlarni tanlang — dars tayyor.')),
      h('a.btn.btn--sariq.st-hero__tugma', { href: kir('/studiya?tur=dars') }, ikon('plus', { o: 22 }), h('span', 'Yangi dars')),
    ),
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

/** Format → eski konstruktor qolipi (TPL: toliq · maruza · nazorat · klassik; o'yinli — 3/5/7 o'yin zanjiri). */
const FORMAT_QOLIP = { maruza: 'maruza', teskari: 'maruza', seminar: 'klassik', nazorat: 'nazorat', oyinli: 'toliq', maruza12: 'maruza12' };
/** Qolip → generator formati (jazo — tayyor mavzu bilan to'g'ridan-to'g'ri yig'iladi). */
const QOLIP_FORMAT = { maruza12: 'maruza12', tergov: 'tergov', 'maruza-savol': 'maruza', oyinli: 'oyinli', kazus: 'kazus', 'mini-sud': 'sud', nazorat: 'nazorat' };
// 17.12: tayyor ma'ruza qoliplari (data/maruza-*.js): qolip id → mavzu
const MARUZA_SET = { m13: 'jh-m13', kazus13: 'jh-m13', m11: 'jh-m11', m12: 'jh-m12', dhn13: 'dhn-d13' };
const qolipUrl = q =>
  q.id === 'jazo' || q.id === 'ozod' || MARUZA_SET[q.id]
    ? (kirganmi() ? '/studiya/dars/yangi?set=' + (MARUZA_SET[q.id] ? MARUZA_SET[q.id] + '&tpl=' + q.id : q.id === 'ozod' ? 'jh-m13&tpl=ozod' : 'jh-m12&tpl=toliq') : '/kirish?qayt=' + encodeURIComponent('/studiya'))
    : q.id === 'telefonsiz'
      ? oyna('dars')
      : '/studiya?tur=dars&format=' + (QOLIP_FORMAT[q.id] || 'maruza') + '#st-gen';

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
/** Qolip → katalogdagi tanlov (jazo va ozod — tayyor seminar, to'g'ridan-to'g'ri yig'iladi). */
const qolipOyin = q => {
  if (q.id === 'telefonsiz') return ['dg:omad', 'dg:arqon', 'dg:konvert'];
  const tpl = FORMAT_QOLIP[QOLIP_FORMAT[q.id] || 'maruza'] || 'toliq';
  return (DQ[tpl] || DQ.toliq)()
    .map(s => (s.t === 'zanjir' ? s.k : ['kazus', 'sorov', 'notes'].includes(s.t) ? s.t : null))
    .filter((k, i, L) => k && konNom(k) && L.indexOf(k) === i);
};

function yangiDars(F, format, fanId) {
  const q0 = (() => {
    try {
      return JSON.parse(localStorage.getItem(QORALAMA)) || {};
    } catch {
      return {};
    }
  })();
  const st = { manba: q0.manba || 'baza', oyin: Array.isArray(q0.oyin) && q0.oyin.length ? [...new Set(q0.oyin.filter(konNom))] : ['quiz'], tm: q0.tm ?? 20, mus: q0.mus ?? 'kutish', uy: q0.uy ?? 1, tpl: q0.tpl || FORMAT_QOLIP[format] || 'toliq' };
  const saqla = () => localStorage.setItem(QORALAMA, JSON.stringify({ ...st, set: m.val() }));
  const m = mavzuQidiruv(F, { bosh: q0.set || (fanId ? '' : ''), ozgar: () => (saqla(), sanoq(), korish()) });
  const xabar = h('p.g-izoh', { role: 'status' });

  /* qolipdan boshlash (15A, 16A: filtrsiz) */
  const qolip = h(
    'select.kiritma.kon-qolip',
    {
      'aria-label': 'Qolipdan boshlash',
      onchange: e => {
        const q = QOLIPLAR.find(x => x.id === e.target.value);
        if (!q) return;
        if (q.id === 'jazo' || q.id === 'ozod' || MARUZA_SET[q.id]) return bor(qolipUrl(q));
        st.oyin = qolipOyin(q);
        st.tpl = FORMAT_QOLIP[QOLIP_FORMAT[q.id]] || 'toliq';
        chizOyin();
      },
    },
    h('option', { value: '' }, 'Qolipdan boshlash ▾'),
    // 17.12 (Sultan karta): ro'yxatda faqat ikki guruh — Ma'ruza va Seminar
    ...[
      ['Ma’ruza', 'maruza'],
      ['Seminar', 'seminar'],
    ].map(([nom, tur]) => h('optgroup', { label: nom }, ...QOLIPLAR.filter(q => q.tur === tur).map(q => h('option', { value: q.id }, q.nom)))),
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
    h('p.kichik', S.premium || S.vip || S.ustoz ? 'AI bosqichlar va o‘yinlarni o‘zi tanlaydi.' : 'AI bosqichlar va o‘yinlarni o‘zi tanlaydi · 100 coin'),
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
  let sanoqN = 0;
  const sanoq = async () => {
    const n = ++sanoqN;
    const sv = st.oyin.filter(savolliK).length;
    if (st.manba === 'ai') return void (sanoqEl.textContent = 'AI savollar sonini o‘zi tanlaydi');
    const jami = st.manba === 'oz' ? ozSavol?.tayyor().length || 0 : m.val() ? (await mavzuSavollari(m.val())).length : 0;
    if (n !== sanoqN) return;
    if (!m.val() && st.manba !== 'oz') return void (sanoqEl.textContent = m.matn() ? 'Bu mavzu ro‘yxatda yo‘q — «O‘zim yozaman» yoki «AI» ni tanlang' : 'Mavzuni tanlang');
    const har = sv ? Math.max(3, Math.min(30, Math.floor((jami || 30) / sv))) : 0;
    sanoqEl.textContent = [jami ? jami + ' savol' : '', sv ? 'har o‘yinga ' + har + ' ta' : 'savolli o‘yin tanlanmagan'].filter(Boolean).join(' · ');
  };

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
    const set = m.val();
    const oz = st.manba === 'oz' && ozSavol ? ozSavol.tayyor().find(x => x.o?.length) : null;
    const x = oz || (st.manba !== 'oz' && set ? (await mavzuSavollari(set))[0] : null);
    if (m.val() !== set) return;
    const k = konNom(st.oyin[0]);
    mount(doska, h('div.st-doska__bosh', h('strong', set ? m.nom() : 'Dars mavzusi'), h('span', k?.nom || '')), h('p.st-doska__q', x?.q || 'Birinchi savol shu yerda chiqadi'), h('div.st-doska__v', ...(x?.o || ['', '', '', '']).slice(0, 4).map(v => h('span', v))));
    doska.style.setProperty('--fr', k ? `url(/rasm/oyin/${k.rasm}.webp)` : 'none');
  };

  const yubor = boshla => {
    const set = m.val();
    // 17.12 (Sultan): ro'yxatda yo'q mavzu (masalan, Ma'muriy «Davlat xizmati») — AI va «O'zim yozaman»da yozilgan nom bilan
    const erkin = !set && st.manba !== 'baza' ? m.matn().slice(0, 120) : '';
    if (!set && erkin.length < 3)
      return void ((xabar.textContent = st.manba === 'baza' ? 'Mavzuni ro‘yxatdan tanlang. Ro‘yxatda bo‘lmasa — «O‘zim yozaman» yoki «AI» ni tanlang.' : 'Mavzu nomini yozing.'), m.node.querySelector('input').focus());
    const nom = set ? m.nom() : erkin;
    if (st.manba === 'ai') return bor(kir('/studiya/dars/yangi?' + new URLSearchParams({ set, ai: maqsad.value.trim() || '-', mavzu: nom, dur, ...(boshla ? { boshla: 1 } : {}) })));
    if (!st.oyin.length) return void (xabar.textContent = 'Kamida bitta o‘yin tanlang.');
    const q = { set, ...(set ? {} : { mavzu: nom }), tpl: st.tpl, kon: 1, oyin: st.oyin.join(','), tm: st.tm, mus: st.mus, uy: st.uy, ...(boshla ? { boshla: 1 } : {}) };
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
  const ong = h('div.kon-ong', h('div.kon-ong__bosh', h('strong', 'O‘yinlar'), jamiEl), h('p.kon-ong__ai', 'AI o‘yinlarni mavzuga qarab o‘zi tanlaydi.'), katalog);
  const usta = h(
    'form.g-forma.kon.kon--bir',
    { onsubmit: e => (e.preventDefault(), yubor(true)) },
    h('div.kon-chap', h('div.kon-mavzu', m.node, qolip), manba, ozJoy, aiJoy, sanoqEl, h('div.st-korish', h('span.kichik', 'Doskada'), doska), sozlama, xabar),
    ong,
    h('div.kon-pastki', h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => yubor(false) }, 'Faqat saqlash'), h('button.btn.btn--sariq.g-tugma', { type: 'submit' }, ikon('oyinlar', { o: 18 }), h('span', 'Yaratish va boshlash'))),
  );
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
