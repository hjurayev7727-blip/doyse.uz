// Hamjamiyat guruhi: doimiy qiymatlar va matnlar (server-only emas — handler va testlar ham ishlatadi)
import { esc } from "@/lib/bot/api";

/** @huquq_juraev kanalining muhokama guruhi — «Sulton Juraev | Hamjamiyat · AI» */
export const HAMJAMIYAT_CHAT_ID = Number(process.env.HAMJAMIYAT_CHAT_ID || -1003651189754);

export const HAMJAMIYAT_BOTS = [
  { icon: "⚖️", title: "Doyse · A+ — sertifikat testlari", username: "aplushuquq_bot" },
  { icon: "🔎", title: "Doyse — jinoyat huquqi", username: "doyse_uz_bot" },
  { icon: "🎓", title: "Ilmiy agent — ilmiy ish", username: "ilmiyagentbot" },
] as const;

export function communityGreeting(userId: number, name: string): string {
  return `👋 Xush kelibsiz, <a href="tg://user?id=${userId}">${esc(name)}</a>!\n\n` +
    "Bu yerda odamlar bilan birga 3 ta AI yordamchi bor. Savolingizda botni <b>@</b> bilan belgilang — javob beradi 👇";
}
