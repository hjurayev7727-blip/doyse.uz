// Kanal kitoblari (23.10): narxlar shu yerda — bot ham, Payme buyurtmasi ham shundan oladi.
export type BookCode = "qt" | "dha" | "ikki";
export type BookVariant = "rangli" | "oddiy" | "pdf";

export const BOOKS: Record<BookCode, { title: string; short: string; files: ("qt" | "dha")[]; price: Record<BookVariant, number> }> = {
  qt: { title: "Qonunchilik to‘plami (A4, 395 bet)", short: "Qonunchilik to‘plami", files: ["qt"], price: { rangli: 55_000, oddiy: 45_000, pdf: 5_000 } },
  dha: { title: "Davlat va huquq asoslari (A5, 258 bet)", short: "Davlat va huquq asoslari", files: ["dha"], price: { rangli: 35_000, oddiy: 25_000, pdf: 5_000 } },
  ikki: { title: "Ikkala kitob", short: "Ikkala kitob", files: ["qt", "dha"], price: { rangli: 90_000, oddiy: 70_000, pdf: 10_000 } },
};

export const VARIANT_LABEL: Record<BookVariant, string> = { rangli: "🎨 Rangli", oddiy: "⚪️ Oq-qora", pdf: "📱 Elektron (PDF)" };

/** Shaxsiy nusxa fayl nomi (Telegram'da ko‘rinadi) */
export const EBOOK_FILE: Record<"qt" | "dha", string> = { qt: "Qonunchilik to‘plami.pdf", dha: "Davlat va huquq asoslari.pdf" };

export const isBookCode = (s: string): s is BookCode => s in BOOKS;
export const isBookVariant = (s: string): s is BookVariant => s in VARIANT_LABEL;

export const sum = (n: number) => `${n.toLocaleString("ru-RU").replace(/\s/g, " ")} so‘m`;

export const BOOK_MENU = [
  "📚 <b>Kitoblarim narxi</b>",
  "",
  "<b>Qonunchilik to‘plami</b> (A4, katta format, 395 bet)",
  `• Rangli — <b>${sum(55_000)}</b>`,
  `• Oq-qora — <b>${sum(45_000)}</b>`,
  "",
  "<b>Davlat va huquq asoslari</b> qo‘llanmasi (A5, 258 bet)",
  `• Rangli — <b>${sum(35_000)}</b>`,
  `• Oq-qora — <b>${sum(25_000)}</b>`,
  "",
  `📱 <b>Elektron variant</b> — har biri atigi <b>${sum(5_000)}</b>. Payme orqali to‘laysiz, PDF shu zahoti shu chatga keladi. A+ Premium obunachilariga elektron variant bepul.`,
  "",
  "🚚 Bosma kitobni manzilingizga yetkazib beramiz; yetkazish narxi hududga qarab alohida, operator aytadi.",
  "",
  "👇 Qaysi kitob kerak?",
].join("\n");
