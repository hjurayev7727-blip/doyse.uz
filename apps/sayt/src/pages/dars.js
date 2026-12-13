// Dars (L1–L25, J14): kod bilan kirish tepada; guruh a'zosiga ichki tablar Bugun · Notes · Reyting · Guruh (L8),
// bir nechta guruh bo'lsa almashtirgich chiplar (L14); guruhsizga — qanday ishlaydi, ochiq guruhlar, bepul sinab ko'rish (M17).
import { h, sana } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { api } from '../core/api.js';
import { blok, qator, kirishKerak, bosh, tugma, bolimBosh } from '../ui/komponent.js';
import { kodTugma } from './kod.js';
import GIPER from '../data/sert-giper.json';
import './dars.css';

const TABLAR = [
  { id: '', nom: 'Bugun' },
  { id: 'notes', nom: 'Notes' },
  { id: 'reyting', nom: 'Reyting' },
  { id: 'guruh', nom: 'Guruh' },
];

// S41 (12.12): 3 ta katta plitka olib tashlandi — Bugun kartasi, kod maydoni va vazifalar to'g'ridan-to'g'ri sahifada.
const HAFTA = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

/** S43 (12.12): Du–Ya hafta tasmasi — har kunda vazifa muddati / dars belgisi; bugun ajratilgan. */
function haftaTasma(vazifalar, bugunDars) {
  const d0 = new Date();
  const dush = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - ((d0.getDay() + 6) % 7));
  const kunlar = HAFTA.map((n, i) => {
    const d = new Date(dush.getFullYear(), dush.getMonth(), dush.getDate() + i);
    const ertasi = d.getTime() + 864e5;
    const v = vazifalar.filter(t => t.until >= d.getTime() && t.until < ertasi).length;
    const bugun = d.toDateString() === d0.toDateString();
    return h('li', { class: [bugun ? 'bugun' : '', d < d0 && !bugun ? 'otgan' : ''].join(' ') }, h('span', n), h('strong', String(d.getDate())), h('span.dars-hafta__nuqta', bugun && bugunDars ? h('i.dars') : null, v ? h('i.vaz', { title: v + ' ta vazifa muddati' }) : null));
  });
  return h('section.karta.dars-hafta', { 'aria-label': 'Shu hafta' }, h('ol', kunlar), h('p.kichik', h('i.dars'), ' dars · ', h('i.vaz'), ' vazifa muddati'));
}

/** S52 (12.12): vazifa kartasi — ustoz, savollar soni, muddat (1 kun qolsa qizil). */
export function vazifaKarta(t, url) {
  const qoldi = (t.until - Date.now()) / 864e5;
  return h(
    'a.karta.vz-karta',
    { href: url, class: qoldi <= 1 ? 'yaqin' : '' },
    h('span.vz-karta__bosh', h('strong', t.title), t.best != null ? h('span.belgi.belgi--ok', t.best + '%') : null),
    h('span.kichik', [t.by && t.by !== 'Shtab' ? t.by : null, t.nq ? t.nq + ' savol' : null].filter(Boolean).join(' · ') || 'Ustoz topshirig‘i'),
    h('span.vz-karta__muddat', qoldi <= 0 ? 'Muddat o‘tdi' : qoldi <= 1 ? 'Ertagacha · ' + sana(t.until) : 'Muddat: ' + sana(t.until)),
  );
}

