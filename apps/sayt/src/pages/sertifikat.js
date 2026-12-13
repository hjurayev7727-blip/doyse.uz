// Sertifikat (12.12 Sultan): tepada faqat kitoblar, ostida tablar: Darsliklar · Qonunlar · Testlar · Natija. Ortiqcha matn va kartalar yo'q.
// Reja (Testlar takrori), chempionat va reyting olib tashlandi. Darsliklar (94 dars) va 40 qonun — mavjud Notes (sert.note) va
// eski mini app katalogi (data/sert-notes.json); yangi matn yozilmaydi.
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, sertUy, imtihongacha, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, xato, kirishKerak, progress, tugma, bosh, bolimBosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { bor } from '../core/router.js';
import { kitoblarBlok } from '../ui/kitoblar.js';
import './sertifikat.css';
import NOTES from '../data/sert-notes.json';
import GIPER from '../data/sert-giper.json';


export const SERT_XIZMAT = [
  { id: 'kunlik', nom: 'Kunlik test', izoh: "Har kuni 10 ta savol — seriyangiz o'sadi", ikonka: 'kalendar', vaqt: '10 daqiqa' },
  { id: 'sinov', nom: 'Sinov imtihoni', izoh: 'Rasmiy formatda, vaqt bilan', ikonka: 'sertifikat', vaqt: '3 soat' },
  { id: 'aqlli', nom: 'Xatolar ustida ishlash', izoh: 'Zaif qonunlaringiz bo‘yicha savollar', ikonka: 'ai', vaqt: '15 daqiqa' },
  // chempionat — O'yinlar > Musobaqa'da (12.12: Sertifikatdan olib tashlandi), sahifasi shu ro'yxatdan ochiladi
  { id: 'chempionat', nom: 'Yakshanba chempionati', izoh: 'Haftalik musobaqa, g‘oliblarga coin', ikonka: 'kubok', vaqt: '30 daqiqa', bolimda: false },
  { id: 'natijalar', nom: 'Natijalarim', izoh: 'Urinishlar tarixi va o‘sish', ikonka: 'grafik' },
];

