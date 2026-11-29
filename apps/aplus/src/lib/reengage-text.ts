// AI sotuvchi — qaytarish xabarlari matnlari (sof; testlar ishlatadi). Ohang: A+ ustoz ovozi — g'amxo'r + qat'iy, bosimsiz.
// Talabaga «AI» so'zi ko'rsatilmaydi; pul qaytarish kafolati va uydirma chegirma YO'Q.
export type ReCtx = {
  name: string;
  days: number;
  pct: number | null;
  weak: string | null;
  examDays: number;
  discount: { code: string; pct: number; until: string } | null;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 1-kun: shablon (avtomatik) */
export function day1Text(c: ReCtx): string {
  return [
    `${c.name ? `${esc(c.name)}, k` : "K"}echa mashq bo‘lmadi 🙂`,
    "",
    c.weak ? `Bugun 10 daqiqa yetadi — eng zaif mavzuingizdan boshlaymiz: <b>${esc(c.weak)}</b>.` : "Bugun 10 daqiqa yetadi — seriyangizni uzmaylik.",
    `Imtihongacha <b>${c.examDays} kun</b> qoldi.`,
  ].join("\n");
}

export function salesPrompt(c: ReCtx) {
  const system = [
    "Siz Doyse · A+ platformasining ustozisiz (milliy sertifikat, huquq). Kirmay qo‘ygan talabaga Telegram'da shaxsiy xabar yozasiz.",
    "Ohang: g‘amxo‘r, lekin qat’iy; erkalash + aniq foyda; bosimsiz. 2–4 qisqa gap, 70 so‘zgacha, o‘zbek (lotin). 1–2 emoji mumkin. Markdown ishlatmang.",
    "Faqat berilgan faktlarga tayaning: natija foizi, zaif mavzu, kunlar, chegirma. Raqam, chegirma, kafolat yoki va’da o‘ylab topmang.",
    "Pul qaytarish, «kafolat», «AI», «sun’iy intellekt» so‘zlarini ishlatmang. O‘zingizni «ustoz» deb tanishtirmang, imzo qo‘ymang.",
    "Maqsad: talabani bugun ilovaga qaytarish (bitta aniq qadam: zaif mavzudan qisqa mashq). Chegirma berilgan bo‘lsa — uni va muddatini bir marta eslating; aks holda Premium haqida faqat bitta yengil gap.",
    "summary: operator uchun 1 gap — kim, necha kun, asosiy dalil.",
  ].join("\n");
  const user = [
    `Ism: ${c.name || "talaba"}`,
    `Oxirgi faollikdan beri: ${c.days} kun`,
    c.pct != null ? `Aniqlik: ${c.pct}%` : "Aniqlik: hali kam ma'lumot",
    c.weak ? `Eng zaif mavzu: ${c.weak}` : "",
    `Imtihongacha: ${c.examDays} kun`,
    c.discount ? `Faol shaxsiy chegirma: −${c.discount.pct}% (${c.discount.code}), ${c.discount.until.slice(0, 16).replace("T", " ")} gacha` : "Faol chegirma: yo'q",
  ].filter(Boolean).join("\n");
  return { system, user };
}
