// Studiya (11.12.2026, J5–J9 + «professional generator»): 4 tab — Yaratish · Ishlarim · Kutubxona · Natijalar.
// Yaratish: «Nima yaratamiz?» (6 tur) → Dars generatori (3 qadam: mavzu → format → to'ldirish) → qoliplar (Jazo tayinlash darsi — bitta namuna)
// → interaktiv elementlar → jonli ma'ruza (doskada slayd, telefonda pult). Hamma yarata oladi (bepul limit); AI va katta hajm — Premium.
// Yaratish: dars generatori (/studiya/dars), o'yin/test (/studiya/yarat), jonli o'yin (/jonli/yangi) — hammasi yangi dizaynda.
import '../styles/bolimlar.css';
import './studiya.css';
import { h, son, mount, sana } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bolimBosh, sekSarlavha, sohaKartaV, ommabopQator, kirishKerak, bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { api, apiGet } from '../core/api.js';

const TURLAR = [
  { id: 'dars', nom: 'Dars', tavsif: '10 formatdan biri: ma’ruza, seminar, kazus, mini sud…', rasm: '/rasm/oyin/byuro.webp' },
  { id: 'jonli', nom: "Jonli o'yin", tavsif: 'Sinf PIN bilan qo‘shiladi, doskada natija', rasm: '/rasm/oyin/race.webp' },
  { id: 'maruza', nom: "Jonli ma'ruza", tavsif: 'Slaydlar doskada, pult telefonda, ichida savollar', rasm: '/rasm/kampus/auditoriya.webp' },
  { id: 'viktorina', nom: 'Test / viktorina', tavsif: 'Istalgan o‘yin mexanikasida o‘ynaladi', rasm: '/rasm/oyin/quiz.webp' },
  { id: 'kazus', nom: 'Kazus', tavsif: 'Holat → savol → ochiq javob, AI baho', rasm: '/rasm/oyin/dalil.webp' },
  { id: 'kartochka', nom: 'Kartochkalar', tavsif: 'Atama va ta’riflarni yodlash to‘plami', rasm: '/rasm/oyin/juft.webp' },
];

/** J14 (15.12, Sultan): Studiya birinchi ekrani — 3 ta katta rasmli karta. O'yinlar — o'ynash, Studiya — yaratish (J13). */
const GURUH = [
  { id: 'dars', nom: 'Dars yaratish', tavsif: 'Ma’ruza, seminar, kazus darsi, mini sud — 10 format va tayyor qoliplar', rasm: '/rasm/oyin/byuro.webp' },
  { id: 'oyin', nom: 'O‘yin va test yaratish', tavsif: 'Test, kartochkalar, kazus yoki bir nechta o‘yindan zanjir', rasm: '/rasm/oyin/quiz.webp', ichi: ['viktorina', 'kartochka', 'kazus', 'zanjir'] },
  { id: 'otkaz', nom: 'Jonli o‘tkazish', tavsif: 'Sinf kod bilan qo‘shiladi: jonli o‘yin yoki jonli ma’ruza', rasm: '/rasm/oyin/race.webp', ichi: ['jonli', 'maruza'] },
];
const ZANJIR = { id: 'zanjir', nom: "O'yinlar zanjiri", tavsif: '2–5 ta o‘yinni ketma-ket ulang va o‘ynang', rasm: '/rasm/oyin/maze.webp' };

/** 10 ta dars formati (generator 2-qadami). */
const FORMATLAR = [
  ['maruza', "Ochiq ma'ruza", 'Slaydlar + ichida tekshiruv savollari'],
  ['seminar', 'Seminar', 'Savol-javob, guruhlarda muhokama'],
  ['kazus', 'Kazus darsi', 'Masala → qoida → qo‘llash → xulosa'],
  ['sud', 'Mini sud', 'Prokuror, advokat, sudya rollari, sinf hukmi'],
  ['tergov', 'Tergov', 'Jinoyat ishi, dalillar, verdikt'],
  ['debat', 'Debat', 'Ikki jamoa, dalillar va rad etish'],
  ['oyinli', "O'yinli dars", '3, 5 yoki 7 o‘yin zanjiri'],
  ['jigsaw', 'Jigsaw', 'Har guruh bir qismni o‘rganib boshqalarga o‘rgatadi'],
  ['teskari', 'Teskari sinf', 'Uyda material, darsda amaliyot'],
  ['nazorat', 'Nazorat', '10 savol, baho jurnalga'],
];

