// Sertifikat testi oldidan qisqa tanishtiruv (M7, N9). «Boshlash» — mavjud A+ test dvigateli, to'liq ekranda (K7, N4).
import './imtihon.css';
import { kunlikMaqsad } from '../core/maqsad.js';
import { sertUy } from '../core/malumot.js';
import { h, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, kirishUrl, bosh, xato, tugma, qator } from '../ui/komponent.js';
import { xizmatSahifa } from '../ui/xizmat.js';
import { ikon } from '../ui/ikon.js';
import { SERT_XIZMAT } from './sertifikat.js';

const MATN = {
  kunlik: 'Har kuni 10 ta savol: avval zaif qonunlaringizdan, keyin takrorlash.',
  sinov: "Haqiqiy imtihon formatidagi variant: savollar soni, vaqt va baholash imtihondagidek. Yakunida ball, foiz va har savol bo'yicha izoh.",
  aqlli: "Xato qilgan savollaringiz qayta chiqadi — to'g'ri topguningizcha.",
  chempionat: "Har yakshanba umumiy musobaqa: bir xil savollar, bir xil vaqt. Eng yaxshi natijalarga coin va nishon beriladi.",
  natijalar: "Barcha urinishlaringiz: sana, ball, foiz va qaysi qonunda qancha xato qilganingiz.",
  qonun: "Tanlangan qonun bo'yicha test: 30 ta savol, har biriga izoh va qonun moddasi.",
};

const SAVOL = { kunlik: 10, sinov: null, aqlli: 15, chempionat: 20, qonun: 30 };

export default async function sertXizmat({ id }) {
  if (id === 'tarix' || id === 'natijalar') return natijalar();
  if (id === 'sinov') return variantlar(); // 18.12 (Sultan): oraliq matn sahifa o'rniga — darhol 40 ta variant
  const x = SERT_XIZMAT.find(s => s.id === id);
  const qid = new URLSearchParams(location.search).get('id');
  const r = id === 'qonun' || id === 'sinov' || id === 'aqlli' ? await sertUy().catch(() => ({})) : {};
  const qonun = id === 'qonun' ? (r.qonunlar || []).find(q => q.id === qid) : null;
  if (!x && !qonun) return (await import('./topilmadi.js')).default();
  const zaif = id === 'aqlli' && r.qonunlar ? r.qonunlar.filter(q => q.best != null && q.best < 70).length : null;
  const nom = qonun ? qonun.nom + ': test' : x.nom;
  const natija = id === 'sinov' ? r.bestRasmiy : qonun?.best;
  return {
    title: nom,
    node: xizmatSahifa({
      yol: [{ nom: 'Sertifikat', url: '/sertifikat' }, { nom }],
      nom,
      tavsif: id === 'aqlli' && zaif != null ? (zaif ? '🎯 ' + zaif + ' ta zaif qonun topildi. ' : '🎉 Zaif qonun yo‘q — ') + MATN[id] : MATN[id] || x?.izoh,
      ikonka: x?.ikonka || 'sertifikat',
      vaqt: x?.vaqt || '30 daqiqa',
      savollar: SAVOL[id],
      natija: natija != null ? natija + '%' : null,
      boshlash: { kunlik: '/mashq/bugun', aqlli: '/mashq/aqlli?bank=sert' }[id] || '/imtihon/' + id + location.search,
      bajarildi: id === 'kunlik' && S.uy?.dt?.n > 0 && S.uy.dt.answered >= S.uy.dt.n ? { izoh: S.uy.dt.answered + ' / ' + S.uy.dt.n + ' savol', korish: '/mashq/bugun' } : null,
      tepada: id === 'kunlik' ? seriyaBlok(id, r) : null,
      qoshimcha: id === 'sinov' ? seriyaBlok(id, r) : null,
      // P60 (12.12): «Qanday ishlaydi» tepadagi tavsifni takrorlardi — olib tashlandi
      bloklar: [],
    }),
  };
}

// 17.12 (Sultan karta): boshlash sahifasi bo'sh ko'rinmasin — kechagi natija va seriya halqasi
function seriyaBlok(id, r) {
  const seriya = S.uy?.streak?.streak ?? S.seriya ?? 0;
  const bugun = S.uy?.dt?.answered || 0;
  const jami = kunlikMaqsad(); // 17.12 (karta 3/13): talabaning o'z kunlik maqsadi
  let kecha = null;
  try {
    const o = JSON.parse(localStorage.getItem('dy_dt_oxirgi') || 'null');
    const k = new Date(Date.now() - 864e5).toDateString();
    if (o && o.n) kecha = { yorliq: o.d === k ? 'Kecha' : o.d === new Date().toDateString() ? 'Bugun' : 'Oxirgi marta', matn: o.ok + ' / ' + o.n + ' to‘g‘ri' };
  } catch {}
  if (id === 'sinov' && r?.bestRasmiy != null) kecha = { yorliq: 'Eng yaxshi sinov', matn: r.bestRasmiy + '%' };
  const p = id === 'kunlik' ? Math.min(1, bugun / jami) : Math.min(1, seriya / 7);
  return h(
    'section.karta.xs-seriya',
    h(
      'div.xs-seriya__halqa',
      { style: '--p:' + Math.round(p * 100) },
      h('strong', String(seriya)),
      h('small', 'kun'),
    ),
    h(
      'div.xs-seriya__matn',
      h('strong', seriya > 0 ? seriya + ' kunlik seriya' : 'Seriyani bugun boshlang'),
      h('span', id === 'kunlik' ? 'Bugun: ' + bugun + ' / ' + jami + ' savol' : 'Har kuni kunlik test — seriya o‘sadi'),
      kecha ? h('span.xs-seriya__kecha', kecha.yorliq + ': ', h('b', kecha.matn)) : h('span.xs-seriya__kecha', 'Birinchi natijangiz shu yerda chiqadi'),
    ),
  );
}

