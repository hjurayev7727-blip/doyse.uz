// Sertifikat testi oldidan qisqa tanishtiruv (M7, N9). «Boshlash» — mavjud A+ test dvigateli, to'liq ekranda (K7, N4).
import { sertUy } from '../core/malumot.js';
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

const SAVOL = { kunlik: 10, sinov: null, aqlli: 15, chempionat: 20, qonun: 30 };

export default async function sertXizmat({ id }) {
  const x = SERT_XIZMAT.find(s => s.id === id);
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
      boshlash: ['sinov', 'qonun', 'chempionat'].includes(id) ? '/imtihon/' + id + location.search : '/oyna/sert/' + id + location.search,
      bloklar: [
        { nom: 'Qanday ishlaydi', ichi: MATN[id] || x?.izoh },
        { nom: 'Kimlar uchun', ichi: "Huquq milliy sertifikatiga tayyorlanayotgan abituriyentlar va talabalar uchun. Bepul tarifda kuniga cheklangan urinish, Premium va VIP'da cheklovsiz." },
      ],
    }),
  };
}
