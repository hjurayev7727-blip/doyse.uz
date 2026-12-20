// Umumiy komponentlar. Har biri oddiy funksiya → DOM element. Sahifalar faqat shulardan yig'iladi — bir xil ko'rinish kafolati.
import { h, son } from '../core/dom.js';
import { xatoMatni } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { ikon } from './ikon.js';

/** Sahifa sarlavhasi: non yo'li (J17, faqat kompyuterda ko'rinadi) + sarlavha + izoh + o'ng tomonda amal. */
/** Q14 (12.12): tavsif — 1 qator, ko'pi bilan 8 so'z; to'liq matn sichqoncha ostida (title). */
export function qisqa(s, n = 8) {
  if (typeof s !== 'string') return s;
  const w = s.trim().split(/\s+/);
  return w.length > n ? h('span', { title: s }, `${w.slice(0, n).join(' ').replace(/[,.;:—-]+$/, '')}…`) : s;
}

/** Q13 (15.12): asosiy bo'limlar tepasida kichik rasmli banner — o'ngda rasm, sarlavha ostida 1 qator. */
const BANNER = {
  '/sertifikat': ['/rasm/muqova/b-aplus.webp', 'Milliy sertifikatga har kuni ozgina, lekin tartib bilan'],
  '/fanlar': ['/rasm/muqova/b-fanlar.webp', "29 ta huquq fani: mavzu, test va o'yin bir joyda"],
  '/dars': ['/rasm/muqova/b-seminar.webp', "Ustoz darsiga kod bilan qo'shiling, vazifalarni bajaring"],
  '/kod': ['/rasm/muqova/b-seminar.webp', 'Ekrandagi kodni kiriting va o‘yinga qo‘shiling'],
  '/duel': ['/rasm/muqova/b-duel.webp', '10 savol: kim ko‘p va tez topadi'],
  '/oyinlar': ['/rasm/oyin/quiz.webp', "Har mavzuni o'yin orqali takrorlang"],
  '/kazus': ['/rasm/mashq/kazus.webp', 'Real holat va aniq qoida: fakt, masala, yechim'],
  '/coin': ['/rasm/oyin/gold.webp', "Har to'g'ri javob uchun coin, Shopda sovg'alar"],
  '/musobaqa': ['/rasm/oyin/race.webp', 'Haftalik musobaqa: eng yaxshilar reytingi'],
  '/kurslar': ['/rasm/muqova/k-kelajak-yuristi.webp', 'Yuristlar uchun amaliy kurslar va video darslar'],
};
// 19.12 (karta 2A): kompyuterda sarlavha — bo'lim rangidagi hero banner (data-b), o'ngda katta bezak ikonka, ichida ixtiyoriy «ichi» (raqamlar, balans).
const BEZAK = { kabinet: 'profil', coin: 'hamyon', kazus: 'tarozi', kurslar: 'kurslar', fanlar: 'fanlar', sertifikat: 'sertifikat', dars: 'dars', oyinlar: 'oyinlar', studiya: 'studiya', chat: 'chat', tariflar: 'yulduz', duel: 'kubok', musobaqa: 'kubok', kitob: 'kitob' };
// 19.12 (Sultan): kompyuter bannerida Gemini'da chizilgan bo'lim rasmi (faqat brend ranglarida), telefonda ko'rinmaydi
// 19.12: Gemini bezak rasmlari (faqat brend ranglari)
const BEZAK_RASM = { bahor: 'sertifikat', kabinet: 'kabinet', coin: 'coin', kazus: 'kazus', kurslar: 'kurslar', fanlar: 'fanlar', sertifikat: 'sertifikat', dars: 'dars', oyinlar: 'oyinlar', studiya: 'studiya', chat: 'chat', tariflar: 'tariflar', duel: 'chempionat', musobaqa: 'chempionat', chempionat: 'chempionat' };
export function sarlavha({ yol = [], nom, izoh, amal, tab, ichi } = {}) {
  const bk = typeof location !== 'undefined' ? location.pathname.split('/')[1] || 'bosh' : 'bosh';
  const ban = typeof location !== 'undefined' && BANNER[location.pathname.replace(/\/$/, '') || '/'];
  // yol: ota sahifalar; «Bosh sahifa» va joriy sahifa nomi o'zi qo'shiladi
  // M20: faqat ichki sahifalarda (kamida bitta ota bo'lim bo'lsa)
  yol = yol.filter(y => y.url && y.url !== '/' && y.nom !== nom);
  yol = yol.length ? [...yol, { nom }] : [];
  return h(
    (ban ? 'div.sarlavha.sarlavha--rasm' : 'div.sarlavha') + (tab ? '.sarlavha--tab' : ''), // tab: telefonda pastki tabda bor bo'lim — sarlavha yashiriladi
    { dataset: { b: bk } },
    BEZAK_RASM[bk]
      ? h('img.sarlavha__bezak.sarlavha__bezak--rasm', { src: '/rasm/bezak/' + BEZAK_RASM[bk] + '.webp', alt: '', 'aria-hidden': 'true', loading: 'lazy', decoding: 'async', width: 220, height: 220 })
      : h('span.sarlavha__bezak', { 'aria-hidden': 'true' }, ikon(BEZAK[bk] || 'uchqun', { o: 120 })),
    yol.length > 0 &&
      h(
        'nav.nonyol',
        { 'aria-label': "Sahifa yo'li" },
        h(
          'ol',
          h('li', h('a', { href: '/' }, 'Bosh sahifa')),
          ...yol.map((y, i) =>
            h('li', i === yol.length - 1 || !y.url ? h('span', { 'aria-current': 'page' }, y.nom) : h('a', { href: y.url }, y.nom)),
          ),
        ),
      ),
    h(
      'div.sarlavha__qator',
      h('div', h('h1.h1', nom), (izoh || ban) && h('p.sarlavha__izoh', qisqa(izoh || ban[1], 12))),
      amal,
      ban && h('img.sarlavha__rasm', { src: ban[0], alt: '', width: 280, height: 120, decoding: 'async' }),
    ),
    ichi,
  );
}

