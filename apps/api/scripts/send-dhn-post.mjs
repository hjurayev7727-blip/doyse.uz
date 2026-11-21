// Tasdiqlangan DHN post (bot nomidan). Faqat bitta sendMessage — hech narsa o'chirilmaydi.
// Ishga tushirish: BOT_TOKEN=... node scripts/send-dhn-post.mjs
const CHAT_ID = -1004333402453; // «Davlat va huquq nazariyasi» guruhi
const TEXT = [
  '🤖 Assalomu alaykum, DHN guruhining bot-nazoratchisi bu!',
  '',
  'Bu guruh mening nazoratim ostida. Shu sababli:',
  "— Keraksiz material va ma'lumot tashlamang.",
  "— Begonalarga bu yerda joy yo'q. 😎",
  "— Xabarlar faqat dars, mavzu va savollar haqida bo'lsin.",
  '',
  'Texnik savollar uchun menga shaxsiy xabar yozing. Guruhni tartibda saqlaymiz! 📚',
].join('\n');

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('BOT_TOKEN kerak');
  process.exit(1);
}

const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ chat_id: CHAT_ID, text: TEXT, disable_web_page_preview: true }),
});
const data = await res.json();
console.log(data.ok ? `OK message_id=${data.result.message_id}` : `XATO: ${data.description}`);