// Natijalarim (eski #/milliy tarixi o'rniga): sert.my — oxirgi 20 urinish
async function natijalar() {
  const yol = [{ nom: 'Sertifikat', url: '/sertifikat' }, { nom: 'Natijalarim' }];
  const bosqich = (...ichi) => ({ title: 'Natijalarim', node: h('div.sahifa', sarlavha({ yol, nom: 'Natijalarim' }), ...ichi) });
  if (!kirganmi()) return bosqich(kirishKerak("Natijalarni ko'rish"));
  const r = await api('sert.my', { token: S.token });
  if (r.err) return bosqich(xato(r.err, () => location.reload()));
  const L = r.list || [];
  if (!L.length) return bosqich(bosh({ ikonka: 'grafik', nom: "Hali urinish yo'q", matn: 'Birinchi testni topshiring — natijalar shu yerda chiqadi.', amal: tugma('Sinov imtihoni', { href: '/sertifikat/sinov' }) }));
  const ort = Math.round(L.reduce((a, x) => a + (x.jami ? (x.togri * 100) / x.jami : 0), 0) / L.length);
  const eng = Math.max(...L.map(x => (x.jami ? Math.round((x.togri * 100) / x.jami) : 0)));
  return bosqich(
    h('ul.imt-ball__tur.natija-stat', h('li', h('span', 'Urinishlar'), h('strong', String(L.length))), h('li', h('span', "O'rtacha"), h('strong', ort + '%')), h('li', h('span', 'Eng yaxshi'), h('strong', eng + '%'))),
    h(
      'div.ruyxat',
      L.map(x => {
        const f = x.jami ? Math.round((x.togri * 100) / x.jami) : 0;
        const vr = x.tur === 'rasmiy' && String(x.qonun || '').startsWith('v:');
        const nom = vr ? x.qonun.slice(2) + '-variant' : x.tur === 'rasmiy' ? (x.qonun ? 'Chempionat' : 'Rasmiy formatdagi sinov') : x.nom || 'Qonun testi';
        return qator({ url: x.tur === 'rasmiy' && (!x.qonun || vr) ? '/sertifikat/sinov' : x.qonun && x.tur !== 'rasmiy' ? '/sertifikat/qonun?id=' + x.qonun : '/sertifikat', nom, ikonka: x.tur === 'rasmiy' ? 'sertifikat' : 'maqola', izoh: sana(x.ts) + ' · ' + f + '% · ' + x.togri + ' / ' + x.jami });
      }),
    ),
  );
}

/** 18.12 (Sultan): imtihon formati — 40 ta variant ro'yxati. Ishlangani to'q ko'k + natija, keyingisi sariq.*/
async function variantlar() {
  const r = await sertUy().catch(() => ({}));
  const V = r.variantlar || {};
  const jami = r.rasmiy?.variant || 40;
  const n = (r.rasmiy?.y1 || 32) + (r.rasmiy?.y2 || 3) + (r.rasmiy?.o || 10);
  const daq = Math.round((r.rasmiy?.vaqt || 5400) / 60);
  const ishlangan = Object.keys(V).length;
  let keyingi = 0;
  for (let i = 1; i <= jami; i++) if (V[i] == null) { keyingi = i; break; }
  const url = v => (kirganmi() ? '/imtihon/sinov?v=' + v : kirishUrl('/imtihon/sinov?v=' + v));
  // 18.12 (Sultan karta): ro'yxat — har qatorda «N-variant · 45 savol · 90 daqiqa · natija»
  const qator_ = i => {
    const p = V[i];
    return h(
      'a.iv-q',
      { href: url(i), class: p != null ? 'iv-q--bor' : i === keyingi ? 'iv-q--keyingi' : '', 'aria-label': i + '-variant' + (p != null ? ', natija ' + p + '%' : '') },
      h('span.iv-q__n', String(i)),
      h('span.iv-q__m', h('strong', i + '-variant'), h('small', n + ' savol · ' + daq + ' daqiqa')),
      p != null ? h('b.iv-q__p', p + '%') : i === keyingi ? h('span.iv-q__k', 'Boshlash', ikon('strelka', { o: 16 })) : h('span.iv-q__o', ikon('strelka', { o: 18 })),
    );
  };
  return {
    title: 'Imtihon formati: 40 variant',
    node: h(
      'div.sahifa.iv',
      sarlavha({ yol: [{ nom: 'Sertifikat', url: '/sertifikat' }], nom: 'Imtihon formati' }),
      h(
        'header.iv-bosh',
        // 19.12 (Sultan): karta tartibli — 3 ta teng ustun (raqam + yozuv), progress chizig'i, ikki teng tugma
        h('div.iv-bosh__stat', h('div', h('b', String(n)), h('small', 'savol')), h('div', h('b', String(daq)), h('small', 'daqiqa')), h('div', h('b', ishlangan + '/' + jami), h('small', 'ishlandi'))),
        h('div.iv-bosh__chiziq', { 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.round((ishlangan / jami) * 100) + '%' })),
        h('div.iv-bosh__amal', keyingi ? tugma(keyingi + '-variant', { href: url(keyingi), ikonka: 'strelka' }) : null, tugma('Tasodifiy', { href: kirganmi() ? '/imtihon/sinov' : kirishUrl('/imtihon/sinov'), tur: 'oq' })),
      ),
      h('nav.iv-ruyxat', { 'aria-label': 'Variantlar' }, ...Array.from({ length: jami }, (_, k) => qator_(k + 1))),
      !kirganmi() && kirishKerak('Variantlarni ishlash va natijani saqlash'),
    ),
  };
}