/** Bo'lim (sahifa ichidagi blok) sarlavhasi + «Barchasi» havolasi. */
export function blok(nom, { barchasi, izoh, id } = {}, ...ichi) {
  return h(
    'section.blok',
    { 'aria-labelledby': id },
    h(
      'div.blok__bosh',
      h('div', h('h2.h2', { id }, nom), izoh && h('p.blok__izoh', qisqa(izoh))),
      barchasi && h('a.havola-strelka', { href: barchasi }, 'Barchasi', ikon('ong', { o: 16 })),
    ),
    ...ichi,
  );
}

export function tugma(matn, { tur = 'sariq', href, onclick, ikonka, kichik, keng, type = 'button', disabled, ariaLabel } = {}) {
  const sinf = ['btn', 'btn--' + tur, kichik && 'btn--kichik', keng && 'btn--keng'].filter(Boolean).join('.');
  const ichi = [ikonka && ikon(ikonka, { o: 18 }), matn && h('span', matn)];
  return href
    ? h('a.' + sinf, { href, 'aria-label': ariaLabel }, ...ichi)
    : h('button.' + sinf, { type, onclick, disabled, 'aria-label': ariaLabel }, ...ichi);
}

/** Xizmat qatori (G8, H14): ikonka/rasm · nom · vaqt · foydalanish · reyting · o'ng strelka. */
export function qator({ url, nom, izoh, rasm, ikonka, rang, vaqt, soni, reyting, belgi, qulf, onclick, yangiOyna }) {
  const teg = url ? 'a.qator' : 'button.qator';
  return h(
    teg,
    { href: url, type: url ? undefined : 'button', onclick, class: qulf ? 'qator--qulf' : '', ...(yangiOyna ? { target: '_blank', rel: 'noopener' } : {}) },
    rasm
      ? h('img.qator__rasm', { src: rasm, alt: '', loading: 'lazy', decoding: 'async', width: 48, height: 48 })
      : h('span.qator__ikon', { style: rang ? { '--r': rang } : null }, ikon(ikonka || 'fanlar', { o: 22 })),
    h(
      'span.qator__matn',
      h('span.qator__nom', nom, belgi && h('span.belgi', belgi)),
      (izoh || vaqt || soni || reyting) &&
        h(
          'span.qator__meta',
          izoh && h('span', qisqa(izoh)),
          vaqt && h('span', ikon('soat', { o: 14 }), vaqt),
          soni != null && soni > 0 && h('span', ikon('odamlar', { o: 14 }), son(soni, true)),
          reyting && h('span', ikon('yulduz', { o: 14, sinf: 'ikon--yulduz' }), String(reyting).replace('.', ',')),
        ),
    ),
    qulf ? ikon('qulf', { o: 18, sinf: 'qator__strelka' }) : ikon(yangiOyna ? 'oyna' : 'ong', { o: 18, sinf: 'qator__strelka' }),
  );
}