export default async function dars({ p, query }) {
  songgiQosh({ nom: 'Dars', url: '/dars', ikonka: 'dars' });
  const bolim = p.bolim || '';
  // Manba: A+ guruh (web.aplus → dars.home), Doyse sinflari (web.cls.my), ustoz topshiriqlari (web.gt.my), ustoz darslari (web.dars.list)
  const [ap, cls, gt, dl] = kirganmi()
    ? await Promise.all([api('web.aplus', { token: S.token, x: 'dars.home' }), api('web.cls.my', { token: S.token }), api('web.gt.my', { token: S.token }), api('web.dars.list', { token: S.token })])
    : [{}, {}, {}, {}];
  const aplus = ap.ok && ap.student ? ap : null;
  const sinflar = cls.ok ? cls.list || [] : [];
  const ustozG = ap.ok ? ap.teacher || [] : [];
  const darslarim = dl?.ok ? dl.les || [] : [];
  const vazifalar = (gt.list || []).filter(t => t.open !== 0);
  // S56 (12.12): Dars rol bo'yicha; ikkalasi bo'lsa — almashtirgich
  const ustozmi = ustozG.length > 0 || darslarim.length > 0;
  const oquvchimi = !!aplus || sinflar.length > 0 || vazifalar.length > 0;
  let rol = query?.get('rol') || localStorage.getItem('dy_dars_rol') || (oquvchimi ? 'oquvchi' : 'ustoz');
  if (rol === 'ustoz' && !ustozmi) rol = 'oquvchi';
  if (rol === 'oquvchi' && !oquvchimi && ustozmi) rol = 'ustoz';
  const rolTanla =
    ustozmi && oquvchimi
      ? h(
          'nav.ichki-tab.dars-rol',
          { 'aria-label': 'Rol' },
          [['oquvchi', "O'quvchi"], ['ustoz', 'Ustoz']].map(([id, n]) => h('a', { href: '/dars?rol=' + id, class: id === rol ? 'faol' : '', 'aria-current': id === rol ? 'page' : null, onclick: () => localStorage.setItem('dy_dars_rol', id) }, n)),
        )
      : null;

  const kod = h(
    'section.karta.dars-kod',
    // P72/P73 (12.12): header «Kod» bilan bir xil oyna; texnik izoh yo'q — tur o'zi aniqlanadi
    h('div', h('h2.h3', 'Darsga qo‘shilish'), h('p.kichik', 'Ustoz bergan kod bilan.')),
    kodTugma(),
  );

  // S44 (12.12): barcha guruhlarim bitta joyda — A+ va Doyse, o'quvchi yoki ustoz sifatida
  const guruhlarim = [
    ...(aplus?.student?.group?.name ? [qator({ url: '/dars', nom: aplus.student.group.name, izoh: 'A+ Huquq · o‘quvchi', ikonka: 'odamlar', rang: '#0E7C66' })] : []),
    ...sinflar.map(c => qator({ url: '/dars', nom: c.nom, izoh: [c.ustoz, 'o‘quvchi'].filter(Boolean).join(' · '), ikonka: 'odamlar' })),
    ...ustozG.map(g => qator({ url: '/ustoz/aplus/' + g.id, nom: g.name, izoh: 'A+ Huquq · ustoz', ikonka: 'ustoz', rang: '#0E7C66' })),
  ];

  let ichi;
  let kodJoyda = false;
  if (!kirganmi()) {
    ichi = [kirishKerak('Guruh darslari va topshiriqlar'), guruhsiz(ap.join)];
  } else if (rol === 'ustoz') {
    // S57 (12.12): «Darslarim» — bir bosishda doskada boshlash; S44/S45: guruh sahifasi Dars ichida
    ichi = [
      ustozG.length ? blok('Mening guruhlarim', { id: 'd-mg', izoh: 'Siz olib boradigan guruhlar' }, h('div.ruyxat', ...ustozG.map(g => qator({ url: '/ustoz/aplus/' + g.id, nom: g.name, izoh: 'A+ Huquq · qarzdorlar, eslatish, materiallar', ikonka: 'ustoz', rang: '#0E7C66' })))) : null,
      blok(
        'Darslarim',
        { id: 'd-dl', barchasi: '/studiya?t=ishlar' },
        darslarim.length
          ? h('div.ruyxat', ...darslarim.slice(0, 6).map(l => h('div.qator.dl-qator', h('span.qator__matn', h('strong', l.nm), h('small', [l.fanN, (l.sg || []).length + ' qadam'].filter(Boolean).join(' · '))), tugma('Doskada boshlash', { kichik: true, ikonka: 'oyna', href: '/studiya/dars/' + l.id + '/efir' }))))
          : bosh({ ikonka: 'studiya', nom: 'Hali dars yo‘q', amal: tugma('Dars yaratish', { href: '/studiya' }) }),
      ),
    ];
  } else if (!aplus && !sinflar.length && !vazifalar.length) {
    ichi = [guruhsiz(ap.join)];
  } else {
    const ichkiTab = h(
      'nav.ichki-tab',
      { id: 'dars-tab', 'aria-label': 'Dars bo‘limlari' },
      ...TABLAR.map(t => h('a', { href: '/dars' + (t.id ? '/' + t.id : ''), class: t.id === bolim ? 'faol' : '', 'aria-current': t.id === bolim ? 'page' : null }, t.nom)),
    );
    const mod = await import('./dars-azo.js');
    const mazmun = [await mod.default({ bolim, aplus, sinflar, vazifalar })].flat().filter(Boolean);
    // Q25 (12.12): tepada bitta «Bugun» kartasi, kod maydoni darhol uning ostida
    const bugunK = mazmun[0]?.classList?.contains('bugun-karta') ? mazmun.shift() : null;
    ichi = [bugunK, bugunK ? kod : null, haftaTasma(vazifalar, aplus?.student?.is_today), ichkiTab, ...mazmun];
    kodJoyda = !!bugunK;
  }

  return {
    title: 'Dars',
    desc: "Guruh darslari, ustoz topshiriqlari, seminar va jonli o'yinlar.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Dars',
        izoh: 'A+ guruh, repetitor va seminar darslari',
        qidiruv: 'Mavzu yoki topshiriq qidiring',
      }),
      rolTanla,
      kodJoyda ? null : kod,
      ...[ichi].flat(),
      kirganmi() && guruhlarim.length ? blok('Guruhlarim', { id: 'd-gl', izoh: guruhlarim.length + ' ta guruh' }, h('div.ruyxat', ...guruhlarim)) : null,
      // 13.12 (Sultan: «GIPERni Dars tabiga o'tkaz») — Sertifikatdan ko'chirildi
      blok('Tayyorlov dasturi', { id: 'd-giper' }, h('div.ruyxat', qator({ url: '/sertifikat/giper', nom: 'GIPER dasturi', izoh: GIPER.length + ' kunlik tayyorlov', ikonka: 'kalendar', rang: '#C99400' }))),
    ),
  };
}

