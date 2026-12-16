// Studiya (11.12.2026, J5–J9 + «professional generator»): 4 tab — Yaratish · Ishlarim · Kutubxona · Natijalar.
// Yaratish: «Nima yaratamiz?» (6 tur) → Dars generatori (3 qadam: mavzu → format → to'ldirish) → qoliplar (Jazo tayinlash darsi — bitta namuna)
// → interaktiv elementlar → jonli ma'ruza (doskada slayd, telefonda pult). Hamma yarata oladi (bepul limit); AI va katta hajm — Premium.
// Yaratish: dars generatori (/studiya/dars), o'yin/test (/studiya/yarat), jonli o'yin (/jonli/yangi) — hammasi yangi dizaynda.
import '../styles/bolimlar.css';
import './studiya.css';
import { h, son, mount, sana } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bolimBosh, sekSarlavha, sohaKartaV, ommabopQator, kirishKerak, bosh, tugma, chiplar, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { api, apiGet } from '../core/api.js';
import { bor } from '../core/router.js';
import { OZ_K, oyinTanlovi, sinovda, DOSKA_NOM, KON_QOSHIMCHA } from '../core/darsQurish.js';
import { KUYLAR, qoshiqlarYukla } from '../core/ovoz.js';
import { QOLIPLAR } from '../data/fan-rang.js';
import { mavzuTanlov, mavzuSavollari } from './mavzu-select.js';
import { darsUlash } from './darsmuharrir.js';
import { belgilar, toplamlarim } from './toplam.js';

const TURLAR = [
  { id: 'dars', nom: 'Dars', tavsif: '3 qadam: mavzu, savollar, o‘yin uslubi', rasm: '/rasm/oyin/byuro.webp' },
  { id: 'jonli', nom: "Jonli o'yin", tavsif: 'Sinf PIN bilan qo‘shiladi, doskada natija', rasm: '/rasm/oyin/race.webp' },
  { id: 'maruza', nom: "Jonli ma'ruza", tavsif: 'Slaydlar doskada, pult telefonda, ichida savollar', rasm: '/rasm/kampus/auditoriya.webp' },
  { id: 'viktorina', nom: 'Test / viktorina', tavsif: 'Istalgan o‘yin mexanikasida o‘ynaladi', rasm: '/rasm/oyin/quiz.webp' },
  { id: 'kazus', nom: 'Kazus', tavsif: 'Holat → savol → ochiq javob, AI baho', rasm: '/rasm/oyin/dalil.webp' },
  { id: 'kartochka', nom: 'Kartochkalar', tavsif: 'Atama va ta’riflarni yodlash to‘plami', rasm: '/rasm/oyin/juft.webp' },
];

