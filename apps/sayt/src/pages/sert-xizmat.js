// Sertifikat testi oldidan qisqa tanishtiruv (M7, N9). «Boshlash» — mavjud A+ test dvigateli, to'liq ekranda (K7, N4).
import './imtihon.css';
import { sertUy } from '../core/malumot.js';
import { h, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, bosh, xato, tugma, qator } from '../ui/komponent.js';
import { xizmatSahifa } from '../ui/xizmat.js';
import { SERT_XIZMAT } from './sertifikat.js';

const MATN = {
  kunlik: "Har kuni platforma siz uchun 10 ta savol tanlaydi: avval zaif qonunlaringizdan, keyin takrorlash uchun. Ketma-ket kunlar seriyangizni o'stiradi.",
  sinov: "Haqiqiy imtihon formatidagi variant: savollar soni, vaqt va baholash imtihondagidek. Yakunida ball, foiz va har savol bo'yicha izoh.",
  aqlli: "Oldingi testlarda xato qilgan savollaringiz va zaif qonunlaringiz asosida mashq. Xato qilganingiz yana chiqadi — to'g'ri topguningizcha.",
  chempionat: "Har yakshanba umumiy musobaqa: bir xil savollar, bir xil vaqt. Eng yaxshi natijalarga coin va nishon beriladi.",
  natijalar: "Barcha urinishlaringiz: sana, ball, foiz va qaysi qonunda qancha xato qilganingiz.",
  qonun: "Tanlangan qonun bo'yicha test: 30 ta savol, har biriga izoh va qonun moddasi.",
};

const CHEMPIONAT = { id: 'chempionat', nom: 'Yakshanba chempionati', izoh: 'Haftalik musobaqa, g‘oliblarga coin', ikonka: 'kubok', vaqt: '30 daqiqa' };

const SAVOL = { kunlik: 10, sinov: null, aqlli: 15, chempionat: 20, qonun: 30 };

export default async function sertXizmat({ id }) {
  if (id === 'tarix' || id === 'natijalar') return natijalar();
  // Yakshanba chempionati Sertifikat ro'yxatidan olindi (T8, 11.12) — manzili ishlaydi, ro'yxati O'yinlar → Musobaqa'da
  const x = [...SERT_XIZMAT, CHEMPIONAT].find(s => s.id === id);
  const qid = new URLSearchParams(location.search).get('id');
  const r = id === 'qonun' || id === 'sinov' ? await sertUy().catch(() => ({})) : {};
  const qonun = id === 'qonun' ? (r.qonunlar || []).find(q => q.id === qid) : null;
  if (!x && !qonun) return (await import('./topilmadi.js')).default();
  const nom = qonun ? qonun.nom + ': test' : x.nom;
  const natija = id === 'sinov' ? r.bestRasmiy : qonun?.best;
  return {
    title: nom,
    node: xizmatSahifa({
      yol: [{ nom: 'Sertifikat', url: '/sertifikat' }, { nom }],
      nom,
      tavsif: MATN[id] || x?.izoh,
      ikonka: x?.ikonka || 'sertifikat',
      vaqt: x?.vaqt || '30 daqiqa',
      savollar: SAVOL[id],
      natija: natija != null ? natija + '%' : null,
      boshlash: { kunlik: '/mashq/bugun', aqlli: '/mashq/aqlli?bank=sert' }[id] || '/imtihon/' + id + location.search,
      bloklar: [
        { nom: 'Qanday ishlaydi', ichi: MATN[id] || x?.izoh },
        { nom: 'Kimlar uchun', ichi: "Huquq milliy sertifikatiga tayyorlanayotgan abituriyentlar va talabalar uchun. Bepul tarifda kuniga cheklangan urinish, Premium va VIP'da cheklovsiz." },
      ],
    }),
  };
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
        const nom = x.tur === 'rasmiy' ? (x.qonun ? 'Chempionat' : 'Rasmiy formatdagi sinov') : x.nom || 'Qonun testi';
        return qator({ url: x.tur === 'rasmiy' && !x.qonun ? '/sertifikat/sinov' : x.qonun && x.tur !== 'rasmiy' ? '/sertifikat/qonun?id=' + x.qonun : '/sertifikat', nom, ikonka: x.tur === 'rasmiy' ? 'sertifikat' : 'maqola', izoh: sana(x.ts) + ' · ' + f + '% · ' + x.togri + ' / ' + x.jami });
      }),
    ),
  );
}