/** Soha (bo'lim) kartasi (G5): nom + 2 ta misol havola + «Barchasi» + burchakda ikonka. */
export function sohaKarta(b, misollar = []) {
  return h(
    'article.soha',
    { style: { '--r': b.rang } },
    h('span.soha__ikon', ikon(b.ikon, { o: 26 })),
    h('h3.soha__nom', h('a.soha__havola', { href: b.url }, b.toliq || b.nom)),
    h('p.soha__tavsif', b.tavsif),
    misollar.length > 0 && h('ul.soha__misol', ...misollar.slice(0, 2).map(m => h('li', h('a', { href: m.url }, m.nom)))),
    h('a.havola-strelka.soha__barchasi', { href: b.url, tabindex: '-1', 'aria-hidden': 'true' }, 'Barchasi', ikon('ong', { o: 16 })),
  );
}

/** Kontent shaklidagi skelet (D12). */
export function skelet(tur = 'qator', n = 3) {
  const bir = {
    qator: () => h('div.skelet-qator', h('span.skelet.skelet--kv'), h('span.skelet-ustun', h('span.skelet'), h('span.skelet.skelet--qisqa'))),
    karta: () => h('div.karta.skelet-karta', h('span.skelet.skelet--rasm'), h('span.skelet'), h('span.skelet.skelet--qisqa')),
    vidjet: () => h('div.vidjet.skelet-karta', h('span.skelet.skelet--qisqa'), h('span.skelet.skelet--katta')),
  }[tur];
  return h('div.skeletlar', { 'aria-busy': 'true', 'aria-label': 'Yuklanmoqda' }, ...Array.from({ length: n }, bir));
}

/** Bo'sh holat. */
export function bosh({ ikonka = 'yana', nom, matn, amal }) {
  // Q18: bo'sh holat = maskot rasmi + 1 qator + tugma
  return h('div.bosh-holat', h('h3.h3', nom), matn && h('p', matn), amal);
}

/** Xato holati — qayta urinish tugmasi bilan. */
export function xato(err, qayta) {
  return h(
    'div.bosh-holat.bosh-holat--xato',
    { role: 'alert' },
    h('span.bosh-holat__ikon', ikon('yordam', { o: 28 })),
    h('h3.h3', 'Yuklab bo‘lmadi'),
    h('p', xatoMatni(err)),
    qayta && tugma('Qayta urinish', { tur: 'oq', onclick: qayta }),
  );
}

/** Kirish sahifasi manzili: kirgach foydalanuvchi aynan shu joyga (so'rovi bilan) qaytadi. */
export const kirishUrl = (url = location.pathname + location.search) => '/kirish?qayt=' + encodeURIComponent(url);

/** K21: mehmon faqat ko'radi — ishlatish uchun kirish. Bosilganda shu oyna chiqadi. */
export function kirishKerak(nima = 'Bu sahifadan foydalanish') {
  document.documentElement.classList.remove('toliq-ekran'); // mehmonga to'liq ekran kerak emas: menyu va chet oraliq qaytadi
  return h(
    'div.kirish-kerak',
    h('div', h('strong', nima + ' uchun hisobingizga kiring'), h('p', 'Telegram yoki Google orqali, parolsiz — 10 soniya.')),
    tugma('Kirish', { href: kirishUrl() }),
  );
}

