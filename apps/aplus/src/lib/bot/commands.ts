// Bot menyusidagi buyruqlar — bot:setup va ertalabki cron (avtomatik yangilanadi) ishlatadi.
// Webhook qabul qiladigan yangilanishlar — bot:setup va ertalabki cron (syncWebhookUpdates) bir xil ro'yxatdan
export const ALLOWED_UPDATES = ["message", "edited_message", "my_chat_member", "callback_query", "inline_query", "pre_checkout_query", "poll_answer", "chat_member", "chat_join_request"];

export const BOT_COMMANDS = [
  { command: "kunlik", description: "Bugungi 10 ta savol" },
  { command: "natija", description: "Seriya va natijalarim" },
  { command: "dars", description: "📚 Dars: bugungi mavzu va vazifalar" },
  { command: "premium", description: "💎 Premium olish" },
  { command: "dost", description: "🤝 Do‘stni taklif qilish" },
  { command: "elchi", description: "💼 Elchi bo‘lish: do‘stlar to‘lovidan 20%" },
  { command: "sozlamalar", description: "Eslatmalar" },
  { command: "yordam", description: "Doysechadan yordam" },
] as const;

// Guruhlarda «/» menyusi — faqat darsga oid (reklama yo‘q)
export const GROUP_COMMANDS = [
  { command: "dars", description: "📚 Bugungi dars va vazifalar" },
  { command: "natija", description: "Natijalarim" },
  { command: "yordam", description: "Doysechadan yordam" },
] as const;

// Profil matnlari (v6, dizayn/telegram-v6/MATNLAR.md) — bot:setup o‘rnatadi
export const BOT_SHORT_DESCRIPTION = "Doysecha bilan huquqdan Milliy sertifikatga tayyorlaning · 3 kun Premium bepul";
export const BOT_DESCRIPTION = `Salom! Men Doysecha — Milliy sertifikatgacha yo‘ldoshingizman 🎓

Har kuni bitta qadam: aqlli mashq, 10 ta to‘liq sinov varianti, 3 000+ savol — har birida izoh va qonun moddasi. Xatolaringizni eslab qolaman va qaysi mavzuni takrorlash kerakligini o‘zim aytaman.

START bosing — 3 kunlik Premium bepul ✨`;
