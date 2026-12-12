// Sertifikat (M14): tepada imtihongacha kunlik yo'l (bugungi qadam, hafta yo'li, taxminiy natija oralig'i),
// ostida tablar: Darsliklar · Qonunlar · Testlar · Natija (T1, 11.12). Darsliklar/qonunlar — public/sert/notes.json
// (eski mini app), konspekt — sert.note, mavzu testi — web.aplus mashq.start, natijalar — sert.home / mashq.home.
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, sertUy, imtihongacha, songgiQosh, sertKutubxona, sertMashq, mashqHolat } from '../core/malumot.js';
import { api } from '../core/api.js';
import { bor } from '../core/router.js';
import { blok, qator, xato, kirishKerak, progress, tugma, bosh, bolimBosh, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import './sertifikat.css';

const BOLIM = { 1: 'Davlat va huquq nazariyasi', 2: 'Konstitutsiyaviy huquq asoslari', 3: 'Huquq sohalari' };

export const SERT_XIZMAT = [
  { id: 'kunlik', nom: 'Kunlik test', izoh: "Har kuni 10 ta savol — seriyangiz o'sadi", ikonka: 'kalendar', vaqt: '10 daqiqa' },
  { id: 'aqlli', nom: 'Xatolar ustida ishlash', izoh: 'Zaif qonunlaringiz bo‘yicha savollar', ikonka: 'ai', vaqt: '15 daqiqa' },
  { id: 'sinov', nom: 'Sinov imtihoni', izoh: 'Rasmiy formatda, vaqt bilan', ikonka: 'sertifikat', vaqt: '3 soat' },
  { id: 'natijalar', nom: 'Natijalarim', izoh: 'Urinishlar tarixi va o‘sish', ikonka: 'grafik' },
];

/** 4 ta maktab darsligi (notes.json tartibida) — muqova va qisqa nom. */
export const DARSLIK = [
  { sinf: 8, nom: '8-sinf darsligi', izoh: 'Shaxs, jamiyat, davlat va huquq asoslari', rasm: '/rasm/muqova/kh.webp' },
  { sinf: 9, nom: '9-sinf darsligi', izoh: 'Konstitutsiya, inson huquqlari, fuqarolik', rasm: '/rasm/muqova/dht.webp' },
  { sinf: 10, nom: '10-sinf darsligi', izoh: 'Davlat va huquq nazariyasi, huquq sohalari', rasm: '/rasm/muqova/dhn.webp' },
  { sinf: 11, nom: '11-sinf darsligi', izoh: 'Fuqarolik, mehnat, oila, jinoyat huquqi', rasm: '/rasm/muqova/fh.webp' },
];

/** my.gov soha sahifasi: tepadagi rasmli kartalar = kutubxona (darsliklar va qonunlar). Testlar faqat «Testlar» tabida. */
const SERT_KARTA = [
  ...DARSLIK.map(d => ({ nom: d.nom, url: '/sertifikat?sinf=' + d.sinf, rasm: d.rasm })),
  { nom: '40 ta qonun', url: '/sertifikat/qonunlar', rasm: '/rasm/kampus/kutubxona.webp' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', rasm: '/rasm/kampus/imtihon.webp' },
];

const TABLAR = [
  { id: '', nom: 'Darsliklar' },
  { id: 'qonunlar', nom: 'Qonunlar' },
  { id: 'testlar', nom: 'Testlar' },
  { id: 'natija', nom: 'Natija' },
];
const TAB_ID = new Set(TABLAR.map(t => t.id).filter(Boolean));
const HAFTA = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const OLTIN = '#C99400';

export default async function sertifikat({ p, query }) {
  songgiQosh({ nom: 'Sertifikat', url: '/sertifikat', ikonka: 'sertifikat' });
  if (p.bolim === 'darsliklar') p.bolim = '';
  if (p.bolim && !TAB_ID.has(p.bolim) && p.bolim !== 'natijalar') return (await import('./sert-xizmat.js')).default({ id: p.bolim });
  const tab = p.bolim === 'natijalar' ? 'natija' : p.bolim || '';
  const sinf = Number(query?.get('sinf')) || null;

  const [st, r, kt, mq] = await Promise.all([statistika(), sertUy(), sertKutubxona(), sertMashq()]);
  if (r.err && r.err !== 'auth') return xato(r.err, () => location.reload());
  const kun = imtihongacha(st.exam);
  const Q = r.qonunlar || [];
  const QM = new Map(Q.map(q => [q.id, q]));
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
  let izla = null;
  if (tab === '') {
    ichi = kt.err ? xato(kt.err, () => location.reload()) : darsliklar(kt.darslik, mq.map, sinf);
  } else if (tab === 'qonunlar') {
    if (kt.err) ichi = xato(kt.err, () => location.reload());
    else {
      const ruyxat = h('div.ruyxat');
      const soni = h('p.blok__izoh');
      const chiz = (s = '') => {
        const k = s.toLowerCase();
        const L = kt.qonun.filter(x => !k || x.t.toLowerCase().includes(k));
        soni.textContent = L.length === kt.qonun.length ? `Imtihon dasturidagi ${kt.qonun.length} ta qonun. Har birida konspekt, test va lex.uz matni.` : `${L.length} ta topildi`;
        ruyxat.replaceChildren(...(L.length ? L.map(x => qonunQator(x, QM.get(x.m), mq.map.get(x.s))) : [bosh({ ikonka: 'qidiruv', nom: 'Hech narsa topilmadi', matn: 'Boshqa so‘z bilan qidiring.' })]));
      };
      chiz();
      izla = chiz;
      ichi = h('section.blok', { 'aria-labelledby': 's-q' }, h('div.blok__bosh', h('div', h('h2.h2', { id: 's-q' }, 'Qonunchilik hujjatlari'), soni)), ruyxat);
    }
  } else if (tab === 'testlar') {
    ichi = h(
      'div.sahifa',
      blok(
        'Testlar',
        { id: 's-t', izoh: 'Har biri avval qisqa tanishtiruv, keyin test' },
        h('div.ruyxat', ...SERT_XIZMAT.filter(x => x.id !== 'natijalar').map(x => qator({ url: '/sertifikat/' + x.id, nom: x.nom, izoh: x.izoh, ikonka: x.ikonka, rang: OLTIN, vaqt: x.vaqt })), qator({ url: '/sertifikat/giper', nom: 'GIPER dasturi', izoh: '28 kunlik tayyorlov: har kuni material va savollar', ikonka: 'kalendar', rang: OLTIN, vaqt: '28 kun' })),
      ),
      h('p.kichik', 'Bitta qonun yoki darslik mavzusi bo‘yicha test — «Qonunlar» va «Darsliklar» tablarida, har qatorning o‘zida.'),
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
        ? blok('Qonunlar bo‘yicha', { id: 's-n', izoh: 'Eng zaifidan boshlab — shu tartibda takrorlang' }, h('div.ruyxat', ...tartib.map(q => qonunQator({ m: q.id, t: q.nom }, q, null)))))
        : bosh({ ikonka: 'grafik', nom: 'Hali natija yo‘q', matn: 'Birinchi testni ishlang — natijalar shu yerda chiqadi.', amal: tugma('Kunlik testni boshlash', { href: '/sertifikat/kunlik' }) }),
      tugma('Barcha urinishlar tarixi', { tur: 'oq', href: '/sertifikat/tarix' }),
    );
  }

  return {
    title: 'Huquq milliy sertifikati',
    desc: "Huquq milliy sertifikati imtihoniga tayyorlov: 8–11-sinf darsliklari, 40 ta qonun konspekti va testlari, sinov imtihoni va natijalar.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Sertifikat',
        izoh: 'Huquq milliy sertifikatiga tayyorlov',
        rasm: '/rasm/kampus/imtihon.webp',
        qidiruv: tab === 'qonunlar' ? 'Qonun nomini yozing' : 'Qonun yoki modda qidiring',
        izla,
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

/** Darsliklar tabi: 4 ta darslik ro'yxati yoki tanlangan sinfning darslari (O'qish + Test). */
function darsliklar(D, M, sinf) {
  const i = DARSLIK.findIndex(d => d.sinf === sinf);
  if (i < 0) {
    return blok(
      'Maktab darsliklari',
      { id: 's-d', izoh: 'Imtihon savollarining asosi — 8–11-sinf «Davlat va huquq asoslari» darsliklari' },
      h(
        'div.ruyxat',
        ...DARSLIK.map((d, j) => {
          const L = D[j]?.l || [];
          const tayyor = L.filter(x => mashqHolat(M.get(x.s)).tayyor).length;
          return h(
            'a.qator',
            { href: '/sertifikat?sinf=' + d.sinf },
            h('img.qator__rasm', { src: d.rasm, alt: '', loading: 'lazy', width: 48, height: 48 }),
            h('span.qator__matn', h('span.qator__nom', d.nom), h('span.qator__meta', h('span', son(L.length) + ' ta dars'), h('span', tayyor ? son(tayyor) + ' tasi o‘zlashtirildi' : d.izoh)), tayyor > 0 && progress(tayyor, L.length, { nom: d.nom + ' o‘zlashtirish' })),
            ikon('ong', { o: 18, sinf: 'qator__strelka' }),
          );
        }),
      ),
    );
  }
  const d = DARSLIK[i];
  const L = D[i]?.l || [];
  return h(
    'section.blok',
    { 'aria-labelledby': 's-d' },
    h('div.blok__bosh', h('div', h('h2.h2', { id: 's-d' }, d.nom), h('p.blok__izoh', son(L.length) + ' ta dars. Avval o‘qing, keyin test bilan mustahkamlang.')), h('a.havola-strelka', { href: '/sertifikat' }, ikon('chap', { o: 16 }), 'Barcha darsliklar')),
    h('div.ruyxat', ...L.map(x => darsQator(x, M.get(x.s)))),
  );
}

/** Dars/qonun qatori: nom (bosilsa konspekt) + o'ngda «Test» tugmasi. */
function darsQator(x, t, { n, meta = [] } = {}) {
  const { foiz, tayyor } = mashqHolat(t);
  return h(
    'div.qator.qator--amal',
    h(
      'a.qator__asosiy',
      { href: '/sertifikat/material/' + x.m },
      n != null ? h('span.qonun__n', String(n)) : h('span.qator__ikon', { style: { '--r': OLTIN } }, ikon(tayyor ? 'tasdiq' : 'maqola', { o: 22 })),
      h(
        'span.qator__matn',
        h('span.qator__nom', x.t),
        h('span.qator__meta', ...meta, h('span', foiz != null ? `mashq: ${foiz}% (${son(t.answered)} javob)` : 'O‘qish · konspekt')),
        foiz != null && progress(foiz, 100, { nom: x.t + ' natijasi' }),
      ),
    ),
    x.s && tugma('Test', { tur: 'oq', kichik: true, onclick: e => mashqBoshla(x.s, e.currentTarget) }),
  );
}

function qonunQator(x, q, t) {
  const n = Number(String(x.s || '').replace('hujjat-', '')) || q?.n;
  const meta = [q && h('span', son((q.soni?.y1 || 0) + (q.soni?.y2 || 0)) + ' ta savol'), q?.best != null && h('span', 'test: ' + q.best + '%')].filter(Boolean);
  return darsQator(x, t, { n, meta });
}

/** A+ mashq (mavzu bo'yicha test) — mavjud A+ pleyerida (/dars/urinish/:id). */
export async function mashqBoshla(slug, btn) {
  if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent(location.pathname + location.search));
  if (btn) btn.disabled = true;
  const r = await api('web.aplus', { token: S.token, x: 'mashq.start', slug }).catch(() => null);
  if (btn) btn.disabled = false;
  if (r?.id) return bor('/dars/urinish/' + r.id);
  xabarnoma(r?.reason === 'limit' || r?.err === 'limit' ? 'Bugungi bepul limit tugadi. Premium bilan cheksiz.' : 'Test ochilmadi. Birozdan keyin qayta urinib ko‘ring.');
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