/** Mehmon bosganda kirishga yo'naltiradi, kirgan bo'lsa amalni bajaradi. */
export function kirganda(fn) {
  return e => {
    if (kirganmi()) return fn(e);
    e?.preventDefault?.();
    bor(kirishUrl());
  };
}

export function chiplar(variantlar, tanlangan, ozgarganda, { nom = 'Saralash' } = {}) {
  const g = h('div.chiplar', { role: 'radiogroup', 'aria-label': nom });
  const chiz = v => {
    for (const b of g.children) {
      const t = b.dataset.v === v;
      b.classList.toggle('faol', t);
      b.setAttribute('aria-checked', t ? 'true' : 'false');
    }
  };
  for (const v of variantlar) {
    g.append(
      h(
        'button.chip',
        {
          type: 'button',
          role: 'radio',
          dataset: { v: v.id },
          onclick: () => {
            chiz(v.id);
            ozgarganda(v.id);
          },
        },
        v.nom,
        v.soni != null && h('span.chip__son', son(v.soni)),
      ),
    );
  }
  chiz(tanlangan);
  return g;
}

/** Progress chizig'i. */
export function progress(qiymat, maks = 100, { nom } = {}) {
  const p = Math.max(0, Math.min(100, maks ? (qiymat / maks) * 100 : 0));
  return h(
    'div.progress',
    { role: 'progressbar', 'aria-valuenow': Math.round(p), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': nom },
    h('span', { style: { width: p + '%' } }),
  );
}

let toastT;
export function xabarnoma(matn, tur = '') {
  let t = document.querySelector('.toast');
  if (!t) document.body.append((t = h('div.toast', { role: 'status' })));
  t.textContent = matn;
  t.className = 'toast korinadi ' + (tur ? 'toast--' + tur : '');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('korinadi'), 3200);
}

// ---------------- v21-A (my.gov anatomiyasi) umumiy bo'laklari ----------------

/** Rasmli kartalar qatori (my.gov «ommabop» kartalari): rasm butun kartani qoplaydi, nom pastda, rasm ustida soya.
 *  L: [{ nom, url, rasm }]. kichik — telefon bosh sahifasi (76×104, oq yarim shaffof yorliq). */
export function rasmKartalar(L, { kichik = false, nom = 'Tezkor kirish' } = {}) {
  return h(
    'ul.rk-qator',
    { class: kichik ? 'rk-qator--kichik' : '', 'aria-label': nom },
    ...L.filter(Boolean).map(x =>
      h(
        'li',
        h(
          'a.rk',
          { href: x.url },
          h('img.rk__rasm', { src: x.rasm, alt: '', loading: 'lazy', decoding: 'async', width: 144, height: 206 }),
          h('span.rk__nom', x.nom),
        ),
      ),
    ),
  );
}

/** Bo'lim sarlavhasi my.gov kabi: chapda ko'k sarlavha, o'ngda «Barchasi ›». */
export function sekSarlavha(nom, { barchasi, id, matn = 'Barchasi' } = {}) {
  return h('div.sek', h('h2.sek__nom', { id }, nom), barchasi && h('a.sek__bar', { href: barchasi }, matn, ikon('ong', { o: 16 })));
}

/** Soha kartasi (v21 «Bo'limlar» 3×2): nom, 2–3 ta ko'k havola, «› Barchasi», burchakda xira doira belgisi. */
export function sohaKartaV(b, misollar = []) {
  return h(
    'article.sz',
    h('h3.sz__nom', h('a', { href: b.url }, b.nom)),
    misollar.length > 0 && h('ul.sz__ruy', ...misollar.slice(0, 3).map(m => h('li', h('a', { href: m.url }, m.nom)))),
    h('a.sz__bar', { href: b.url, tabindex: '-1', 'aria-hidden': 'true' }, '› Barchasi'),
    h('span.sz__belgi', { 'aria-hidden': 'true' }, ikon(b.ikon, { o: 28 })),
  );
}

