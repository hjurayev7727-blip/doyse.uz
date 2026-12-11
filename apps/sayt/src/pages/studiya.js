// Studiya (11.12.2026, J5–J9 + «professional generator»): 4 tab — Yaratish · Mening ishlarim · Kutubxona · Natijalar.
// Yaratish: «Nima yaratamiz?» (6 tur) → Dars generatori (3 qadam: mavzu → format → to'ldirish) → qoliplar (Jazo tayinlash darsi — bitta namuna)
// → interaktiv elementlar → jonli ma'ruza (doskada slayd, telefonda pult). Hamma yarata oladi (bepul limit); AI va katta hajm — Premium.
// Yaratish dvigateli eski Studiya/ustoz konstruktori: tanlovlar /oyna/studiya/<tur>?… orqali uzatiladi.
import '../styles/bolimlar.css';
import './studiya.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bolimBosh, sekSarlavha, sohaKartaV, ommabopQator, kirishKerak, bosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const TURLAR = [
  { id: 'dars', nom: 'Dars', tavsif: '10 formatdan biri: ma’ruza, seminar, kazus, mini sud…', rasm: '/rasm/oyin/byuro.webp' },
  { id: 'jonli', nom: "Jonli o'yin", tavsif: 'Sinf PIN bilan qo‘shiladi, doskada natija', rasm: '/rasm/oyin/race.webp' },
  { id: 'maruza', nom: "Jonli ma'ruza", tavsif: 'Slaydlar doskada, pult telefonda, ichida savollar', rasm: '/rasm/kampus/auditoriya.webp' },
  { id: 'viktorina', nom: 'Test / viktorina', tavsif: 'Istalgan o‘yin mexanikasida o‘ynaladi', rasm: '/rasm/oyin/quiz.webp' },
  { id: 'kazus', nom: 'Kazus', tavsif: 'Holat → savol → ochiq javob, AI baho', rasm: '/rasm/oyin/dalil.webp' },
  { id: 'kartochka', nom: 'Kartochkalar', tavsif: 'Atama va ta’riflarni yodlash to‘plami', rasm: '/rasm/oyin/juft.webp' },
];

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
  { id: 'ochish', nom: 'Ochish', ikon: 'kalendar', L: ['Yo‘qlama QR', 'Isitish so‘rovi', 'Epigraf + kazus'] },
  { id: 'tush', nom: 'Tushuntirish', ikon: 'fanlar', L: ['Slaydlar (PPTX/PDF)', 'Video-savol', 'Modda popover', 'Algoritm qadamlari'] },
  { id: 'faol', nom: 'Faollashtirish', ikon: 'tarozi', L: ['Adolat tarozisi', 'Jonli kalkulyator', 'Siz sudyasiz', 'So‘z buluti', 'Rollar', 'Dalillar kartotekasi'] },
  { id: 'tekshir', nom: 'Tekshirish', ikon: 'vazifa', L: ['Tekshiruv savoli', 'Blits turnir', 'Istalgan o‘yin (23 tur)', 'G‘oliblar + sertifikat'] },
  { id: 'yakun', nom: 'Yakun', ikon: 'tasdiq', L: ['Xulosa kartochkalari', 'Uyga vazifa', 'Telegram guruhga natija'] },
];

const TABLAR = [
  { id: '', nom: 'Yaratish' },
  { id: 'mening', nom: 'Mening ishlarim' },
  { id: 'kutubxona', nom: 'Kutubxona' },
  { id: 'natijalar', nom: 'Natijalar' },
];

