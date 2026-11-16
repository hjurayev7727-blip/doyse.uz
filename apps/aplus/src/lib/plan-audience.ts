/** Tarif kim uchun (egasi qarori 16.11, 7): muddatdan */
export function planAudience(p: { title: string; months: number }): string {
  if (/sertifikat/i.test(p.title) || p.months >= 6) return "Imtihongacha muntazam tayyorlanadiganlar uchun";
  if (p.months >= 3) return "Bir mavsum jiddiy shug‘ullanadiganlar uchun";
  return "Sinab ko‘rish yoki oxirgi takrorlash uchun";
}