/** Tayyor qoliplar: Jazo tayinlash darsi — bitta namuna (J6: forma yoki AI to'ldiradi). */
const QOLIPLAR = [
  { id: 'jazo', nom: 'Jazo tayinlash darsi', izoh: 'Kazus, yo‘qlama QR, 6 bo‘lim, adolat tarozisi, «Siz sudyasiz» ×3, blits turnir · 80 daq', namuna: true },
  { id: 'tergov', nom: 'Tergov seminari', izoh: 'Jinoyat ishi, dalillar, «Kim aybdor?» · blits, brifing, ekspertiza, verdikt' },
  { id: 'maruza-savol', nom: "Ma'ruza + savollar", izoh: 'Slaydlar orasida 5 ta tekshiruv savoli, so‘z buluti' },
  { id: 'oyinli', nom: "O'yinli dars", izoh: 'Poyga → Sud zali → Oltin qidiruv, jamoalar' },
  { id: 'kazus', nom: 'Kazus darsi', izoh: 'Kazus, ochiq javob, bahs, AI baho' },
  { id: 'mini-sud', nom: 'Mini sud', izoh: 'Rollar, 2 daqiqalik nutqlar, sinf ovozi' },
  { id: 'nazorat', nom: 'Nazorat darsi', izoh: '10 savol, baho jurnalga' },
  { id: 'telefonsiz', nom: 'Telefonsiz dars', izoh: 'Doskada jamoalar, ism g‘ildiragi, taymer' },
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
  zanjir: '/oyin/quiz?zanjir=1',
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
  return { title: 'Studiya', desc: "Dars generatori: 10 format, tayyor qoliplar, jonli o'yin va jonli ma'ruza. Bepul limit bilan hamma uchun.", node };
}

function yaratish(F, tanlangan, format, fanId) {
  // U30 (13.12): tur kartasi bosilsa — alohida qadam sahifasi (forma faqat o'sha yerda); U31: turlar 3×2 tekis to'r
  const tur = TURLAR.some(t => t.id === tanlangan) ? tanlangan : format || fanId ? 'dars' : null;
  const g = GURUH.find(x => x.id === tanlangan && x.ichi);
  if (g) {
    const T = g.ichi.map(id => (id === 'zanjir' ? ZANJIR : TURLAR.find(t => t.id === id)));
    return [
      h('section.st-qadam', h('img', { src: g.rasm, alt: '', width: 160, height: 90 }), h('div', h('h2.h3', g.nom), h('p.kichik', g.tavsif)), h('a.btn.btn--oq.btn--kichik', { href: '/studiya' }, 'Orqaga')),
      h('div.st-tanla', ...T.map(t => h('a.st-tanla__k', { href: t.id === 'zanjir' ? oyna('zanjir') : '/studiya?tur=' + t.id }, h('img', { src: t.rasm, alt: '', loading: 'lazy', width: 320, height: 180 }), h('strong', t.nom), h('small', t.tavsif)))),
      !kirganmi() && kirishKerak('Yaratish'),
    ];
  }
  if (tur) {
    const t = TURLAR.find(x => x.id === tur);
    localStorage.setItem('dy_st_tur', tur);
    return [
      h('section.st-qadam', h('img', { src: t.rasm, alt: '', width: 160, height: 90 }), h('div', h('h2.h3', t.nom), h('p.kichik', t.tavsif)), h('a.btn.btn--oq.btn--kichik', { href: '/studiya' }, 'Boshqa tur')),
      tur === 'dars' ? [yangiDars(F, format, fanId), DARS_EL()] : h('section.karta.st-boshqa', h('p', t.tavsif), tugma('Boshlash', { href: oyna(tur), ikonka: 'strelka' })),
      !kirganmi() && kirishKerak('Yaratish'),
    ];
  }
  const tanlov = h(
    'div.st-uch',
    { 'aria-label': 'Nima yaratamiz' },
    ...GURUH.map((t, i) => h('a.st-uch__k', { href: '/studiya?tur=' + t.id, style: { '--st-rasm': `url(${t.rasm})` } }, h('span.st-uch__n', String(i + 1)), h('span.st-uch__matn', h('strong', t.nom), h('small', t.tavsif)), h('span.st-uch__btn', 'Boshlash', ikon('strelka', { o: 18 })))),
  );
  return [
    h('section#st-tur', sekSarlavha('Nima yaratamiz?', { id: 'st-tur-n' }), tanlov),
    h(
      'section',
      sekSarlavha('Tayyor qoliplar', { id: 'st-qol' }),
      h('p.st-izoh', 'Qolipni oching — maydonlarni o‘zingiz to‘ldirasiz yoki AI to‘ldiradi. Saqlanadi: slaydlar va natijalar.'),
      h(
        'div.omq-tor',
        ...QOLIPLAR.map(q =>
          h('div', ommabopQator({ url: qolipUrl(q), nom: q.nom + (q.namuna ? ' · namuna' : ''), izoh: q.izoh, ikonka: q.namuna ? 'tarozi' : 'dars' })),
        ),
      ),
    ),
    !kirganmi() && kirishKerak('Yaratish'),
    h('p.kichik', S.premium || S.vip ? 'Premium: AI generator va katta hajm ochiq.' : 'Bepul tarifda limit bilan. AI generator — Premium. ', h('a', { href: '/tariflar' }, 'Tariflar')),
  ];
}

