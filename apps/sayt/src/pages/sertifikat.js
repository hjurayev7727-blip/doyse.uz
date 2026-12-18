// Sertifikat (12.12 Sultan): tepada faqat kitoblar, ostida tablar: Darsliklar · Qonunlar · Testlar · Natija. Ortiqcha matn va kartalar yo'q.
// Reja (Testlar takrori), chempionat va reyting olib tashlandi. Darsliklar (94 dars) va 40 qonun — mavjud Notes (sert.note) va
// eski mini app katalogi (data/sert-notes.json); yangi matn yozilmaydi.
import { h, son } from '../core/dom.js';
import { S, kirganmi, ochiq } from '../core/sessiya.js';
import { statistika, sertUy, imtihongacha, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, xato, kirishKerak, progress, tugma, bosh, bolimBosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { bor } from '../core/router.js';
import './sertifikat.css';
import { imkonBolim, SERT_IMKON } from '../ui/imkon.js';
import { muallifKitoblar } from '../ui/muallif-kitob.js';
import NOTES from '../data/sert-notes.json';
import GIPER from '../data/sert-giper.json';
import { petKayfiyat } from '../ui/pet.js';
import { komp, halqa } from '../ui/komp.js';


export const SERT_XIZMAT = [
  { id: 'kunlik', nom: 'Kunlik test', izoh: "Har kuni 10 ta savol — seriyangiz o'sadi", ikonka: 'kalendar', vaqt: '10 daqiqa' },
  { id: 'sinov', nom: 'Sinov imtihoni', izoh: 'Rasmiy formatda, vaqt bilan', ikonka: 'sertifikat', vaqt: '90 daqiqa' },
  { id: 'aqlli', nom: 'Xatolar ustida ishlash', izoh: 'Zaif qonunlaringiz bo‘yicha savollar', ikonka: 'ai', vaqt: '15 daqiqa' },
  // chempionat — O'yinlar > Musobaqa'da (12.12: Sertifikatdan olib tashlandi), sahifasi shu ro'yxatdan ochiladi
  { id: 'chempionat', nom: 'Yakshanba chempionati', izoh: 'Haftalik musobaqa, g‘oliblarga coin', ikonka: 'kubok', vaqt: '30 daqiqa', bolimda: false },
  { id: 'natijalar', nom: 'Natijalarim', izoh: 'Urinishlar tarixi va o‘sish', ikonka: 'grafik' },
];

/** my.gov soha sahifasi: tepadagi rasmli kartalar. */
const SERT_KARTA = [
  // 12.12 (Sultan): tepada 4 ta karta — asosiy fishka, tablarni takrorlamaydi
  { nom: 'Maktab darsliklari', url: '/sertifikat#s-d', rasm: '/rasm/kampus/auditoriya.webp' },
  { nom: '40 ta qonun', url: '/sertifikat/qonunlar', rasm: '/rasm/muqova/kh.webp' },
  { nom: 'Kitoblar', url: '/sertifikat#kitoblar', rasm: '/rasm/kampus/kutubxona.webp' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', rasm: '/rasm/muqova/b-aplus.webp' },
];

const TABLAR = [
  { id: '', nom: 'Darsliklar' },
  { id: 'qonunlar', nom: 'Qonunlar' },
];
// 13.12 (Sultan: «Darslik va qonunchilik tablari qolsin, qolgani takror») — Testlar va Kitoblar tablari olib tashlandi
const TAB_ID = new Set(TABLAR.map(t => t.id).filter(Boolean));
const HAFTA = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
/** 4 darslik (eski mini app Notes katalogi: 8-sinf 19, 9-sinf 25, 10-sinf 26, 11-sinf 24 dars). */
export const DARSLIKLAR = NOTES.slice(0, 4).map(g => ({ sinf: parseInt(g.t, 10), nom: 'Davlat va huquq asoslari. ' + parseInt(g.t, 10) + '-sinf', darslar: g.l }));
export const QONUN_NOTES = NOTES[4]?.l || [];
export { GIPER };

export default async function sertifikat({ p }) {
  songgiQosh({ nom: 'Sertifikat', url: '/sertifikat', ikonka: 'sertifikat' });
  if (p.bolim === 'qonun') return (await import('./sert-material.js')).default({ tur: 'qonun' });
  // P42 (12.12): Natija tabi olib tashlandi — natijalar Kabinet › Natijalar › Sertifikat'da
  if (p.bolim === 'natija' || p.bolim === 'natijalar') return (bor('/kabinet/natijalar?t=sertifikat', { almashtir: true }), { node: h('div') });
  if (p.bolim === 'testlar' || p.bolim === 'kitoblar' || p.bolim === 'darsliklar') return (bor('/sertifikat', { almashtir: true }), { node: h('div') });
  // 18.12 (Sultan karta 10): Kunlik test oraliq sahifasi yo'q — darhol test boshlanadi (seriya va tugma Sertifikat tepasida)
  if (p.bolim === 'kunlik') return (bor('/mashq/bugun', { almashtir: true }), { node: h('div') });
  // 18.12 (Sultan karta 9): Darsliklar va Qonunlar tabi yo'q — /sertifikat/qonunlar shu sahifani ochib, qonunlarga aylantiradi
  if (p.bolim === 'qonunlar') setTimeout(() => document.getElementById('s-q')?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 400);
  if (p.bolim && !TAB_ID.has(p.bolim)) return (await import('./sert-xizmat.js')).default({ id: p.bolim });

  const [st, r] = await Promise.all([statistika(), sertUy()]);
  if (r.err && r.err !== 'auth') return xato(r.err, () => location.reload());
  const kun = imtihongacha(st.exam);
  const Q = r.qonunlar || [];
  const urinilgan = Q.filter(q => q.best != null);
  const ortacha = urinilgan.length ? Math.round(urinilgan.reduce((a, q) => a + q.best, 0) / urinilgan.length) : null;
  // Bugungi qadam: hali ishlanmagan yoki eng past natijali qonun
  const zaif = [...Q].sort((a, b) => (a.best ?? -1) - (b.best ?? -1))[0];

  let ichi;
  {
    // Darsliklar (12.12, Sultan: qora katta muqovalar emas — my.gov kabi ixcham ro'yxat) — 8–11-sinf, har darsda test
    // Z9 (aralash): 4 darslik — oq plitkalar (telefonda 2×2; qora katta muqova emas, 12:38), GIPER — qator
    ichi = blok(
      'Maktab darsliklari',
      { id: 's-d' },
      // P44 (12.12): ixcham qatorlar, kichik muqova
      // 13.12: GIPER — Dars tabiga ko'chirildi
      h(
        'div.ruyxat.sert-dq',
        ...DARSLIKLAR.map(d => h('a.sert-dq__q', { href: '/sertifikat/darslik/' + d.sinf }, h('img.sert-dq__muq', { src: '/rasm/darslik/dha-' + d.sinf + '.webp', alt: '', loading: 'lazy', width: 56, height: 78 }), h('span.sert-dq__matn', h('strong', d.nom), h('span.kichik', son(d.darslar.length) + ' ta dars · har darsda test')), ikon('ong', { o: 18 }))),
      ),
    );
  }
  let qonunlar;
  {
    // 40 qonun — bitta ro'yxat, 1 dan 40 gacha, tepada qidiruv (12.12, Sultan)
    const ruyxat = h('div.ruyxat');
    const chiz = soz => {
      const L = Q.filter(q => !soz || q.nom.toLowerCase().includes(soz.toLowerCase()));
      ruyxat.replaceChildren(...(L.length ? L.map(qonunQator) : [h('p.kichik', 'Bunday qonun topilmadi.')]));
    };
    chiz('');
    qonunlar = Q.length
      ? blok(
          Q.length + ' ta qonun',
          { id: 's-q' },
          ruyxat,
        )
      : kirganmi()
        ? bosh({ ikonka: 'sertifikat', nom: 'Qonunlar yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." })
        : kirishKerak("Qonunlar bo'yicha testlar");
  }

  return {
    title: 'Huquq milliy sertifikati',
    desc: "Huquq milliy sertifikati imtihoniga tayyorlov: kunlik yo'l, 40 ta qonun bo'yicha testlar, sinov imtihoni va natijalar.",
    node: h(
      'div.sahifa',
      sarlavha({ nom: 'Sertifikat', tab: true }),
      // 18.12 (Sultan): tepada FAQAT imtihon formatidagi test — yorqin, vau. 40 qonun pastda o'z bo'limida.
      imtihonHero({ best: r.bestRasmiy, kun }),
      kunlikYol({ kun, zaif }),
      !kirganmi() && kirishKerak('Natijalarni saqlash va testlarni ishlash'),
      ichi,
      qonunlar,
      imkonBolim(SERT_IMKON), // 18.12 (Sultan): Fanlardagidek «Yana nimalar bor» — sertifikat bazasi bilan
      muallifKitoblar(), // 18.12 (Sultan): 3 kitob — elektron va bosma sotib olish
    ),
  };
}

/** 18.12 (Sultan): Sertifikat tepasi — to'liq sinov imtihoni, to'q ko'k karta + aylanuvchi sariq taymer halqasi. */
function imtihonHero({ best, kun }) {
  const R = 54,
    L = +(2 * Math.PI * R).toFixed(1);
  const halqa = h('span.ih-halqa', { 'aria-hidden': 'true' });
  halqa.innerHTML = `<svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="${R}" class="ih-halqa__iz"/><circle cx="64" cy="64" r="${R}" class="ih-halqa__yoy" style="--L:${L}"/>${Array.from({ length: 12 }, (_, i) => `<line x1="64" y1="6" x2="64" y2="${i % 3 ? 11 : 15}" transform="rotate(${i * 30} 64 64)" class="ih-halqa__chiziq"/>`).join('')}</svg>`;
  return h(
    'a.ih',
    { href: '/sertifikat/sinov', 'aria-label': 'To‘liq sinov imtihonini boshlash: 45 savol, 90 daqiqa' },
    h('span.ih__nur', { 'aria-hidden': 'true' }),
    h('span.ih__yulduz', { 'aria-hidden': 'true' }, ...Array.from({ length: 8 }, (_, i) => h('i', { style: `--i:${i};--y:${[18, 70, 32, 84, 12, 58, 26, 76][i]}%` }))),
    h(
      'span.ih__chap',
      h('span.ih__belgi', h('i'), 'Imtihon formati'),
      h('strong.ih__nom', 'To‘liq sinov', h('br'), 'imtihoni'),
      h(
        'span.ih__chip',
        h('span', h('b', '45'), ' savol'),
        h('span', h('b', '90'), ' daqiqa'),
        best != null ? h('span.ih__chip--natija', h('b', best + '%'), ' eng yaxshi') : kun != null ? h('span', h('b', son(kun)), ' kun qoldi') : null,
      ),
      h('span.ih__tugma', 'Boshlash', ikon('strelka', { o: 20 })),
    ),
    h('span.ih__ong', halqa, h('span.ih__vaqt', h('b', '90:00'), h('small', best != null ? 'Yana urinib ko‘ring' : 'Birinchi urinish'))),
  );
}

/** 18.12 (Sultan: «hali ham oddiy va quruq matn») — imtihongacha kun (yirtma kalendar), seriya olovi, hafta zanjiri, katta tugma. */
function kunlikYol({ kun, zaif }) {
  const seriya = S.uy?.streak?.streak || 0;
  const dt = S.uy?.dt || {};
  const bugunTayyor = dt.n > 0 && dt.answered >= dt.n;
  const bugun = (new Date().getDay() + 6) % 7; // 0 = Dushanba
  const holatlar = HAFTA.map((_, i) => {
    const farq = bugun - i;
    return i === bugun ? (bugunTayyor ? 'tayyor' : 'bugun') : farq > 0 && farq <= seriya - (bugunTayyor ? 1 : 0) ? 'tayyor' : farq > 0 ? 'otgan' : 'kelgusi';
  });
  const tayyorKun = holatlar.filter(x => x === 'tayyor').length;
  // 17.12: maskot endi pet — seriya so'nayotgan bo'lsa pet uxlaydi, bajarilgan bo'lsa quvonadi
  setTimeout(() => (bugunTayyor ? petKayfiyat('quvonch', 4000) : seriya > 0 ? petKayfiyat('uyqu', 30000) : null), 400);
  const NOM = { tayyor: 'bajarildi', bugun: 'bugun', otgan: "o'tkazib yuborilgan", kelgusi: 'kelgusi' };
  return h(
    'section.ky',
    { 'aria-label': 'Kunlik test', style: '--t:' + Math.round((Math.max(0, bugun) / 6) * 100) + '%' },
    kun != null &&
      h('div.ky__kal', { 'aria-label': 'Imtihongacha ' + kun + ' kun' }, h('span.ky__kal-bosh', 'Imtihongacha'), h('b', son(kun)), h('small', 'kun')),
    h(
      'div.ky__olov',
      { class: seriya > 0 ? (bugunTayyor ? 'ky__olov--yonik' : 'ky__olov--sonmoqda') : 'ky__olov--yoq', 'aria-label': 'Seriya: ' + seriya + ' kun' },
      h('span.ky__alanga', { 'aria-hidden': 'true' }, '🔥'),
      h('b', son(seriya)),
      h('small', 'kun ketma-ket'),
    ),
    h(
      'div.ky__hafta',
      h('ol.ky__zanjir', { 'aria-label': 'Bu hafta: ' + tayyorKun + '/7 kun' }, ...HAFTA.map((nom, i) => h('li', { class: 'ky__kun ky__kun--' + holatlar[i], 'aria-label': nom + ': ' + NOM[holatlar[i]] }, h('span.ky__munchoq', holatlar[i] === 'tayyor' ? ikon('tasdiq', { o: 16 }) : ''), h('span', nom)))),
      h(
        'div.ky__tug',
        h('a.ky__boshla', { href: bugunTayyor && zaif ? '/sertifikat/qonun?id=' + encodeURIComponent(zaif.id) : '/mashq/bugun' }, bugunTayyor ? 'Yana mashq' : 'Kunlik test', h('small', bugunTayyor ? 'Bugungi bajarildi ✓' : '10 savol · 5 daqiqa'), ikon('strelka', { o: 20 })),
        h('a.ky__diag', { href: '/mashq/diagnostika?bank=sert', 'aria-label': 'Diagnostika', title: 'Diagnostika' }, ikon('grafik', { o: 22 })),
      ),
    ),
  );
}

function natijaBand(nom, qiymat, izoh) {
  return h('div.sert-natija__band', h('span.kichik', nom), h('strong.sert-natija__son', qiymat), h('span.kichik', izoh));
}

// 12.12 15:34 (Sultan, Z4): qonunni bosganda kichik oyna — Test, O'yin, Lex.uz (sahifaga o'tmasdan)
function qonunVaraq(q, n) {
  const id = encodeURIComponent(q.id);
  const plitka = (href, ik, nom, izoh, rang, tashqi) =>
    h('a.qv__plitka', { href, style: '--r:' + rang, ...(tashqi ? { target: '_blank', rel: 'noopener' } : {}), onclick: () => d.close() }, h('span.qv__ik', ikon(ik, { o: 26 })), h('strong', nom), h('span.kichik', izoh));
  const d = h(
    'dialog.qv',
    { 'aria-label': q.nom },
    h('div.qv__bosh', h('span.qonun__n', String(q.n)), h('strong.qv__nom', q.nom), h('button.imt-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop', { o: 20 }))),
    h('p.kichik', n >= 5 ? son(n) + ' ta savol' + (q.best != null ? ' · eng yaxshi natija ' + q.best + '%' : '') : 'Testlar tez orada qo‘shiladi.'),
    // P13 (12.12): testi yo'q qonun — «Tez orada» + tayyor bo'lganda xabar
    n < 5 && h('button.btn.btn--oq.btn--keng', { type: 'button', onclick: e => ((e.currentTarget.disabled = true), (e.currentTarget.textContent = 'Tayyor bo‘lganda xabar beramiz ✓'), localStorage.setItem('dy_qx_' + q.id, '1')) }, 'Tayyor bo‘lganda xabar bering'),
    h(
      'div.qv__plitkalar',
      n >= 5 && plitka('/imtihon/qonun?id=' + id, 'vazifa', 'Test', son(n) + ' savol', '#C99400'),
      n >= 5 && plitka('/sertifikat/oyin-tanla?id=' + id, 'oyinlar', "O'yin", '6 xil o‘yin', '#6A3FB5'),
      // P47: Lex.uz o'rniga — Qonunchilik to'plamida shu hujjat (Premium; boshqalarga qulf)
      ochiq('s')
        ? plitka('/kitob/' + (q.n <= 17 ? 'qonunchilik-1' : 'qonunchilik-2') + '?q=' + q.n, 'maqola', "O'qish", 'Qonunchilik to‘plami', '#0E7C66')
        : plitka('/tariflar', 'qulf', "O'qish", 'Premium', '#8A8A8A'),
    ),
  );
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => e.target === d && d.close());
  document.body.append(d);
  d.showModal();
}

// 12.12 (Sultan): qator avval qonun sahifasiga (qisqa oyna: savollar soni, natija, Boshlash); savoli yo'q qonun — «Tez orada», bosilmaydi
const savolSoni = q => (q.soni?.y1 || 0) + (q.soni?.y2 || 0) + (q.soni?.o || 0);
// 19.12 (karta 10A): kompyuterda zaif qonun — foiz halqasi (qizil/sariq/yashil) + «Mashq qilish» darhol testni ochadi
function zaifQator(q) {
  const n = savolSoni(q);
  const url = '/sertifikat/qonun?id=' + encodeURIComponent(q.id);
  return h(
    'div.qator.kv-zaif',
    halqa(q.best ?? 0, { o: 56 }),
    h('a.qator__matn', { href: url }, h('span.qator__nom', q.nom), h('span.qator__meta', h('span', son(n) + ' ta savol'), h('span', q.best >= 70 ? 'yaxshi' : q.best >= 40 ? "o'rtacha" : 'zaif'))),
    tugma('Mashq qilish', { href: url, kichik: true, ikonka: 'strelka' }),
  );
}

function qonunQator(q) {
  const n = savolSoni(q),
    bor = n >= 5;
  return h(
    bor ? 'a.qator.qonun' : 'button.qator.qonun.qonun--yoq',
    bor ? { href: '/sertifikat/qonun?id=' + encodeURIComponent(q.id) } : { type: 'button', onclick: () => qonunVaraq(q, n) },
    h('span.qonun__n', String(q.n)),
    h(
      'span.qator__matn',
      h('span.qator__nom', q.nom),
      h('span.qator__meta', bor ? [h('span', son(n) + ' ta savol'), q.best != null ? h('span.bajarildi', '✓ eng yaxshi: ' + q.best + '%') : h('span', 'hali ishlanmagan')] : h('span', 'Tez orada')),
      bor && q.best != null && progress(q.best, 100, { nom: q.nom + ' natijasi' }),
    ),
    bor ? ikon('ong', { o: 18, sinf: 'qator__strelka' }) : null,
  );
}

function darslikMuqova(d) {
  return h(
    'a.sert-muqova',
    { href: '/sertifikat/darslik/' + d.sinf, 'aria-label': d.nom },
    h('span.sert-muqova__kitob', h('span.sert-muqova__sinf', String(d.sinf)), h('span.sert-muqova__yozuv', '-sinf'), h('span.sert-muqova__fan', 'DHA')),
    h('span.sert-muqova__matn', h('strong', d.sinf + '-sinf'), h('span.kichik', 'Davlat va huquq asoslari'), h('span.kichik', son(d.darslar.length) + ' ta dars')),
  );
}

/** P42 + P62 (12.12): Kabinet › Natijalar › Sertifikat — natija bandlari, haftalik o'sish grafigi, zaif qonunlar. */
export async function sertNatijaBlok() {
  const r = await sertUy();
  if (r.err && r.err !== 'auth') return xato(r.err);
  const Q = r.qonunlar || [];
  const urinilgan = Q.filter(q => q.best != null);
  const ortacha = urinilgan.length ? Math.round(urinilgan.reduce((a, q) => a + q.best, 0) / urinilgan.length) : null;
  const zaif = [...urinilgan].sort((a, b) => a.best - b.best).slice(0, 5);
  const W = r.hafta || [];
  const bugunI = (new Date().getDay() + 6) % 7;
  const kunNom = i => HAFTA[(bugunI - 6 + i + 14) % 7];
  const grafik = W.length
    ? h(
        'div.sert-grafik',
        { role: 'img', 'aria-label': 'Oxirgi 7 kun natijalari' },
        ...W.map((d, i) =>
          h(
            'div.sert-grafik__ust',
            h('span.sert-grafik__foiz', d.p != null ? d.p + '%' : ''),
            h('span.sert-grafik__bar', { style: '--b:' + (d.p ?? 0) + '%', class: d.p == null ? 'bosh' : d.p >= 70 ? 'yaxshi' : d.p >= 50 ? 'orta' : 'past' }),
            h('span.kichik', kunNom(i)),
          ),
        ),
      )
    : null;
  return h(
    'div',
    h(
      'div.vidjetlar.vidjetlar--2',
      natijaBand('Sinov imtihoni', r.bestRasmiy != null ? r.bestRasmiy + '%' : '—', 'eng yaxshi natija'),
      natijaBand("Qonunlar o'rtachasi", ortacha != null ? ortacha + '%' : '—', son(urinilgan.length) + ' ta qonun ishlangan'),
    ),
    grafik && blok('Bu hafta', { id: 'k-sh' }, grafik),
    zaif.length
      ? blok('Zaif qonunlar', { id: 'k-sz' }, h('div.ruyxat', ...zaif.map(komp() ? zaifQator : qonunQator)))
      : bosh({ ikonka: 'grafik', nom: 'Hali natija yo‘q', matn: 'Birinchi testni ishlang — natijalar shu yerda chiqadi.', amal: tugma('Kunlik testni boshlash', { href: '/sertifikat/kunlik' }) }),
    tugma('Barcha urinishlar tarixi', { tur: 'oq', href: '/sertifikat/tarix' }),
  );
}
