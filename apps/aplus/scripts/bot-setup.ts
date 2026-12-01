// Botni sozlash: webhook (maxfiy token bilan), buyruqlar menyusi va Mini App tugmasi.
//   npm run bot:setup            — .env.local dagi NEXT_PUBLIC_SITE_URL ga ulaydi
//   npm run bot:setup -- info    — joriy webhook holati
import { createBotApi } from "../src/lib/bot/api";
import { BOT_COMMANDS, BOT_DESCRIPTION, BOT_SHORT_DESCRIPTION, GROUP_COMMANDS } from "../src/lib/bot/commands";

try {
  process.loadEnvFile(".env.local");
} catch {
  // o'zgaruvchilar muhitdan olinadi
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const site = process.env.NEXT_PUBLIC_SITE_URL;

async function main() {
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN yo'q (.env.local)");
  const api = createBotApi(token);

  if (process.argv[2] === "info") {
    console.log(await api.call("getWebhookInfo", {}));
    return;
  }
  if (!secret || secret.length < 24) throw new Error("TELEGRAM_WEBHOOK_SECRET kamida 24 belgi bo'lsin (openssl rand -hex 32)");
  if (!site?.startsWith("https://")) throw new Error("NEXT_PUBLIC_SITE_URL https:// bilan boshlanishi kerak (Telegram faqat HTTPS webhook qabul qiladi)");

  await api.call("setWebhook", {
    url: `${site}/api/bot`,
    secret_token: secret,
    allowed_updates: ["message", "edited_message", "my_chat_member", "callback_query", "inline_query", "pre_checkout_query", "poll_answer", "chat_member", "chat_join_request"],
    drop_pending_updates: true,
  });
  await api.call("setMyCommands", { commands: BOT_COMMANDS });
  await api.call("setMyCommands", { commands: GROUP_COMMANDS, scope: { type: "all_group_chats" } });
  await api.call("setChatMenuButton", {
    menu_button: { type: "web_app", text: "A+ Huquq", web_app: { url: `${site}/tg` } },
  });
  await api.call("setMyDescription", { description: BOT_DESCRIPTION });
  await api.call("setMyShortDescription", { short_description: BOT_SHORT_DESCRIPTION });
  console.log(`✓ Webhook: ${site}/api/bot · buyruqlar va menyu tugmasi o'rnatildi`);
}

main().catch((e: Error) => {
  console.error("✗", e.message);
  process.exitCode = 1;
});