/** J14: «Dars ichidagi interaktivlar» — dars qadamida (birinchi ekranda faqat 3 karta va qoliplar). */
const DARS_EL = () => [
    h(
      'section',
      sekSarlavha('Dars ichidagi interaktivlar', { id: 'st-el' }),
      h('p.st-izoh', 'Elementni bosing — u qo‘shilgan yangi dars muharrirda ochiladi.'),
      h('div.sz-tor', ...ELEMENTLAR.map(e => sohaKartaV({ nom: e.nom, url: elUrl(e.L[0][1]), ikon: e.ikon }, e.L.map(([n, k]) => ({ nom: n, url: elUrl(k) }))))),
    )
];

/** Format → eski konstruktor qolipi (TPL: toliq · maruza · nazorat · klassik; o'yinli — 3/5/7 o'yin zanjiri). */
const FORMAT_QOLIP = { maruza: 'maruza', teskari: 'maruza', seminar: 'klassik', nazorat: 'nazorat', oyinli: 'toliq' };
/** Qolip → generator formati (jazo — tayyor mavzu bilan to'g'ridan-to'g'ri yig'iladi). */
const QOLIP_FORMAT = { tergov: 'tergov', 'maruza-savol': 'maruza', oyinli: 'oyinli', kazus: 'kazus', 'mini-sud': 'sud', nazorat: 'nazorat' };
const qolipUrl = q =>
  q.id === 'jazo'
    ? (kirganmi() ? '/studiya/dars/yangi?set=jh-m12&tpl=toliq' : '/kirish?qayt=' + encodeURIComponent('/studiya'))
    : q.id === 'telefonsiz'
      ? oyna('dars')
      : '/studiya?tur=dars&format=' + (QOLIP_FORMAT[q.id] || 'maruza') + '#st-gen';

/** Dars generatori: 3 qadam (my.gov forma kabi — raqamlangan bloklar, bitta asosiy tugma).
 *  Tanlov /studiya/dars/yangi?set=<fan-mavzu>&tpl=…&n=…&pre=… ga uzatiladi (darsYasash). */
