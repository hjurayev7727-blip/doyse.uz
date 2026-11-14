// Ko'chirishga qarshi himoya — umumiy qiymatlar va matnlar (testlanadi).

/** Ilovadan necha marta chiqilganda test yakunlanadi */
export const MAX_LEAVES = 3;
/** Shundan qisqa chiqish sanalmaydi (bildirishnoma, tasodifiy bosish) */
export const LEAVE_GRACE_MS = 5000;
/** Musobaqada bir savolga vaqt (soniya) */
export const QUESTION_SEC = 120;
/** Tarmoq kechikishi uchun server tomonidagi qo'shimcha */
export const QUESTION_GRACE_SEC = 5;

/** Savol vaqti tugaganmi (server) */
export function questionExpired(seenAt: string | null | undefined, nowMs: number, sec = QUESTION_SEC): boolean {
  if (!seenAt) return false;
  return nowMs > Date.parse(seenAt) + (sec + QUESTION_GRACE_SEC) * 1000;
}

export function leaveWarning(leaves: number): { title: string; body: string } {
  const last = leaves >= MAX_LEAVES;
  return {
    title: last ? "🚫 TEST YAKUNLANDI" : `🚫 OGOHLANTIRISH! (${leaves}/${MAX_LEAVES})`,
    body: last
      ? `Siz testdan ${MAX_LEAVES}-marta chiqdingiz. Test avtomatik yakunlandi va natijangiz SHUBHALI deb belgilandi.`
      : `Siz testdan chiqdingiz — bu ko‘chirish urinishi sifatida qayd etildi.\n\nTest vaqtida boshqa ilova, Google Lens, ChatGPT yoki kitobdan foydalanish TAQIQLANADI.\n\n${MAX_LEAVES}-chiqishda test avtomatik yakunlanadi va natijangiz shubhali deb belgilanadi.`,
  };
}

export const RULES = (perQuestion: boolean) => [
  `Ilovadan chiqish (boshqa ilova, Google Lens, ChatGPT) qayd etiladi. ${MAX_LEAVES}-chiqishda test yakunlanadi va natija shubhali deb belgilanadi.`,
  "Ekranda ismingiz va ID raqamingiz bor — skrinshot tarqalsa, kimniki ekani bilinadi.",
  ...(perQuestion ? [`Har savolga ${QUESTION_SEC / 60} daqiqa. Vaqt tugasa, keyingi savolga o‘tiladi — ortga qaytib bo‘lmaydi.`] : []),
];

/** Suv belgisi matni: ism va ID (Telegram ID, bo'lmasa — profil ID boshi) */
export function examWatermark(p: { id: string; full_name?: string | null; telegram_id?: number | string | null }): string {
  const name = (p.full_name ?? "").replace(/\s+/g, " ").trim().slice(0, 28) || "Ishtirokchi";
  return `${name} · ID ${p.telegram_id ?? p.id.slice(0, 8)}`;
}