/** Interaktiv elementlar (dars ichiga qo'shiladi) — 5 bosqich bo'yicha. */
const ELEMENTLAR = [
  { id: 'ochish', nom: 'Ochish', ikon: 'kalendar', L: [['Kirish so‘rovi', 'sorov'], ['Ovoz berish', 'ovoz'], ['Kazus', 'kazus']] },
  { id: 'tush', nom: 'Tushuntirish', ikon: 'fanlar', L: [['Slaydlar (taqdimot)', 'taqdim'], ['Video', 'video'], ['Qoidalar doskada', 'notes']] },
  { id: 'faol', nom: 'Faollashtirish', ikon: 'tarozi', L: [['Metodika: sud, debat, jigsaw', 'metod'], ['So‘z buluti', 'bulut'], ['Klassik seminar', 'sem']] },
  { id: 'tekshir', nom: 'Tekshirish', ikon: 'vazifa', L: [['Tekshiruv savoli', 'tekshir'], ['Blits turnir', 'blits'], ['Istalgan o‘yin', 'zanjir'], ['Nazorat testi', 'nazorat']] },
  { id: 'yakun', nom: 'Yakun', ikon: 'tasdiq', L: [['Yakuniy savol', 'yakuniy'], ['Uyga vazifa', 'uy']] },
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
const elUrl = k => kir('/studiya/dars/yangi?el=' + k);
const oyna = (tur, q = {}) => {
  const u = tur === 'maruza' && q.fan ? '/studiya?format=maruza&fan=' + q.fan + '#st-gen' : MANZIL[tur] || '/studiya';
  return kirganmi() ? u : '/kirish?qayt=' + encodeURIComponent(u);
};

export default async function studiya({ query }) {
  const tab = TABLAR.some(t => t.id === query?.get('tab')) ? query.get('tab') : '';
  const r = await fanlar().catch(() => ({ fans: [] }));
  const F = (r.fans || []).filter(f => f.st !== 'soon');

  const ichkiTab = h(
    'nav.ichki-tab',
    { 'aria-label': 'Studiya bo‘limlari' },
    ...TABLAR.map(t => h('a', { href: '/studiya' + (t.id ? '?tab=' + t.id : ''), class: t.id === tab ? 'faol' : '', 'aria-current': t.id === tab ? 'page' : null }, t.nom)),
  );

  const ichi = tab === 'mening' ? mening() : tab === 'kutubxona' ? kutubxona(F) : tab === 'natijalar' ? natijalar() : yaratish(F, query?.get('tur'), query?.get('format'), query?.get('fan'));

  const node = h(
    'div.sahifa',
    bolimBosh({
      nom: 'Studiya',
      izoh: 'Dars, o‘yin va ma’ruza yarating',
      rasm: '/rasm/kampus/kinozal.webp',
      qidiruv: 'Qolip, format yoki mavzu',
      vidjet: { nom: 'Tarif', qiymat: S.premium || S.vip ? 'Premium' : 'Bepul' },
    }),
    ichkiTab,
    ...[ichi].flat(),
  );
  return { title: 'Studiya', desc: "Uch qadamda dars yaratish, tayyor qoliplar, jonli o'yin va jonli ma'ruza. Bepul limit bilan hamma uchun.", node };
}

function yaratish(F, tanlangan, format, fanId) {
  // U30 (13.12): tur kartasi bosilsa — alohida qadam sahifasi (forma faqat o'sha yerda); U31: turlar 3×2 tekis to'r
  const tur = TURLAR.some(t => t.id === tanlangan) ? tanlangan : format || fanId ? 'dars' : null;
  if (tur) {
    const t = TURLAR.find(x => x.id === tur);
    localStorage.setItem('dy_st_tur', tur);
    return [
      h('section.st-qadam', h('img', { src: t.rasm, alt: '', width: 160, height: 90 }), h('div', h('h2.h3', t.nom), h('p.kichik', t.tavsif)), h('a.btn.btn--oq.btn--kichik', { href: '/studiya' }, 'Boshqa tur')),
      tur === 'dars' ? yangiDars(F, format, fanId) : h('section.karta.st-boshqa', h('p', t.tavsif), tugma('Boshlash', { href: oyna(tur), ikonka: 'strelka' })),
      !kirganmi() && kirishKerak('Yaratish'),
    ];
  }
  const tanlov = h(
    'div.st-tanla',
    { 'aria-label': 'Nima yaratamiz' },
    ...TURLAR.map(t => h('a.st-tanla__k', { href: '/studiya?tur=' + t.id }, h('img', { src: t.rasm, alt: '', loading: 'lazy', width: 320, height: 180 }), h('strong', t.nom), h('small', t.tavsif))),
  );
  // 16.12 (Sultan kartalari 1, 19): bosh sahifa — 3 blok: Yaratish (konstruktor shu yerda), Mening darslarim, Tayyor qoliplar; qolgani pastda
  return [
    yangiDars(F, format, fanId),
    kirganmi() && oxirgiDarslar(),
    qoliplar(),
    toplamlarim(),
    h(
      'div.st-amallar',
      tugma('AI savol yaratadi', { tur: 'oq', ikonka: 'uchqun', href: '/studiya/ai-savol' }),
      tugma('Takliflar', { tur: 'oq', ikonka: 'odamlar', href: '/studiya/talaba-savol' }),
      tugma('Ochiq kutubxona', { tur: 'oq', ikonka: 'kitob', href: '/kutubxona' }),
      tugma('Uyga vazifa', { tur: 'oq', ikonka: 'vazifa', href: '/studiya/vazifa' }),
    ),
    h('section#st-tur', sekSarlavha('Boshqa turlar', { id: 'st-tur-n' }), tanlov),
    h(
      'section',
      sekSarlavha('Dars ichidagi interaktivlar', { id: 'st-el' }),
      h('p.st-izoh', 'Elementni bosing — u qo‘shilgan yangi dars muharrirda ochiladi.'),
      h('div.sz-tor', ...ELEMENTLAR.map(e => sohaKartaV({ nom: e.nom, url: elUrl(e.L[0][1]), ikon: e.ikon }, e.L.map(([n, k]) => ({ nom: n, url: elUrl(k) }))))),
    ),
    h(
      'section.st-maruza',
      h(
        'div',
        h('h2', "Jonli ma'ruza"),
        h('p', 'Slaydlar doskada (kompyuter), boshqaruv pulti — telefoningizda. Talabalar kod bilan kiradi: slaydni telefonda ko‘radi, savollarga javob beradi, «Tushunmadim» bosadi.'),
        h('ul', h('li', 'Hamma o‘tkaza oladi — bepul limit bilan'), h('li', 'Katta auditoriya va AI savollar — Premium'), h('li', 'Saqlanadi: slaydlar va natijalar')),
      ),
      h('a.btn.btn--sariq', { href: oyna('maruza') }, ikon('kurslar', { o: 18 }), h('span', 'Jonli boshlash')),
    ),
    !kirganmi() && kirishKerak('Yaratish'),
    h('p.kichik', S.premium || S.vip ? 'Premium: AI generator va katta hajm ochiq.' : 'Bepul tarifda limit bilan. AI generator — Premium. ', h('a', { href: '/tariflar' }, 'Tariflar')),
  ];
}

/** Tayyor qoliplar: rangli kartalar, tur bo'yicha chip-filtr. */
function qoliplar() {
  const tor = h('div.qolip-tor');
  const chiz = t =>
    mount(
      tor,
      ...QOLIPLAR.filter(q => t === 'hammasi' || q.tur === t).map(q =>
        h('a.qolip', { href: qolipUrl(q), style: q.uslub }, h('span.qolip__ik', ikon(q.ikon, { o: 24 })), h('strong', q.nom), h('span.qolip__ch', ...q.chip.map(c => h('span', c)))),
      ),
    );
  chiz('hammasi');
  const T = [
    ['hammasi', 'Hammasi'],
    ['seminar', 'Seminar'],
    ['oyin', 'O‘yin'],
    ['nazorat', 'Nazorat'],
    ['telefonsiz', 'Telefonsiz'],
  ].map(([id, nom]) => ({ id, nom }));
  return h('section', sekSarlavha('Tayyor qoliplar', { id: 'st-qol' }), chiplar(T, 'hammasi', chiz, { nom: 'Qolip turi' }), tor);
}

const otkazildi = o => (o ? o.n + ' marta o‘tkazilgan · ' + sana(o.ts) : 'hali o‘tkazilmagan');

/** «Mening darslarim»: oxirgi 3 ta dars — oxirgi ishlatilgan sana va o'tkazilgan soni bilan. */
function oxirgiDarslar() {
  const joy = h('div.dm-royxat.dm-royxat--karta', skelet('qator', 2));
  const blok = h('section', sekSarlavha('Mening darslarim', { id: 'st-men-d', barchasi: '/studiya?tab=mening' }), joy);
  api('web.dars.list', { token: S.token, ot: 1 }).then(d => {
    const ot = d.ot || {};
    const L = [...(d.les || [])].sort((a, b) => Math.max(b.ts || 0, ot[b.id]?.ts || 0) - Math.max(a.ts || 0, ot[a.id]?.ts || 0)).slice(0, 3);
    if (!L.length) return blok.remove();
    mount(
      joy,
      ...L.map(l =>
        h(
          'div.dm-qator.ish-qator',
          h('span.dm-qator__ikon', ikon('dars', { o: 22 })),
          h('a.dm-qator__matn', { href: '/studiya/dars/' + l.id }, h('strong', l.nm), h('small', otkazildi(ot[l.id]))),
          h('span.ish-amal', tugma('Boshlash', { href: '/studiya/dars/' + l.id + '/efir', kichik: true }), darsUlash(l)),
        ),
      ),
    );
  });
  return blok;
}

/** Format → eski konstruktor qolipi (TPL: toliq · maruza · nazorat · klassik; o'yinli — 3/5/7 o'yin zanjiri). */
const FORMAT_QOLIP = { maruza: 'maruza', teskari: 'maruza', seminar: 'klassik', nazorat: 'nazorat', oyinli: 'toliq' };
/** Qolip → generator formati (jazo — tayyor mavzu bilan to'g'ridan-to'g'ri yig'iladi). */
const QOLIP_FORMAT = { tergov: 'tergov', 'maruza-savol': 'maruza', oyinli: 'oyinli', kazus: 'kazus', 'mini-sud': 'sud', nazorat: 'nazorat' };
const qolipUrl = q =>
  q.id === 'jazo' || q.id === 'ozod'
    ? (kirganmi() ? '/studiya/dars/yangi?set=' + (q.id === 'ozod' ? 'jh-m13&tpl=ozod' : 'jh-m12&tpl=toliq') : '/kirish?qayt=' + encodeURIComponent('/studiya'))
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

/* Yangi dars — konstruktor (16.12, Sultan 22 karta: 1-3, 4-6, 7-8, 10, 12, 14, 16-18, 21):
   2 qadam — 1) mavzu va savollar (3 katta tugma: bazadan / o'zim yozaman / AI) 2) o'yinlar (konstruktordek bir nechtasi, sudrab tartib).
   Sozlamalar yig'ma: savol vaqti, reyting chastotasi, musiqa (o'z mp3/YouTube shu yerda qo'shiladi). Holat avtomatik qoralama bo'lib saqlanadi. */
const QORALAMA = 'dy_st_qoralama';
const KON_GURUH = () => [
  ['Savolli o‘yinlar', 'Har kim telefonidan javob beradi', oyinTanlovi().map(([k, nom, izoh]) => ({ k, nom, izoh, rasm: k, sinov: sinovda(k) }))],
  ['Doska o‘yinlari', 'Telefonsiz ham o‘tadi', DOSKA_NOM.map(([g, nom, rasm]) => ({ k: 'dg:' + g, nom, izoh: 'Doskada butun sinf', rasm }))],
  ['Muhokama', 'Ochiq javob va fikr', KON_QOSHIMCHA.map(([k, nom, rasm, izoh]) => ({ k, nom, izoh, rasm }))],
];
const konNom = k => KON_GURUH().flatMap(g => g[2]).find(x => x.k === k);
function yangiDars(F, format, fanId) {
  const q0 = (() => {
    try {
      return JSON.parse(localStorage.getItem(QORALAMA)) || {};
    } catch {
      return {};
    }
  })();
  const st = { manba: q0.manba || 'baza', oyin: Array.isArray(q0.oyin) && q0.oyin.length ? q0.oyin.filter(konNom) : ['quiz'], tm: q0.tm ?? 20, lb: q0.lb ?? 1, mus: q0.mus ?? 'kutish', uy: q0.uy ?? 1 };
  const saqla = () => localStorage.setItem(QORALAMA, JSON.stringify({ ...st, fan: m.node[0]?.querySelector('select[name=fan]')?.value, set: m.mavzu.value }));
  const m = mavzuTanlov(F, { boshFan: fanId || q0.fan, yoq: aiBosh, ozgar: () => (q0.set && !m.mavzu.value && [...m.mavzu.options].some(o => o.value === q0.set) && (m.mavzu.value = q0.set), saqla(), korish()) });
  const xabar = h('p.g-izoh', { role: 'status' });

  /* 1-qadam: savollar manbasi — 3 katta tugma */
  let ozSavol = null;
  const ozJoy = h('div', { hidden: true });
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
    ['baza', 'Doyse bazasidan', 'Mavzu bo‘yicha tayyor savollar', 'kitob'],
    ['oz', 'O‘zim yozaman', 'Yozish yoki bazadan tanlash', 'qalam'],
    ['ai', 'AI tuzadi', 'Butun darsni AI yig‘adi', 'uchqun'],
  ];
  const manbaQoy = async v => {
    st.manba = v;
    for (const b of manba.children) b.setAttribute('aria-checked', String(b.dataset.v === v));
    ozJoy.hidden = v !== 'oz';
    aiJoy.hidden = v !== 'ai';
    ikkinchi.hidden = v === 'ai';
    tugmaMatn.textContent = v === 'ai' ? 'AI bilan tuzish' : 'Darsni yaratish';
    saqla();
    korish();
    if (v !== 'oz' || ozSavol) return;
    const { savolYozish } = await import('./savol-yozish.js');
    ozSavol = savolYozish({ turlar: ['test', 'tf'], ozgar: () => ((xabar.textContent = ''), korish()) });
    mount(ozJoy, ozSavol.node);
  };
  const manba = h(
    'div.kon-manba',
    { role: 'radiogroup', 'aria-label': 'Savollar manbasi' },
    ...MANBA.map(([v, nom, izoh, ik]) => h('button.kon-manba__b', { type: 'button', role: 'radio', 'aria-checked': 'false', dataset: { v }, onclick: () => manbaQoy(v) }, h('span.kon-manba__ik', ikon(ik, { o: 26 })), h('strong', nom), h('small', izoh))),
  );

  /* 2-qadam: o'yinlar — tanlanganlar (tartib) + katalog */
  const tanlangan = h('ol.kon-tanlangan', { 'aria-label': 'Tanlangan o‘yinlar tartibi' });
  const katalog = h('div.kon-katalog');
  const jamiEl = h('small.kon-jami');
  let surilgan = -1;
  const kochir = (i, j) => {
    if (j < 0 || j >= st.oyin.length || i === j) return;
    const [x] = st.oyin.splice(i, 1);
    st.oyin.splice(j, 0, x);
    chizOyin();
  };
  const chizOyin = () => {
    mount(
      tanlangan,
      ...(st.oyin.length
        ? st.oyin.map((k, i) => {
            const x = konNom(k);
            return h(
              'li.kon-t',
              {
                draggable: 'true', // h() true ni bo'sh qatorga aylantiradi — draggable="" ishlamaydi
                ondragstart: e => ((surilgan = i), e.dataTransfer.setData('text/plain', String(i)), e.currentTarget.classList.add('kon-t--sur')),
                ondragend: e => e.currentTarget.classList.remove('kon-t--sur'),
                ondragover: e => e.preventDefault(),
                ondrop: e => (e.preventDefault(), kochir(surilgan, i)),
              },
              h('b.kon-t__n', String(i + 1)),
              h('img', { src: '/rasm/oyin/' + x.rasm + '.webp', alt: '', width: 64, height: 36, loading: 'lazy' }),
              h('span.kon-t__nom', x.nom),
              h('span.kon-t__amal', h('button', { type: 'button', 'aria-label': x.nom + ' — yuqoriga', disabled: !i, onclick: () => kochir(i, i - 1) }, '↑'), h('button', { type: 'button', 'aria-label': x.nom + ' — pastga', disabled: i === st.oyin.length - 1, onclick: () => kochir(i, i + 1) }, '↓'), h('button', { type: 'button', 'aria-label': x.nom + ' — olib tashlash', onclick: () => (st.oyin.splice(i, 1), chizOyin()) }, '×')),
            );
          })
        : [h('li.kon-bosh', 'Pastdan o‘yinlarni bosib qo‘shing — ular shu tartibda o‘ynaladi')]),
    );
    const sv = st.oyin.filter(k => !['kazus', 'sorov'].includes(k)).length;
    jamiEl.textContent = st.oyin.length ? st.oyin.length + ' bosqich' + (sv ? ' · savollar ' + sv + ' ta o‘yinga teng bo‘linadi' : '') : '';
    for (const b of katalog.querySelectorAll('.kon-k')) {
      const n = st.oyin.filter(k => k === b.dataset.k).length;
      b.classList.toggle('kon-k--on', n > 0);
      b.querySelector('.kon-k__son').textContent = n > 1 ? '×' + n : n ? '✓' : '+';
    }
    saqla();
    korish();
  };
  // 16.12 (Sultan, 5-karta): bitta sahifa, ichma-ich emas — katalog guruhlari tab bilan, bir vaqtda bittasi ko'rinadi
  const GR = KON_GURUH();
  let grI = 0;
  const grTab = h('div.kon-gtab', { role: 'tablist', 'aria-label': 'O‘yin guruhlari' });
  const grJoy = h('div');
  const grChiz = () => {
    mount(grTab, ...GR.map(([nom, , L], i) => h('button.chip', { type: 'button', role: 'tab', 'aria-selected': String(i === grI), onclick: () => ((grI = i), grChiz()) }, nom + ' · ' + L.length)));
    const [, izoh, L] = GR[grI];
    mount(
      grJoy,
      h('p.kon-gizoh', izoh),
      h(
        'div.kon-tor',
        ...L.map(x =>
          h(
            'button.kon-k',
            { type: 'button', dataset: { k: x.k }, 'aria-label': x.nom + ' — qo‘shish', onclick: () => (st.oyin.push(x.k), chizOyin()) },
            h('img', { src: '/rasm/oyin/' + x.rasm + '.webp', alt: '', loading: 'lazy', width: 320, height: 180 }),
            h('span.kon-k__son', '+'),
            h('strong', x.nom),
            x.sinov ? h('span.belgi', 'Sinovda') : null,
          ),
        ),
      ),
    );
    chizOyin();
  };
  mount(katalog, grTab, grJoy);

  /* Sozlamalar (yig'ma): vaqt, reyting, musiqa, uyga vazifa */
  const chipT = (nom, kalit, L) =>
    h(
      'div.kon-soz',
      h('span', nom),
      h(
        'div.g-dur',
        { role: 'radiogroup', 'aria-label': nom },
        ...L.map(([v, n]) => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String(st[kalit] === v), onclick: e => ((st[kalit] = v), [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget))), saqla()) }, n)),
      ),
    );
  const musSel = h('select.kiritma', { 'aria-label': 'Musiqa', onchange: e => ((st.mus = e.target.value), saqla()) });
  const musChiz = () => mount(musSel, ...Object.entries(KUYLAR).map(([k, n]) => h('option', { value: k, selected: st.mus === k }, n)));
  qoshiqlarYukla().then(musChiz);
  musChiz();
  const musJoy = h('div.kon-musiqam', { hidden: true });
  const musIzoh = h('small.kichik', 'Darsga bitta musiqa. O‘yin paytida doskadagi Sozlamalardan almashtirsa bo‘ladi.');
  const sozlama = h(
    'details.kon-sozlama',
    h('summary', ikon('sozlama', { o: 18 }), ' Sozlamalar', h('small', 'vaqt, reyting, musiqa')),
    chipT('Savol vaqti', 'tm', [[10, '10 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']]),
    chipT('Reyting qachon chiqsin', 'lb', [[1, 'Har savolda'], [2, 'Har 2 ta'], [3, 'Har 3 ta'], [5, 'Har 5 ta'], [0, 'Bosqich oxirida']]),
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
              musIzoh.hidden = !musJoy.hidden; // Musiqam o'z izohini ko'rsatadi — ikki marta chiqmasin
            } }, ikon('plus', { o: 16 }), h('span', 'O‘z musiqam (mp3 / YouTube)'))
          : null,
      ),
      musJoy,
      musIzoh,
    ),
    chipT('Oxirida uyga vazifa', 'uy', [[1, 'Ha'], [0, 'Yo‘q']]),
  );

  // doskada qanday ko'rinishi — mavzu, birinchi savol va birinchi o'yin darhol yangilanadi
  const doska = h('div.st-doska', { 'aria-label': 'Doskada ko‘rinishi' });
  const korish = async () => {
    const set = m.mavzu.value;
    const oz = !ozJoy.hidden && ozSavol ? ozSavol.tayyor().find(x => x.o?.length) : null;
    const x = oz || (ozJoy.hidden && set ? (await mavzuSavollari(set))[0] : null);
    if (m.mavzu.value !== set) return;
    const k = konNom(st.oyin[0]);
    mount(
      doska,
      h('div.st-doska__bosh', h('strong', set ? m.mavzu.selectedOptions[0].textContent : 'Dars mavzusi'), h('span', k?.nom || '')),
      h('p.st-doska__q', x?.q || 'Birinchi savol shu yerda chiqadi'),
      h('div.st-doska__v', ...(x?.o || ['', '', '', '']).slice(0, 4).map(v => h('span', v))),
    );
    doska.style.setProperty('--fr', k ? `url(/rasm/oyin/${k.rasm}.webp)` : 'none');
  };
  const tugmaMatn = h('span', 'Darsni yaratish');
  const ikkinchi = h('fieldset.g-qadam.kon-tekis', h('legend', 'O‘yinlar', jamiEl), tanlangan, katalog);
  const usta = h(
    'form.g-forma.kon',
    {
      onsubmit: e => {
        e.preventDefault();
        const set = m.mavzu.value;
        if (!set) return void (xabar.textContent = 'Fan va mavzuni tanlang.');
        if (st.manba === 'ai') return bor(kir('/studiya/dars/yangi?' + new URLSearchParams({ set, ai: maqsad.value.trim() || '-', mavzu: m.mavzu.selectedOptions[0]?.textContent || '', dur })));
        if (!st.oyin.length) return void (xabar.textContent = 'Kamida bitta o‘yin qo‘shing.');
        const q = { set, tpl: FORMAT_QOLIP[format] || 'toliq', kon: 1, oyin: st.oyin.join(','), tm: st.tm, lb: st.lb, mus: st.mus, uy: st.uy };
        if (st.manba === 'oz') {
          const L = ozSavol?.tayyor() || [];
          if (L.length < 3) return void (xabar.textContent = 'Kamida 3 ta savol yozing.');
          if (L.some(x => x.o && (x.o.length < 2 || x.c < 0))) return void (xabar.textContent = 'Har savolda kamida 2 ta variant yozing va to‘g‘risini belgilang.');
          sessionStorage.setItem(OZ_K, JSON.stringify(L));
          q.oz = 1;
        }
        localStorage.removeItem(QORALAMA);
        bor(kir('/studiya/dars/yangi?' + new URLSearchParams(q)));
      },
    },
    h('fieldset.g-qadam.kon-tekis', h('legend', 'Mavzu va savollar'), ...m.node, manba, ozJoy, aiJoy),
    ikkinchi,
    sozlama,
    xabar,
    // telefonda pastda yopishib turadi (karta 21)
    h('div.kon-pastki', h('button.btn.btn--sariq.g-tugma', { type: 'submit' }, ikon('dars', { o: 18 }), tugmaMatn)),
  );
  manbaQoy(st.manba);
  grChiz();
  if (format) queueMicrotask(() => document.getElementById('st-gen')?.scrollIntoView());
  return h('section#st-gen.g-usta', sekSarlavha('Yaratish', { id: 'st-gen-n' }), h('div.st-usta', usta, h('aside.st-korish', h('span.kichik', 'Doskada'), doska)));
}