function generator(F, boshFormat, boshFan) {
  const mavzu = h('select.kiritma#g-mavzu', { name: 'set', required: true, disabled: true }, h('option', { value: '' }, 'Avval fanni tanlang'));
  let ROY = null;
  const toldir = async fanId => {
    mavzu.replaceChildren(h('option', { value: '' }, fanId ? 'Yuklanmoqda…' : 'Avval fanni tanlang'));
    mavzu.disabled = true;
    if (!fanId) return;
    ROY ||= await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
    const kor = new Set();
    const L = (ROY.list || []).filter(g => g.fan === fanId && !kor.has(g.t) && kor.add(g.t));
    mavzu.replaceChildren(
      h('option', { value: '' }, L.length ? 'Mavzuni tanlang' : 'Bu fanda mavzular hali yo‘q'),
      ...L.map(g => h('option', { value: g.fan + '-' + g.t }, g.title)),
    );
    mavzu.disabled = !L.length;
    bosh0.replaceChildren(...(L.length ? [] : [aiBosh(F.find(f => f.id === fanId)?.n || '')]));
  };
  const bosh0 = h('div.g-bosh');
  const fan = h(
    'select.kiritma#g-fan',
    { name: 'fan', required: true, onchange: e => toldir(e.target.value) },
    h('option', { value: '' }, 'Fanni tanlang'),
    ...F.map(f => h('option', { value: f.id }, f.n)),
  );
  const fmt = FORMATLAR.some(f => f[0] === boshFormat) ? boshFormat : 'maruza';
  const zanjir = h(
    'div.g-zanjir',
    { hidden: fmt !== 'oyinli' },
    h('label', h('span', "O'yinlar soni"), h('select.kiritma', { name: 'n' }, ...['3', '5', '7'].map(v => h('option', { value: v, selected: v === '5' }, v + " ta o'yin")))),
    h(
      'label',
      h('span', "O'yinlar to'plami"),
      h(
        'select.kiritma',
        { name: 'pre' },
        ...[
          ['Avto', 'Avto (har safar boshqacha)'],
          ['Klassik', 'Klassik: Viktorina, Millioner, Sud zali…'],
          ['Qiziqarli', 'Qiziqarli: Poyga, Sharlar, Baliq…'],
          ['Tezkor', 'Tezkor: qisqa o‘yinlar'],
        ].map(([v, n]) => h('option', { value: v }, n)),
      ),
    ),
  );
  const format = h(
    'div.g-format',
    { role: 'radiogroup', 'aria-label': 'Dars formati', onchange: e => (zanjir.hidden = e.target.value !== 'oyinli') },
    ...FORMATLAR.map(([id, nom, izoh]) =>
      h('label.g-variant', h('input', { type: 'radio', name: 'format', value: id, checked: id === fmt }), h('span', h('strong', nom), h('small', izoh))),
    ),
  );
  const forma = h(
    'form.g-forma',
    {
      onsubmit: e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        if (!d.set) return mavzu.focus();
        const q = { set: d.set, tpl: FORMAT_QOLIP[d.format] || 'toliq' };
        if (d.format === 'oyinli') Object.assign(q, { n: d.n || '5', pre: d.pre || 'Avto' });
        location.assign(kir('/studiya/dars/yangi?' + new URLSearchParams(q)));
      },
    },
    h('fieldset.g-qadam', h('legend', h('span', '1'), 'Mavzu'), h('div.g-ikki', h('label', h('span', 'Fan'), fan), h('label', h('span', 'Mavzu'), mavzu)), bosh0),
    h('fieldset.g-qadam', h('legend', h('span', '2'), 'Shablon'), format, zanjir),
    h(
      'fieldset.g-qadam',
      h('legend', h('span', '3'), 'To‘ldirish'),
      h(
        'p.g-izoh',
        'Dars mavzu bazasidan avtomatik yig‘iladi: savollar, kazus, o‘yinlar. Keyin muharrirda har bo‘limni o‘zgartirasiz. ',
        h('strong', 'AI to‘ldirish'),
        ' muharrirda ochiladi (Premium).',
      ),
    ),
    h('button.btn.btn--sariq.g-tugma', { type: 'submit' }, ikon('uchqun', { o: 18 }), h('span', "Darsni yig'ish")),
  );
  if (boshFan && F.some(f => f.id === boshFan)) {
    fan.value = boshFan;
    toldir(boshFan);
  }
  if (boshFormat) queueMicrotask(() => document.getElementById('st-gen')?.scrollIntoView());
  return forma;
}

/** H9: mavzusi yo'q fan — kulrang holat + «AI bilan tuzish» (60 coin, Premium/ustozga bepul). */
function aiBosh(fanNom) {
  const tekin = S.premium || S.vip || S.ustoz;
  return h(
    'div.g-bo-sh',
    h('span', 'Bu fanda hali tayyor savol yo‘q. AI mavzu bo‘yicha savollar tuzib beradi.'),
    h('a.btn.btn--sariq.btn--kichik', { href: kir('/studiya/yarat?tur=quiz&mavzu=' + encodeURIComponent(fanNom)) }, ikon('uchqun', { o: 16 }), tekin ? 'AI bilan tuzish' : 'AI bilan tuzish · 60 coin'),
  );
}