/** my.gov soha sahifasi: tepadagi rasmli kartalar. */
const SERT_KARTA = [
  // 12.12 (Sultan): tepada 4 ta karta — asosiy fishka, tablarni takrorlamaydi
  { nom: 'Maktab darsliklari', url: '/sertifikat#sert-tab', rasm: '/rasm/kampus/auditoriya.webp' },
  { nom: '40 ta qonun', url: '/sertifikat/qonunlar#sert-tab', rasm: '/rasm/muqova/kh.webp' },
  { nom: 'Kitoblar', url: '/sertifikat#kitoblar', rasm: '/rasm/kampus/kutubxona.webp' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', rasm: '/rasm/muqova/b-aplus.webp' },
];

const TABLAR = [
  { id: '', nom: 'Darsliklar' },
  { id: 'qonunlar', nom: 'Qonunlar' },
  { id: 'testlar', nom: 'Testlar' },
  { id: 'kitoblar', nom: 'Kitoblar' },
];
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
  if (p.bolim && !TAB_ID.has(p.bolim)) return (await import('./sert-xizmat.js')).default({ id: p.bolim });
  const tab = p.bolim || '';

  const [st, r] = await Promise.all([statistika(), sertUy()]);
  if (r.err && r.err !== 'auth') return xato(r.err, () => location.reload());
  const kun = imtihongacha(st.exam);
  const Q = r.qonunlar || [];
  const urinilgan = Q.filter(q => q.best != null);
  const ortacha = urinilgan.length ? Math.round(urinilgan.reduce((a, q) => a + q.best, 0) / urinilgan.length) : null;
  // P7: taxminiy natija oralig'i — eng yaxshi sinov va qonunlar o'rtachasidan (±5)
  const asos = r.bestRasmiy != null && ortacha != null ? Math.round((r.bestRasmiy + ortacha) / 2) : (r.bestRasmiy ?? ortacha);
  const oraliq = asos != null ? [Math.max(0, asos - 5), Math.min(100, asos + 5)] : null;
  // Bugungi qadam: hali ishlanmagan yoki eng past natijali qonun
  const zaif = [...Q].sort((a, b) => (a.best ?? -1) - (b.best ?? -1))[0];

  const tabNav = h(
    'nav.ichki-tab',
    { id: 'sert-tab', 'aria-label': 'Sertifikat bo‘limlari' },
    ...TABLAR.map(t => h('a', { href: '/sertifikat' + (t.id ? '/' + t.id : ''), class: t.id === tab ? 'faol' : '', 'aria-current': t.id === tab ? 'page' : null }, t.nom)),
  );

  let ichi;
  if (tab === '') {
    // Darsliklar (12.12, Sultan: qora katta muqovalar emas — my.gov kabi ixcham ro'yxat) — 8–11-sinf, har darsda test
    // Z9 (aralash): 4 darslik — oq plitkalar (telefonda 2×2; qora katta muqova emas, 12:38), GIPER — qator
    ichi = blok(
      'Maktab darsliklari',
      { id: 's-d' },
      // P44 (12.12): ixcham qatorlar, kichik muqova
      // M12 (13.12): GIPER — alohida kulrang karta emas, shu ro'yxatning oddiy oq qatori
      h(
        'div.ruyxat.sert-dq',
        ...DARSLIKLAR.map(d => h('a.sert-dq__q', { href: '/sertifikat/darslik/' + d.sinf }, h('img.sert-dq__muq', { src: '/rasm/darslik/dha-' + d.sinf + '.webp', alt: '', loading: 'lazy', width: 36, height: 50 }), h('span.sert-dq__matn', h('strong', d.nom), h('span.kichik', son(d.darslar.length) + ' ta dars · har darsda test')), ikon('ong', { o: 18 }))),
        h('a.sert-dq__q', { href: '/sertifikat/giper' }, h('span.sert-dq__muq.sert-dq__ik', ikon('kalendar', { o: 20 })), h('span.sert-dq__matn', h('strong', 'GIPER dasturi'), h('span.kichik', GIPER.length + ' kunlik tayyorlov')), ikon('ong', { o: 18 })),
      ),
    );
  } else if (tab === 'kitoblar') {
    ichi = kitoblarBlok({ izoh: null });
  } else if (tab === 'qonunlar') {
    // 40 qonun — bitta ro'yxat, 1 dan 40 gacha, tepada qidiruv (12.12, Sultan)
    const ruyxat = h('div.ruyxat');
    const chiz = soz => {
      const L = Q.filter(q => !soz || q.nom.toLowerCase().includes(soz.toLowerCase()));
      ruyxat.replaceChildren(...(L.length ? L.map(qonunQator) : [h('p.kichik', 'Bunday qonun topilmadi.')]));
    };
    chiz('');
    ichi = Q.length
      ? blok(
          Q.length + ' ta qonun',
          { id: 's-q' },
          ruyxat,
        )
      : kirganmi()
        ? bosh({ ikonka: 'sertifikat', nom: 'Qonunlar yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." })
        : kirishKerak("Qonunlar bo'yicha testlar");
  } else if (tab === 'testlar') {
    // 12.12 (Sultan: «Hamma testlar: Darslik, qonunchilik, imtihon formati») — barcha testlar shu tabda, 3 guruh
    const qRuyxat = h('div.ruyxat');
    const qChiz = soz => {
      const L = Q.filter(q => !soz || q.nom.toLowerCase().includes(soz.toLowerCase()));
      qRuyxat.replaceChildren(...(L.length ? L.map(q => qonunQator(q)) : [h('p.kichik', 'Bunday qonun topilmadi.')]));
    };
    qChiz('');
    ichi = h(
      'div.sahifa',
      blok(
        'Imtihon formatidagi testlar',
        { id: 's-t' },
        h('div.ruyxat', ...['sinov', 'kunlik', 'aqlli'].map(id => SERT_XIZMAT.find(x => x.id === id)).map(x => qator({ url: '/sertifikat/' + x.id, nom: x.nom, ikonka: x.ikonka, rang: '#C99400', vaqt: x.vaqt }))),
      ),
      blok(
        'Darslik testlari',
        { id: 's-td' },
        h('div.ruyxat', ...DARSLIKLAR.map(d => qator({ url: '/sertifikat/darslik/' + d.sinf, nom: d.nom, izoh: son(d.darslar.length) + ' ta dars', ikonka: 'fanlar', rang: '#C99400' }))),
      ),
      Q.length
        ? blok(
            'Qonunchilik testlari',
            { id: 's-tq' },
            qRuyxat,
          )
        : blok('Qonunchilik testlari', { id: 's-tq' }, kirganmi() ? bosh({ ikonka: 'sertifikat', nom: 'Qonunlar yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." }) : kirishKerak("Qonunlar bo'yicha testlar")),
    );
  }

  return {
    title: 'Huquq milliy sertifikati',
    desc: "Huquq milliy sertifikati imtihoniga tayyorlov: kunlik yo'l, 40 ta qonun bo'yicha testlar, sinov imtihoni va natijalar.",
    node: h(
      'div.sahifa',
      sarlavha({ nom: 'Sertifikat' }),
      !kirganmi() && kirishKerak('Natijalarni saqlash va testlarni ishlash'),
      // Z17 (12.12): tepada imtihongacha kun + bugungi qadam + taxminiy natija; kitoblar — «Kitoblar» tabida
      kunlikYol({ kun, oraliq, zaif }),
      tabNav,
      ichi,
    ),
  };
}

/** M14 tepasi: imtihongacha kun, hafta yo'li (seriya bo'yicha), bugungi qadam, taxminiy natija. */
function kunlikYol({ kun, oraliq, zaif }) {
  const seriya = S.uy?.streak?.streak || 0;
  const dt = S.uy?.dt || {};
  const bugunTayyor = dt.n > 0 && dt.answered >= dt.n;
  const bugun = (new Date().getDay() + 6) % 7; // 0 = Dushanba
  const kunlar = HAFTA.map((nom, i) => {
    const farq = bugun - i;
    const holat = i === bugun ? (bugunTayyor ? 'tayyor' : 'bugun') : farq > 0 && farq <= seriya - (bugunTayyor ? 1 : 0) ? 'tayyor' : farq > 0 ? 'otgan' : 'kelgusi';
    return h('li.hafta__kun', { class: 'hafta__kun--' + holat, 'aria-label': `${nom}: ${{ tayyor: 'bajarildi', bugun: 'bugun', otgan: "o'tkazib yuborilgan", kelgusi: 'kelgusi' }[holat]}` }, h('span.hafta__nuqta', holat === 'tayyor' ? ikon('tasdiq', { o: 16 }) : ''), h('span', nom));
  });
  // Q19 (12.12): oq karta, 3 qism, rasmsiz; Q20: sana e'lon qilinmagan bo'lsa sanoq bloki ko'rinmaydi
  const tayyorKun = kunlar.filter(k => k.classList.contains('hafta__kun--tayyor')).length;
  return h(
    'section.sert-yol.sert-yol--3',
    { 'aria-label': 'Bugungi qadam' },
    kun != null ? h('div.sert-yol__q', h('span.kichik', 'Imtihongacha'), h('span.sert-yol__kun', son(kun), h('small', ' kun'))) : null,
    h(
      'div.sert-yol__q',
      // M8 (Sultan 13.12: «bo'sh joyni olib tashlash») — sarlavha yo'q, karta matn va tugmadan boshlanadi
      h('p.sert-yol__qadam', bugunTayyor ? 'Ertaga yangi savollar.' : zaif ? `Kunlik test, keyin «${zaif.nom}»` : 'Kunlik testni ishlang'),
      tugma(bugunTayyor ? 'Yana mashq' : 'Boshlash', { href: bugunTayyor && zaif ? '/sertifikat/qonun?id=' + encodeURIComponent(zaif.id) : '/sertifikat/kunlik', ikonka: 'strelka', kichik: true }),
    ),
    h(
      'div.sert-yol__q',
      h('span.kichik', 'Taxminiy natija'),
      h('strong.sert-yol__taxmin-son', oraliq ? oraliq.join('–') + '%' : '—'),
      // M9 (13.12): raqam nimani bildirishi yozib qo'yildi
      h('p.sert-yol__izoh', oraliq ? 'Imtihonda kutilgan ball — sinov va qonun testlaringiz bo‘yicha' : 'Birinchi testdan keyin hisoblanadi'),
      h('ol.hafta', { 'aria-label': 'Bu hafta: ' + tayyorKun + '/7 kun' }, ...kunlar),
      h('span.hafta__izoh', 'Bu hafta: ' + tayyorKun + '/7 kun'),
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
      S.premium || S.rol === 'admin'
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
function qonunQator(q) {
  const n = savolSoni(q),
    bor = n >= 5;
  return h(
    bor ? 'a.qator.qonun' : 'button.qator.qonun.qonun--yoq',
    bor ? { href: '/sertifikat/qonun?id=' + encodeURIComponent(q.id), onclick: e => (e.preventDefault(), qonunVaraq(q, n)) } : { type: 'button', onclick: () => qonunVaraq(q, n) },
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
  const asos = r.bestRasmiy != null && ortacha != null ? Math.round((r.bestRasmiy + ortacha) / 2) : (r.bestRasmiy ?? ortacha);
  const oraliq = asos != null ? [Math.max(0, asos - 5), Math.min(100, asos + 5)] : null;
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
    'div.sahifa',
    h(
      'div.vidjetlar.vidjetlar--3',
      natijaBand('Sinov imtihoni', r.bestRasmiy != null ? r.bestRasmiy + '%' : '—', 'eng yaxshi natija'),
      natijaBand("Qonunlar o'rtachasi", ortacha != null ? ortacha + '%' : '—', son(urinilgan.length) + ' ta qonun ishlangan'),
      natijaBand('Taxminiy natija', oraliq ? oraliq.join('–') + '%' : '—', 'imtihonda kutilgan oraliq'),
    ),
    grafik && blok('Bu hafta', { id: 'k-sh' }, grafik),
    zaif.length
      ? blok('Zaif qonunlar', { id: 'k-sz' }, h('div.ruyxat', ...zaif.map(qonunQator)))
      : bosh({ ikonka: 'grafik', nom: 'Hali natija yo‘q', matn: 'Birinchi testni ishlang — natijalar shu yerda chiqadi.', amal: tugma('Kunlik testni boshlash', { href: '/sertifikat/kunlik' }) }),
    tugma('Barcha urinishlar tarixi', { tur: 'oq', href: '/sertifikat/tarix' }),
  );
}