// S24/S25 (12.12): Ishlarim — darslar va o'yinlar bitta ro'yxatda, tur belgisi va saralash; har birida Jonli · Tahrir · Natija
function mening() {
  if (!kirganmi()) return kirishKerak('Yaratgan ishlaringiz');
  const joy = h('div.dm-royxat.dm-royxat--karta', skelet('qator', 3));
  let filtr = 'hammasi';
  let L = [];
  const qator = x =>
    h(
      'div.dm-qator.ish-qator',
      h('span.dm-qator__ikon', ikon(x.tur === 'dars' ? 'dars' : 'oyinlar', { o: 22 })),
      h('a.dm-qator__matn', { href: x.url }, h('strong', x.nom), h('small', h('span.ish-teg', { dataset: { tur: x.tur } }, x.tur === 'dars' ? 'Dars' : 'O‘yin'), ' ', x.meta)),
      h('span.ish-amal', ...x.amal.map(([n, u, sariq]) => tugma(n, { href: u, kichik: true, tur: sariq ? 'sariq' : 'oq' })), x.dars && darsUlash(x.dars)),
    );
  const chiz = () => {
    const K = L.filter(x => filtr === 'hammasi' || x.tur === filtr);
    mount(joy, ...(K.length ? K.map(qator) : [bosh({ ikonka: 'studiya', nom: 'Hali ish yo‘q', amal: tugma('Yaratish', { href: '/studiya?tur=dars#st-gen' }) })]));
  };
  const chip = h(
    'div.ish-filtr',
    { role: 'radiogroup', 'aria-label': 'Turi' },
    ...[
      ['hammasi', 'Hammasi'],
      ['dars', 'Darslar'],
      ['oyin', 'O‘yinlar'],
    ].map(([k, n]) => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String(k === filtr), onclick: e => ((filtr = k), [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget))), chiz()) }, n)),
  );
  Promise.all([api('web.dars.list', { token: S.token, ot: 1 }), api('web.ug.mine', { token: S.token, stok: S.stok })]).then(([d, o]) => {
    L = [
      ...(d.les || []).map(l => ({ tur: 'dars', ts: l.ts || 0, nom: l.nm, url: '/studiya/dars/' + l.id, dars: l, meta: otkazildi(d.ot?.[l.id]), amal: [['Jonli', '/studiya/dars/' + l.id + '/efir', 1], ['Tahrir', '/studiya/dars/' + l.id]] })),
      ...(o.list || []).map(g => ({ tur: 'oyin', ts: g.ts || 0, nom: g.title, url: '/studiya/oyin/' + g.id, meta: [g.n + ' ta', g.p + ' marta o‘ynaldi', g.ts ? sana(g.ts) : ''].filter(Boolean).join(' · '), amal: [['O‘ynash', '/u/' + g.id, 1], ['Natija', '/studiya/oyin/' + g.id], ['Tahrir', '/studiya/yarat?id=' + g.id]] })),
    ].sort((a, c) => c.ts - a.ts);
    chiz();
  });
  return [sekSarlavha('Ishlarim', { id: 'st-men' }), h('div.ish-bosh', chip, tugma('Yangi', { href: '/studiya?tur=dars#st-gen', ikonka: 'plus', kichik: true })), joy];
}

