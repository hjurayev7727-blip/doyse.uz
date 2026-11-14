// 28.10 (4-poll): hamkor kanal uchun @huquq_juraev ga «so'rov bilan» kirish havolasi.
// So'rov kelganda bot darhol tasdiqlaydi va shaxsiy xabarda sovg'ani yuboradi (src/lib/channel-join.ts).
// Nom /admin/manbalar → «Kanal havolalari» da ko'rinadi.
//   npx tsx scripts/kanal-havola.ts "hamkor-kanal-nomi"
import { createBotApi } from "../src/lib/bot/api";

try {
  process.loadEnvFile(".env.local");
} catch {
  // o'zgaruvchilar muhitdan olinadi
}

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const name = process.argv[2]?.trim();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN yo'q (.env.local)");
  if (!name || name.length > 32) throw new Error('Havola nomini bering (32 belgigacha): npx tsx scripts/kanal-havola.ts "hamkor-nomi"');
  const api = createBotApi(token);
  const r = await api.call<{ invite_link: string; name?: string }>("createChatInviteLink", {
    chat_id: process.env.TELEGRAM_CHANNEL || "-1003824613070", name, creates_join_request: true,
  });
  console.log(`${r.name}: ${r.invite_link}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
