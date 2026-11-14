// Kanalga bot nomidan post: albom (rasmlar + izoh), keyin tugmali xabar.
// npx tsx scripts/v3/channel-post.mts <post.json> [--dry]
import { readFileSync } from "node:fs";
import { basename } from "node:path";
process.loadEnvFile(".env.local");
type Post = { chat: string; photos: string[]; caption: string; text: string; buttons: { text: string; url: string }[][] };
const post = JSON.parse(readFileSync(process.argv[2], "utf8")) as Post;
const dry = process.argv.includes("--dry");
const token = process.env.TELEGRAM_BOT_TOKEN!;
const api = async (method: string, body: FormData | object) => {
  const init = body instanceof FormData ? { method: "POST", body } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  const j = await (await fetch(`https://api.telegram.org/bot${token}/${method}`, init)).json();
  if (!j.ok) throw new Error(`${method}: ${j.description}`);
  return j.result;
};
if (dry) {
  const me = await api("getMe", {});
  const chat = await api("getChat", { chat_id: post.chat });
  console.log("bot:", me.username, "| kanal:", chat.title, "| rasmlar:", post.photos.length, "| izoh:", post.caption.length, "belgi");
  process.exit(0);
}
const fd = new FormData();
fd.append("chat_id", post.chat);
fd.append("media", JSON.stringify(post.photos.map((p, i) => ({ type: "photo", media: `attach://f${i}`, ...(i === 0 ? { caption: post.caption } : {}) }))));
post.photos.forEach((p, i) => fd.append(`f${i}`, new Blob([readFileSync(p)], { type: "image/png" }), basename(p)));
await api("sendMediaGroup", fd);
await api("sendMessage", { chat_id: post.chat, text: post.text, reply_markup: { inline_keyboard: post.buttons } });
console.log("yuborildi", new Date().toISOString());