function kutubxona(F) {
  // S27 (13.12): ustozlar kutubxonasi — tasdiqlangan ommaviy o'yinlar; muallif ko'rinadi, nusxa olib o'zingizga moslaysiz
  const ustoz = h('div.dm-royxat.dm-royxat--karta', skelet('qator', 3));
  apiGet('hamjamiyat', {}, { ttl: 600_000 })
    .then(r => {
      const L = (r.list || []).slice(0, 30);
      mount(
        ustoz,
        ...(L.length
          ? L.map(g =>
              h(
                'div.dm-qator.ish-qator',
                h('span.dm-qator__ikon', ikon('oyinlar', { o: 22 })),
                h('a.dm-qator__matn', { href: '/u/' + g.id }, h('strong', g.title), h('small', [g.by ? 'Muallif: ' + g.by : '', g.n + ' ta savol', g.p ? g.p + ' marta o‘ynaldi' : ''].filter(Boolean).join(' · '))),
                h('span.ish-amal', tugma('Nusxa olish', { kichik: true, tur: 'oq', href: kir('/studiya/yarat?nusxa=' + g.id) }), tugma('O‘ynash', { kichik: true, href: '/u/' + g.id })),
              ),
            )
          : [bosh({ ikonka: 'studiya', nom: 'Hali ulashilgan ish yo‘q', matn: 'O‘yin yaratishda «Kutubxonaga qo‘shish» belgisini qo‘ying.', amal: tugma('Yaratish', { href: '/studiya/yarat' }) })]),
      );
    })
    .catch(() => mount(ustoz, h('p.kichik', 'Yuklanmadi')));
  return [
    sekSarlavha('Ustozlar kutubxonasi', { id: 'st-kut-u' }),
    h('p.st-izoh', 'Boshqa ustozlar ulashgan o‘yin va testlar. Nusxa oling — o‘zingizniki bo‘lib saqlanadi, asl muallif ko‘rsatiladi.'),
    ustoz,
    sekSarlavha("Tayyor ma'ruzalar va qoliplar", { id: 'st-kut' }),
    h('p.st-izoh', 'Har fan mavzulari bo‘yicha tayyor ma’ruza: slaydlar va ichidagi savollar bilan. Oching, o‘zgartiring, jonli o‘tkazing.'),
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
      h('div', ommabopQator({ url: '/studiya?tab=mening#st-men-o', nom: "O'yinlarim natijalari", izoh: 'Havola orqali kim o‘ynadi', ikonka: 'oyinlar' })),
      h('div', ommabopQator({ url: '/dars/reyting', nom: 'Guruh reytingi', izoh: '«Dars» bo‘limida', ikonka: 'kubok' })),
    ),
  ];
}
