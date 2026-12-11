// Sertifikat xizmatlari sahifasi (H14). «Boshlash» — mavjud A+ test dvigateli (K7: dvigatel o'zgarmaydi, yangi qobiqda ochiladi).
import { xizmatSahifa } from '../ui/xizmat.js';
import { SERT_XIZMAT } from './sertifikat.js';

const MATN = {
  kunlik: "Har kuni platforma siz uchun 10 ta savol tanlaydi: avval zaif qonunlaringizdan, keyin takrorlash uchun. Ketma-ket kunlar seriyangizni o'stiradi.",
  sinov: "Haqiqiy imtihon formatidagi variant: savollar soni, vaqt va baholash imtihondagidek. Yakunida ball, foiz va har savol bo'yicha izoh.",
  aqlli: "Oldingi testlarda xato qilgan savollaringiz va zaif qonunlaringiz asosida mashq. Xato qilganingiz yana chiqadi — to'g'ri topguningizcha.",
  chempionat: "Har yakshanba umumiy musobaqa: bir xil savollar, bir xil vaqt. Eng yaxshi natijalarga tanga va nishon beriladi.",
  natijalar: "Barcha urinishlaringiz: sana, ball, foiz va qaysi qonunda qancha xato qilganingiz.",
  qonun: "Tanlangan qonun bo'yicha test: 30 ta savol, har biriga izoh va qonun moddasi.",
};

export default function sertXizmat({ id }) {
  const x = SERT_XIZMAT.find(s => s.id === id) || { id, nom: id === 'qonun' ? "Qonun bo'yicha test" : 'Xizmat', ikonka: 'sertifikat' };
  return {
    title: x.nom,
    node: xizmatSahifa({
      yol: [{ nom: 'Sertifikat', url: '/sertifikat' }, { nom: x.nom }],
      nom: x.nom,
      tavsif: MATN[id] || x.izoh,
      ikonka: x.ikonka,
      vaqt: x.vaqt,
      boshlash: '/oyna/sert/' + id + location.search,
      bloklar: [
        { nom: 'Qanday ishlaydi', ichi: MATN[id] || x.izoh },
        { nom: 'Kimlar uchun', ichi: "Huquq milliy sertifikatiga tayyorlanayotgan abituriyentlar va talabalar uchun. Bepul tarifda kuniga cheklangan urinish, Premium va VIP'da cheklovsiz." },
      ],
    }),
  };
}
