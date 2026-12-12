// Sertifikat kitoblari (12.12.2026, Sultan): 2 ta qonunchilik to'plami va DHA o'quv qo'llanmasi — Bosh sahifada va Sertifikatda (tablar ustida).
// Fayllar Sultanning NASHRIYOT papkasidan (bosmaxonaga yakuniy, muqovali PDF): apps/api/kitob/<id>.pdf → R2 «kitob/<id>.pdf».
// O'qish — faqat ro'yxatdan o'tganlarga: API web.kitob.url imzoli havola beradi (3 soat). Muqovalar — public/rasm/kitob.
export const KITOBLAR = [
  { id: 'qonunchilik-1', nom: 'Qonunchilik to‘plami · 1-qism', izoh: '349 bet', muqova: '/rasm/kitob/qonunchilik-1.webp' },
  { id: 'qonunchilik-2', nom: 'Qonunchilik to‘plami · 2-qism', izoh: '315 bet', muqova: '/rasm/kitob/qonunchilik-2.webp' },
  { id: 'dha', nom: 'Davlat va huquq asoslari', izoh: 'O‘quv qo‘llanma, 8–11-sinflar · 170 bet', muqova: '/rasm/kitob/dha.webp' },
];
