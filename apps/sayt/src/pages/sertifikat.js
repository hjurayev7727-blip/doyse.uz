// Sertifikat (M14; 12.12 Sultan): tepada imtihongacha kunlik yo'l, ostida tablar: Darsliklar · Qonunlar · Testlar · Natija.
// Reja (Testlar takrori), chempionat va reyting olib tashlandi. Darsliklar (94 dars) va 40 qonun — mavjud Notes (sert.note) va
// eski mini app katalogi (data/sert-notes.json); yangi matn yozilmaydi.
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, sertUy, imtihongacha, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, xato, kirishKerak, progress, tugma, bosh, bolimBosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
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
  { id: 'natija', nom: 'Natija' },
];
const TAB_ID = new Set(TABLAR.map(t => t.id).filter(Boolean));
const HAFTA = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
/** 4 darslik (eski mini app Notes katalogi: 8-sinf 19, 9-sinf 25, 10-sinf 26, 11-sinf 24 dars). */
export const DARSLIKLAR = NOTES.slice(0, 4).map(g => ({ sinf: parseInt(g.t, 10), nom: g.t + ' «Huquq» darsligi', darslar: g.l }));
export const QONUN_NOTES = NOTES[4]?.l || [];
export { GIPER };

export default async function sertifikat({ p }) {
  songgiQosh({ nom: 'Sertifikat', url: '/sertifikat', ikonka: 'sertifikat' });
  if (p.bolim === 'qonun') return (await import('./sert-material.js')).default({ tur: 'qonun' });
  if (p.bolim && !TAB_ID.has(p.bolim) && p.bolim !== 'natijalar') return (await import('./sert-xizmat.js')).default({ id: p.bolim });
  const tab = p.bolim === 'natijalar' ? 'natija' : p.bolim || '';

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

  const yol = kunlikYol({ kun, oraliq, zaif });
  const tabNav = h(
    'nav.ichki-tab',
    { id: 'sert-tab', 'aria-label': 'Sertifikat bo‘limlari' },
    ...TABLAR.map(t => h('a', { href: '/sertifikat' + (t.id ? '/' + t.id : ''), class: t.id === tab ? 'faol' : '', 'aria-current': t.id === tab ? 'page' : null }, t.nom)),
  );

  let ichi;
  if (tab === '') {
    // Darsliklar (12.12, Sultan: «4 muqova, keyin darslar ro'yxati») — 8–11-sinf, har darsda konspekt va 10 savollik mashq
    ichi = h(
      'div.sahifa',
      blok(
        'Maktab darsliklari',
        { id: 's-d', izoh: '8–11-sinf «Huquq» darsliklari: har darsda konspekt va shu dars bo‘yicha mashq' },
        h('div.sert-darslik', ...DARSLIKLAR.map(darslikMuqova)),
      ),
      blok(
        'GIPER dasturi',
        { id: 's-g', izoh: 'Imtihonga ' + GIPER.length + ' kunlik tayyorlov: har kuni bitta material' },
        h('div.ruyxat', qator({ url: '/sertifikat/giper', nom: 'GIPER dasturi · ' + GIPER.length + ' kun', izoh: '1-kun bepul namuna', ikonka: 'kalendar', rang: '#C99400' })),
      ),
    );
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
          { id: 's-q', izoh: 'Har qonunda: konspekt, test, o‘yin va rasmiy matn (lex.uz)' },
          h('label.sert-izla', ikon('qidiruv', { o: 20 }), h('input', { type: 'search', placeholder: 'Qonun nomini yozing', 'aria-label': 'Qonun qidirish', oninput: e => chiz(e.target.value.trim()) })),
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
      qRuyxat.replaceChildren(...(L.length ? L.map(q => qonunQator(q, 0, true)) : [h('p.kichik', 'Bunday qonun topilmadi.')]));
    };
    qChiz('');
    ichi = h(
      'div.sahifa',
      blok(
        'Imtihon formatidagi testlar',
        { id: 's-t', izoh: 'Rasmiy format, kunlik test va xatolar ustida ishlash' },
        h('div.ruyxat', ...['sinov', 'kunlik', 'aqlli'].map(id => SERT_XIZMAT.find(x => x.id === id)).map(x => qator({ url: '/sertifikat/' + x.id, nom: x.nom, izoh: x.izoh, ikonka: x.ikonka, rang: '#C99400', vaqt: x.vaqt }))),
      ),
      blok(
        'Darslik testlari',
        { id: 's-td', izoh: '8–11-sinf darsliklari: har dars bo‘yicha 10 savollik mashq' },
        h('div.ruyxat', ...DARSLIKLAR.map(d => qator({ url: '/sertifikat/darslik/' + d.sinf, nom: d.sinf + '-sinf darsligi testlari', izoh: son(d.darslar.length) + ' ta dars, har birida mashq', ikonka: 'fanlar', rang: '#C99400' }))),
      ),
      Q.length
        ? blok(
            'Qonunchilik testlari',
            { id: 's-tq', izoh: Q.length + ' ta qonun: har biri bo‘yicha test' },
            h('label.sert-izla', ikon('qidiruv', { o: 20 }), h('input', { type: 'search', placeholder: 'Qonun nomini yozing', 'aria-label': 'Qonun testini qidirish', oninput: e => qChiz(e.target.value.trim()) })),
            qRuyxat,
          )
        : blok('Qonunchilik testlari', { id: 's-tq' }, kirganmi() ? bosh({ ikonka: 'sertifikat', nom: 'Qonunlar yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." }) : kirishKerak("Qonunlar bo'yicha testlar")),
    );
  } else {
    const tartib = [...urinilgan].sort((a, b) => a.best - b.best);
    ichi = h(
      'div.sahifa',
      h(
        'div.vidjetlar.vidjetlar--3',
        natijaBand('Sinov imtihoni', r.bestRasmiy != null ? r.bestRasmiy + '%' : '—', 'eng yaxshi natija'),
        natijaBand("Qonunlar o'rtachasi", ortacha != null ? ortacha + '%' : '—', son(urinilgan.length) + ' ta qonun ishlangan'),
        natijaBand('Taxminiy natija', oraliq ? oraliq.join('–') + '%' : '—', 'imtihonda kutilgan oraliq'),
      ),
      tartib.length
        ? blok('Qonunlar bo‘yicha', { id: 's-n', izoh: 'Eng zaifidan boshlab — shu tartibda takrorlang' }, h('div.ruyxat', ...tartib.map(qonunQator)))
        : bosh({ ikonka: 'grafik', nom: 'Hali natija yo‘q', matn: 'Birinchi testni ishlang — natijalar shu yerda chiqadi.', amal: tugma('Kunlik testni boshlash', { href: '/sertifikat/kunlik' }) }),
      tugma('Barcha urinishlar tarixi', { tur: 'oq', href: '/sertifikat/tarix' }),
    );
  }

  return {
    title: 'Huquq milliy sertifikati',
    desc: "Huquq milliy sertifikati imtihoniga tayyorlov: kunlik yo'l, 40 ta qonun bo'yicha testlar, sinov imtihoni va natijalar.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Sertifikat',
        izoh: 'Huquq milliy sertifikatiga tayyorlov',
        rasm: '/rasm/kampus/imtihon.webp',
        qidiruv: 'Qonun yoki modda qidiring',
        vidjet: kun != null ? { nom: 'Imtihongacha', qiymat: son(kun) + ' kun' } : null,
        kartalar: SERT_KARTA,
      }),
      yol,
      !kirganmi() && kirishKerak('Natijalarni saqlash va testlarni ishlash'),
      kitoblarBlok({ izoh: '2 ta qonunchilik kitobi va DHA qo‘llanmasi' }),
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
  return h(
    'section.sert-yol',
    { 'aria-labelledby': 's-yol' },
    h(
      'div.sert-yol__chap',
      h('span.sert-yol__kun', kun != null ? son(kun) : '—', h('small', kun != null ? ' kun qoldi' : ' sana e‘lon qilinmagan')),
      h('h2.h3', { id: 's-yol' }, bugunTayyor ? 'Bugungi qadam bajarildi' : 'Bugungi qadam'),
      h('p.sert-yol__qadam', bugunTayyor ? 'Ertaga yangi savollar. Xohlasangiz, zaif qonun bo‘yicha mashq qiling.' : zaif ? `Kunlik test, keyin «${zaif.nom}» bo'yicha mashq` : 'Kunlik testni ishlang'),
      h('div.qator-amal', tugma(bugunTayyor ? 'Yana mashq' : 'Kunlik testni boshlash', { href: bugunTayyor && zaif ? '/sertifikat/qonun?id=' + encodeURIComponent(zaif.id) : '/sertifikat/kunlik', ikonka: 'strelka' })),
    ),
    h(
      'div.sert-yol__ong',
      h('ol.hafta', { 'aria-label': 'Shu hafta' }, ...kunlar),
      h('div.sert-yol__taxmin', h('span.kichik', 'Taxminiy natija'), h('strong', oraliq ? oraliq.join('–') + '%' : '—'), h('span.kichik', oraliq ? 'testlaringiz asosida' : 'birinchi testdan keyin chiqadi')),
    ),
  );
}

function natijaBand(nom, qiymat, izoh) {
  return h('div.sert-natija__band', h('span.kichik', nom), h('strong.sert-natija__son', qiymat), h('span.kichik', izoh));
}

function qonunQator(q, _i, test = false) {
  return h(
    'a.qator.qonun',
    { href: (test === true ? '/imtihon/qonun?id=' : '/sertifikat/qonun?id=') + encodeURIComponent(q.id) },
    h('span.qonun__n', String(q.n)),
    h(
      'span.qator__matn',
      h('span.qator__nom', q.nom),
      h('span.qator__meta', h('span', son((q.soni?.y1 || 0) + (q.soni?.y2 || 0)) + ' ta savol'), q.best != null ? h('span', 'eng yaxshi: ' + q.best + '%') : h('span', 'hali ishlanmagan')),
      q.best != null && progress(q.best, 100, { nom: q.nom + ' natijasi' }),
    ),
    ikon('ong', { o: 18, sinf: 'qator__strelka' }),
  );
}

function darslikMuqova(d) {
  return h(
    'a.sert-muqova',
    { href: '/sertifikat/darslik/' + d.sinf, 'aria-label': d.nom },
    h('span.sert-muqova__kitob', h('span.sert-muqova__sinf', String(d.sinf)), h('span.sert-muqova__yozuv', '-sinf'), h('span.sert-muqova__fan', 'Huquq')),
    h('span.sert-muqova__matn', h('strong', d.sinf + '-sinf darsligi'), h('span.kichik', son(d.darslar.length) + ' ta dars')),
  );
}
