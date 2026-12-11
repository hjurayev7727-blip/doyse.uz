// Sertifikat (M14): tepada imtihongacha kunlik yo'l (bugungi qadam, hafta yo'li, taxminiy natija oralig'i),
// ostida tablar: Reja · Qonunlar · Testlar · Natija. Ma'lumotlar — mavjud sert.home / v33.home / stats.
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, sertUy, imtihongacha, songgiQosh } from '../core/malumot.js';
import { sarlavha, blok, qator, xato, kirishKerak, progress, tugma, bosh, bolimBosh } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import './sertifikat.css';

const BOLIM = { 1: 'Davlat va huquq nazariyasi', 2: 'Konstitutsiyaviy huquq asoslari', 3: 'Huquq sohalari' };

export const SERT_XIZMAT = [
  { id: 'kunlik', nom: 'Kunlik test', izoh: "Har kuni 10 ta savol — seriyangiz o'sadi", ikonka: 'kalendar', vaqt: '10 daqiqa' },
  { id: 'sinov', nom: 'Sinov imtihoni', izoh: 'Rasmiy formatda, vaqt bilan', ikonka: 'sertifikat', vaqt: '3 soat' },
  { id: 'aqlli', nom: 'Xatolar ustida ishlash', izoh: 'Zaif qonunlaringiz bo‘yicha savollar', ikonka: 'ai', vaqt: '15 daqiqa' },
  { id: 'chempionat', nom: 'Yakshanba chempionati', izoh: 'Haftalik musobaqa, g‘oliblarga coin', ikonka: 'kubok', vaqt: '30 daqiqa' },
  { id: 'natijalar', nom: 'Natijalarim', izoh: 'Urinishlar tarixi va o‘sish', ikonka: 'grafik' },
];

/** my.gov soha sahifasi: tepadagi rasmli kartalar. */
const SERT_KARTA = [
  { nom: 'Kunlik test', url: '/sertifikat/kunlik', rasm: '/rasm/oyin/quiz.webp' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', rasm: '/rasm/muqova/b-aplus.webp' },
  { nom: 'Xatolar ustida ishlash', url: '/sertifikat/aqlli', rasm: '/rasm/oyin/dalil.webp' },
  { nom: 'Yakshanba chempionati', url: '/sertifikat/chempionat', rasm: '/rasm/oyin/gold.webp' },
  { nom: 'Qonunlar bo‘yicha testlar', url: '/sertifikat/qonunlar', rasm: '/rasm/muqova/kh.webp' },
  { nom: 'Natijalarim', url: '/sertifikat/natija', rasm: '/rasm/kampus/imtihon.webp' },
  { nom: 'Kodekslar minorasi', url: '/oyinlar/kodeks', rasm: '/rasm/oyin/kodeks.webp' },
  { nom: "Normani to'ldir", url: '/oyinlar/norma', rasm: '/rasm/oyin/norma.webp' },
];

const TABLAR = [
  { id: '', nom: 'Reja' },
  { id: 'qonunlar', nom: 'Qonunlar' },
  { id: 'testlar', nom: 'Testlar' },
  { id: 'natija', nom: 'Natija' },
];
const TAB_ID = new Set(TABLAR.map(t => t.id).filter(Boolean));
const HAFTA = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

export default async function sertifikat({ p }) {
  songgiQosh({ nom: 'Sertifikat', url: '/sertifikat', ikonka: 'sertifikat' });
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
    { 'aria-label': 'Sertifikat bo‘limlari' },
    ...TABLAR.map(t => h('a', { href: '/sertifikat' + (t.id ? '/' + t.id : ''), class: t.id === tab ? 'faol' : '', 'aria-current': t.id === tab ? 'page' : null }, t.nom)),
  );

  let ichi;
  if (tab === '') {
    ichi = blok(
      'Tayyorlov rejasi',
      { id: 's-r', izoh: 'Har kuni shu tartibda: kunlik test → xatolar ustida ishlash → haftada bir sinov' },
      h('div.ruyxat', ...SERT_XIZMAT.filter(x => x.id !== 'natijalar').map(x => qator({ url: '/sertifikat/' + x.id, nom: x.nom, izoh: x.izoh, ikonka: x.ikonka, rang: '#C99400', vaqt: x.vaqt }))),
    );
  } else if (tab === 'qonunlar') {
    const bolimlar = new Map();
    for (const q of Q) {
      const k = BOLIM[q.bolim] || q.bolim || 'Boshqa';
      if (!bolimlar.has(k)) bolimlar.set(k, []);
      bolimlar.get(k).push(q);
    }
    ichi = Q.length
      ? h('div.sahifa', ...[...bolimlar].map(([nom, L], i) => blok(nom, { id: 's-b' + i, izoh: L.length + ' ta qonun' }, h('div.ruyxat', ...L.map(qonunQator)))))
      : kirganmi()
        ? bosh({ ikonka: 'sertifikat', nom: 'Qonunlar yuklanmadi', matn: "Birozdan keyin qayta urinib ko'ring." })
        : kirishKerak("Qonunlar bo'yicha testlar");
  } else if (tab === 'testlar') {
    ichi = blok(
      'Testlar',
      { id: 's-t', izoh: 'Har biri avval qisqa tanishtiruv, keyin test' },
      h('div.ruyxat', ...SERT_XIZMAT.filter(x => ['kunlik', 'sinov', 'aqlli', 'chempionat'].includes(x.id)).map(x => qator({ url: '/sertifikat/' + x.id, nom: x.nom, izoh: x.izoh, ikonka: x.ikonka, rang: '#C99400', vaqt: x.vaqt }))),
      h('p.kichik', { style: { marginTop: 'var(--s3)' } }, "Bitta qonun bo'yicha test — «Qonunlar» tabida."),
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
      tugma('Barcha urinishlar tarixi', { tur: 'oq', href: '/oyna/sert/natijalar' }),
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

function qonunQator(q) {
  return h(
    'a.qator.qonun',
    { href: '/sertifikat/qonun?id=' + encodeURIComponent(q.id) },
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