/** Ommabop qatori (v21 telefon): sariq kvadrat belgi · nom · ⏱ vaqt · ✓ foydalanish. */
export function ommabopQator({ url, nom, ikonka, vaqt, soni, izoh, rang }) {
  return h(
    'a.omq',
    { href: url, style: rang ? '--r:' + rang : null },
    h('span.omq__ikon', ikon(ikonka || 'yana', { o: 22 })),
    h(
      'span.omq__matn',
      h('span.omq__nom', nom),
      (vaqt || soni || izoh) &&
        h(
          'span.omq__meta',
          izoh && h('span', izoh),
          vaqt && h('span', ikon('soat', { o: 14 }), vaqt),
          soni > 0 && h('span', ikon('tasdiq', { o: 14 }), son(soni, true)),
        ),
    ),
    ikon('ong', { o: 18, sinf: 'omq__strelka' }),
  );
}

/** Bo'lim sahifasi boshi (my.gov soha sahifasi): rasm fonida sarlavha + qidiruv + o'ngda vidjet, ostida rasmli kartalar.
 *  rasm — fon (faqat matn ostida yarim shaffof qoplama, gradient yo'q). */
export function bolimBosh({ nom, izoh, rasm = '/rasm/kampus/bosh.webp', qidiruv = "Qidiring", izla, vidjet, kartalar, yol = [], amal }) {
  yol = yol.filter(y => y.url && y.url !== '/');
  return h(
    'section.bb',
    { style: { '--bb-rasm': `url(${rasm})` } },
    // P22 (12.12): non yo'li faqat ichki sahifalarda — bo'lim boshida (Fanlar, Dars, Kurslar…) yo'q
    yol.length > 0 &&
      h(
        'nav.bb__yol',
        { 'aria-label': "Sahifa yo'li" },
        h('ol', h('li', h('a', { href: '/' }, 'Bosh sahifa')), ...yol.map(y => h('li', h('a', { href: y.url }, y.nom))), h('li', h('span', { 'aria-current': 'page' }, nom))),
      ),
    h(
      'div.bb__ust',
      h('div.bb__nom', h('h1', nom), izoh && h('p', izoh)),
      amal || null, // 16.12 (47 karta, 17A): sarlavha yonida ixcham ikonka havolalar
      // 12.12 (Sultan, Z11): qidiruv faqat tepadagi lupada — bo'lim boshida qidiruv maydoni yo'q
      false &&
        qidiruv &&
        h(
          'form.bb__qid',
          { role: 'search', action: '/qidiruv', onsubmit: e => (izla ? e.preventDefault() : e.target.q.value.trim() || e.preventDefault()) },
          ikon('qidiruv', { o: 22 }),
          h('input', { name: 'q', type: 'search', placeholder: qidiruv, 'aria-label': qidiruv, autocomplete: 'off', enterkeyhint: 'search', oninput: izla ? e => izla(e.target.value.trim()) : null }),
        ),
      // P21 (12.12, Sultan B): sarlavha yonidagi «33 ta / Premium / 4 ta» bloki olib tashlandi
      void vidjet,
    ),
    // K9/K12: bo'lim boshida ko'pi bilan 4 ta rasmli karta (telefonda 2×2); qolganlari pastdagi ro'yxatda bor
    kartalar && kartalar.length > 0 && rasmKartalar(kartalar.slice(0, 4), { nom: nom + ': tezkor kirish' }),
  );
}

/** Q14: "Qanday ishlaydi" — 3 ta rasmli qadam. */
export function qadamlar(nom, items) {
  return h('section.uch-qadam', h('h2.h2', nom), h('ol.uch-qadam__r', ...items.map((q, i) => h('li.qadam', h('div.qadam__rasm', h('img', { src: q.rasm, alt: '', loading: 'lazy', width: 320, height: 180 }), h('span.qadam__n', String(i + 1))), h('strong', q.nom), h('p', q.izoh)))));
}