/** H13: «Yangi dars» — ikki yo'l yonma-yon: AI bilan (maqsad → web.dars.ai) va Shablondan (generator). Ikkalasi muharrirga olib boradi. */
function yangiDars(F, format, fanId) {
  const tekin = S.premium || S.vip || S.ustoz;
  const mavzu = h('select.kiritma', { name: 'set', disabled: true, 'aria-label': 'Mavzu' }, h('option', { value: '' }, 'Avval fanni tanlang'));
  const bosh1 = h('div.g-bosh');
  const fan = h(
    'select.kiritma',
    {
      name: 'fan',
      'aria-label': 'Fan',
      onchange: async e => {
        const R = await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
        const kor = new Set();
        const L = (R.list || []).filter(g => g.fan === e.target.value && !kor.has(g.t) && kor.add(g.t));
        mavzu.replaceChildren(h('option', { value: '' }, L.length ? 'Mavzuni tanlang' : 'Bu fanda mavzu yo‘q'), ...L.map(g => h('option', { value: g.fan + '-' + g.t, 'data-n': g.title }, g.title)));
        mavzu.disabled = !L.length;
        bosh1.replaceChildren(...(L.length || !e.target.value ? [] : [aiBosh(F.find(f => f.id === e.target.value)?.n || '')]));
      },
    },
    h('option', { value: '' }, 'Fanni tanlang'),
    ...F.map(f => h('option', { value: f.id }, f.n)),
  );
  // S16 (12.12): maqsad ixtiyoriy — bo'sh qolsa AI mavzudan o'zi yozadi. S18: davomiylik 45 yoki 80 daqiqa
  const maqsad = h('textarea.kiritma', { name: 'goal', rows: 2, maxlength: 400, placeholder: 'Maqsad (ixtiyoriy) — bo‘sh qolsa AI o‘zi yozadi', 'aria-label': 'Dars maqsadi (ixtiyoriy)' });
  let dur = Number(localStorage.getItem('dy_dars_dur')) === 45 ? 45 : 80;
  const durTanlov = h(
    'div.g-dur',
    { role: 'radiogroup', 'aria-label': 'Dars davomiyligi' },
    ...[45, 80].map(n => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String(dur === n), onclick: e => ((dur = n), localStorage.setItem('dy_dars_dur', n), [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget)))) }, n + ' daqiqa')),
  );
  const ai = h(
    'form.g-forma.g-yol',
    {
      onsubmit: e => {
        e.preventDefault();
        if (!mavzu.value) return (mavzu.disabled ? fan : mavzu).focus();
        const q = { set: mavzu.value, ai: maqsad.value.trim() || '-', mavzu: mavzu.selectedOptions[0]?.dataset.n || '', dur };
        location.assign(kir('/studiya/dars/yangi?' + new URLSearchParams(q)));
      },
    },
    h('div.g-yol__bosh', h('span.g-yol__ik', ikon('uchqun', { o: 22 })), h('div', h('h3', 'AI bilan'), h('p.kichik', 'Mavzuni tanlang — AI dars rejasini tuzadi'))),
    h('div.g-ikki', fan, mavzu),
    bosh1,
    durTanlov,
    maqsad,
    h('button.btn.btn--sariq.g-tugma', { type: 'submit' }, ikon('uchqun', { o: 18 }), h('span', tekin ? 'AI bilan tuzish' : 'AI bilan tuzish · 100 coin')),
    !tekin && h('p.kichik', 'Premium va ustozlarga bepul. AI xato bersa, coin qaytariladi.'),
  );
  const shablon = h('div.g-yol', h('div.g-yol__bosh', h('span.g-yol__ik', ikon('dars', { o: 22 })), h('div', h('h3', 'Shablondan'), h('p.kichik', 'Mavzu va shablonni tanlang — dars bazadan bir bosishda yig‘iladi.'))), generator(F, format, fanId));
  // P82 (12.12): bitta ustunli 3 qadamli usta — 1) usulni tanlang (katta tugmalar) 2) mavzu va maqsad 3) yaratish
  const yollar = { ai, shablon };
  const joy = h('div.g-usta__joy');
  const tanlov = h('div.g-usta__tanlov', { role: 'radiogroup', 'aria-label': 'Qanday yaratasiz' });
  const tanla = k => {
    localStorage.setItem('dy_st_yol', k);
    for (const b of tanlov.children) b.setAttribute('aria-checked', String(b.dataset.k === k));
    joy.replaceChildren(yollar[k]);
  };
  tanlov.append(
    ...[
      ['ai', 'uchqun', 'AI bilan', 'Mavzu tanlaysiz — AI rejani tuzadi'],
      ['shablon', 'dars', 'Shablondan', 'Mavzu va formatni tanlaysiz — bir bosishda'],
    ].map(([k, ik, nom, izoh]) => h('button.g-usta__k', { type: 'button', role: 'radio', 'data-k': k, onclick: () => tanla(k) }, h('span.g-yol__ik', ikon(ik, { o: 24 })), h('span', h('strong', nom), h('small', izoh)))),
  );
  for (const y of [ai, shablon]) y.querySelector('.g-yol__bosh')?.remove();
  tanla(localStorage.getItem('dy_st_yol') === 'shablon' ? 'shablon' : 'ai');
  return h('section#st-gen.g-usta', sekSarlavha('Yangi dars', { id: 'st-gen-n' }), h('p.g-usta__q', h('span', '1'), 'Qanday yaratasiz?'), tanlov, h('p.g-usta__q', h('span', '2'), 'Mavzu va tafsilotlar'), joy);
}