/** M17: guruhsiz yoki mehmon — qanday ishlaydi (3 qadam), ochiq guruhlar, bepul sinab ko'rish. Yozilish — /dars/yozilish (Payme yoki chek). */
function guruhsiz(join) {
  const ochiq = join?.status === 'open' ? join.groups || [] : [];
  const yozil = '/dars/yozilish';
  return [
    blok(
      'Qanday ishlaydi',
      { id: 'd-q' },
      h(
        'ol.dars-qadam',
        h('li', h('strong', 'Guruhni tanlang'), h('span.kichik', 'A+ sertifikat guruhi, repetitor yoki seminar.')),
        h('li', h('strong', "Yoziling — ustoz tasdiqlaydi"), h('span.kichik', "Ariza va to'lov cheki yuboriladi, ustoz qabul qiladi.")),
        h('li', h('strong', 'Har kuni dars va topshiriq'), h('span.kichik', 'Material, test, kazus va reyting — shu bo‘limda.')),
      ),
    ),
    blok(
      'Ochiq guruhlar',
      { id: 'd-och', izoh: join?.status === 'pending' ? 'Arizangiz ko‘rib chiqilmoqda' : 'Yozilish ochiq bo‘lgan guruhlar' },
      ochiq.length
        ? h('div.ruyxat', ...ochiq.map(g => qator({ url: yozil + '?g=' + g.id, nom: g.name, izoh: [g.teacher_name, g.members && g.members + ' a’zo'].filter(Boolean).join(' · '), ikonka: 'odamlar', rang: '#0E7C66' })))
        : h('div.karta.qator-amal', h('p', "Guruhlar ro'yxati va yozilish shartlari."), tugma("Guruhlarni ko'rish", { href: yozil, ikonka: 'odamlar' })),
    ),
    blok(
      "Bepul sinab ko'rish",
      { id: 'd-sin' },
      h('div.karta.qator-amal', h('p', 'Guruhga yozilmasdan: kunlik test va Blits — bepul tarifda har kuni.'), tugma("Sinab ko'rish", { tur: 'oq', href: '/mashq/bugun' })),
    ),
  ];
}