const oyna = (tur, q = {}) => {
  const u = '/oyna/studiya/' + tur + (Object.keys(q).length ? '?' + new URLSearchParams(q) : '');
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

  const ichi = tab === 'mening' ? mening() : tab === 'kutubxona' ? kutubxona(F) : tab === 'natijalar' ? natijalar() : yaratish(F, query?.get('tur'));

  const node = h(
    'div.sahifa',
    bolimBosh({
      nom: 'Studiya',
      izoh: 'Dars, o‘yin va ma’ruza yarating',
      rasm: '/rasm/kampus/kinozal.webp',
      qidiruv: 'Qolip, format yoki mavzu',
      vidjet: { nom: 'Tarif', qiymat: S.premium || S.vip ? 'Premium' : 'Bepul' },
      kartalar: TURLAR.map(t => ({ nom: t.nom, url: oyna(t.id), rasm: t.rasm })),
    }),
    ichkiTab,
    ...[ichi].flat(),
  );
  return { title: 'Studiya', desc: "Dars generatori: 10 format, tayyor qoliplar, jonli o'yin va jonli ma'ruza. Bepul limit bilan hamma uchun.", node };
}

function yaratish(F, tanlangan) {
  return [
    h(
      'section',
      sekSarlavha('Nima yaratamiz?', { id: 'st-tur' }),
      h(
        'div.st-turlar',
        ...TURLAR.map(t =>
          h(
            'a.st-tur',
            { href: t.id === 'dars' ? '#st-gen' : oyna(t.id), 'aria-current': tanlangan === t.id ? 'true' : null },
            h('img', { src: t.rasm, alt: '', loading: 'lazy', width: 320, height: 180 }),
            h('span.st-tur__matn', h('strong', t.nom), h('span', t.tavsif)),
          ),
        ),
      ),
    ),
    generator(F),
    h(
      'section',
      sekSarlavha('Tayyor qoliplar', { id: 'st-qol' }),
      h('p.st-izoh', 'Qolipni oching — maydonlarni o‘zingiz to‘ldirasiz yoki AI to‘ldiradi. Saqlanadi: slaydlar va natijalar.'),
      h(
        'div.omq-tor',
        ...QOLIPLAR.map(q =>
          h('div', ommabopQator({ url: oyna('dars', { qolip: q.id }), nom: q.nom + (q.namuna ? ' · namuna' : ''), izoh: q.izoh, ikonka: q.namuna ? 'tarozi' : 'dars' })),
        ),
      ),
    ),
    h(
      'section',
      sekSarlavha('Dars ichidagi interaktivlar', { id: 'st-el' }),
      h('div.sz-tor', ...ELEMENTLAR.map(e => sohaKartaV({ nom: e.nom, url: '#st-gen', ikon: e.ikon }, e.L.map(n => ({ nom: n, url: '#st-gen' }))))),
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

/** Dars generatori: 3 qadam (my.gov forma kabi — raqamlangan bloklar, bitta asosiy tugma). */
function generator(F) {
  const fan = h('select.kiritma#g-fan', { name: 'fan' }, h('option', { value: '' }, 'Fanni tanlang'), ...F.map(f => h('option', { value: f.id }, f.n)));
  const mavzu = h('input.kiritma#g-mavzu', { name: 'mavzu', placeholder: 'Masalan: Jazo tayinlash (12-mavzu)', autocomplete: 'off' });
  const format = h(
    'div.g-format',
    { role: 'radiogroup', 'aria-label': 'Dars formati' },
    ...FORMATLAR.map(([id, nom, izoh], i) =>
      h('label.g-variant', h('input', { type: 'radio', name: 'format', value: id, checked: i === 0 }), h('span', h('strong', nom), h('small', izoh))),
    ),
  );
  const vaqt = h('select.kiritma#g-vaqt', { name: 'vaqt' }, ...['45', '80', '90'].map(v => h('option', { value: v, selected: v === '80' }, v + ' daqiqa')));
  const usul = h(
    'div.g-usul',
    { role: 'radiogroup', 'aria-label': 'Kim to‘ldiradi' },
    h('label.g-variant', h('input', { type: 'radio', name: 'usul', value: 'qol', checked: true }), h('span', h('strong', 'O‘zim to‘ldiraman'), h('small', 'Forma: kazus, savollar, slaydlar — bepul'))),
    h('label.g-variant', h('input', { type: 'radio', name: 'usul', value: 'ai' }), h('span', h('strong', 'AI to‘ldiradi'), h('small', 'Mavzu bo‘yicha slayd, savol va kazuslar — Premium'))),
  );
  const forma = h(
    'form.g-forma',
    {
      onsubmit: e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        location.assign(oyna('dars', Object.fromEntries(Object.entries(d).filter(([, v]) => v))));
      },
    },
    h('fieldset.g-qadam', h('legend', h('span', '1'), 'Mavzu'), h('div.g-ikki', h('label', h('span', 'Fan'), fan), h('label', h('span', 'Mavzu'), mavzu))),
    h('fieldset.g-qadam', h('legend', h('span', '2'), 'Format va vaqt'), format, h('label.g-vaqt', h('span', 'Davomiyligi'), vaqt)),
    h('fieldset.g-qadam', h('legend', h('span', '3'), 'To‘ldirish'), usul),
    h('button.btn.btn--sariq.g-tugma', { type: 'submit' }, ikon('uchqun', { o: 18 }), h('span', "Darsni yig'ish")),
  );
  return h('section#st-gen', sekSarlavha('Dars generatori', { id: 'st-gen-n' }), forma);
}

function mening() {
  if (!kirganmi()) return kirishKerak('Yaratgan ishlaringiz');
  return [
    sekSarlavha('Mening ishlarim', { id: 'st-men' }),
    h(
      'div.omq-tor',
      h('div', ommabopQator({ url: oyna('mening'), nom: 'Barcha yaratganlarim', izoh: "Darslar, o'yinlar, testlar va kartochkalar", ikonka: 'studiya' })),
      h('div', ommabopQator({ url: oyna('dars'), nom: 'Yangi dars', izoh: 'Generator yoki qolipdan', ikonka: 'plus' })),
      h('div', ommabopQator({ url: oyna('jonli'), nom: "Yangi jonli o'yin", izoh: 'PIN bilan sinf o‘yini', ikonka: 'oyinlar' })),
    ),
  ];
}

function kutubxona(F) {
  return [
    sekSarlavha("Tayyor ma'ruzalar va qoliplar", { id: 'st-kut' }),
    h('p.st-izoh', 'Har fan mavzulari bo‘yicha tayyor ma’ruza: slaydlar va ichidagi savollar bilan. Oching, o‘zgartiring, jonli o‘tkazing.'),
    F.length
      ? h('div.omq-tor', ...F.map(f => h('div', ommabopQator({ url: oyna('maruza', { fan: f.id }), nom: f.n, izoh: son(f.m || 0) + " ta mavzu · ma'ruza va savollar", ikonka: 'fanlar' }))))
      : bosh({ ikonka: 'fanlar', nom: 'Kutubxona yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." }),
    sekSarlavha('Dars qoliplari', { id: 'st-kut-q' }),
    h('div.omq-tor', ...QOLIPLAR.map(q => h('div', ommabopQator({ url: oyna('dars', { qolip: q.id }), nom: q.nom, izoh: q.izoh, ikonka: 'dars' })))),
  ];
}

function natijalar() {
  if (!kirganmi()) return kirishKerak('O‘tkazilgan dars natijalari');
  return [
    sekSarlavha('Natijalar', { id: 'st-nat' }),
    h(
      'div.omq-tor',
      h('div', ommabopQator({ url: oyna('natijalar'), nom: "O'tkazilgan darslar va o'yinlar", izoh: 'Kim qatnashdi, ballar, eng qiyin savollar', ikonka: 'grafik' })),
      h('div', ommabopQator({ url: '/dars/reyting', nom: 'Guruh reytingi', izoh: '«Dars» bo‘limida', ikonka: 'kubok' })),
    ),
  ];
}