// S24/S25 (12.12): Ishlarim — darslar va o'yinlar bitta ro'yxatda, tur belgisi va saralash; har birida Jonli · Tahrir · Natija
function mening() {
  if (!kirganmi()) return kirishKerak('Yaratgan ishlaringiz');
  const joy = h('div.dm-royxat', h('p.kichik', 'Yuklanmoqda…'));
  let filtr = 'hammasi';
  let L = [];
  const qator = x =>
    h(
      'div.dm-qator.ish-qator',
      h('span.dm-qator__ikon', ikon(x.tur === 'dars' ? 'dars' : 'oyinlar', { o: 22 })),
      h('a.dm-qator__matn', { href: x.url }, h('strong', x.nom), h('small', h('span.ish-teg', { dataset: { tur: x.tur } }, x.tur === 'dars' ? 'Dars' : 'O‘yin'), ' ', x.meta)),
      h('span.ish-amal', ...x.amal.map(([n, u, sariq]) => tugma(n, { href: u, kichik: true, tur: sariq ? 'sariq' : 'oq' }))),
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
  Promise.all([api('web.dars.list', { token: S.token }), api('web.ug.mine', { token: S.token, stok: S.stok })]).then(([d, o]) => {
    L = [
      ...(d.les || []).map(l => ({ tur: 'dars', ts: l.ts || 0, nom: l.nm, url: '/studiya/dars/' + l.id, meta: [l.sg?.length + ' bosqich', l.ts ? sana(l.ts) : ''].filter(Boolean).join(' · '), amal: [['Jonli', '/studiya/dars/' + l.id + '/efir', 1], ['Tahrir', '/studiya/dars/' + l.id]] })),
      ...(o.list || []).map(g => ({ tur: 'oyin', ts: g.ts || 0, nom: g.title, url: '/studiya/oyin/' + g.id, meta: [g.n + ' ta', g.p + ' marta o‘ynaldi', g.ts ? sana(g.ts) : ''].filter(Boolean).join(' · '), amal: [['O‘ynash', '/u/' + g.id, 1], ['Natija', '/studiya/oyin/' + g.id], ['Tahrir', '/studiya/yarat?id=' + g.id]] })),
    ].sort((a, c) => c.ts - a.ts);
    chiz();
  });
  return [sekSarlavha('Ishlarim', { id: 'st-men' }), h('div.ish-bosh', chip, tugma('Yangi', { href: '/studiya?tur=dars#st-gen', ikonka: 'plus', kichik: true })), joy];
}

function kutubxona(F) {
  // S27 (13.12): ustozlar kutubxonasi — tasdiqlangan ommaviy o'yinlar; muallif ko'rinadi, nusxa olib o'zingizga moslaysiz
  const ustoz = h('div.dm-royxat', h('p.kichik', 'Yuklanmoqda…'));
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
    sekSarlavha('Dars qoliplari', { id: 'st-kut-q' }),
    h('div.omq-tor', ...QOLIPLAR.map(q => h('div', ommabopQator({ url: qolipUrl(q), nom: q.nom, izoh: q.izoh, ikonka: 'dars' })))),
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
