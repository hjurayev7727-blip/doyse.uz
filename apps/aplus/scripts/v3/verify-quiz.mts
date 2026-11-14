// Shubhali natijani qayta tekshirish: botda N ta quiz (har biriga SEC soniya), natija hisoblanadi.
// npx tsx scripts/v3/verify-quiz.mts <user_uuid> <qid,qid,...> [--dry]
import postgres from "postgres";
process.loadEnvFile(".env.local");
const [userId, qList] = process.argv.slice(2);
const dry = process.argv.includes("--dry");
const SEC = 30;
const token = process.env.TELEGRAM_BOT_TOKEN!;
const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
const call = async (method: string, body: unknown) => {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) throw new Error(`${method}: ${j.description}`);
  return j.result;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
try {
  const [p] = await sql`select telegram_id, full_name from profiles where id = ${userId}`;
  const ids = qList.split(",").map(Number);
  const qs = await sql`select id, stem, payload, answer from questions where id in ${sql(ids)}`;
  const byId = new Map(qs.map((q) => [Number(q.id), q]));
  const intro = `Assalomu alaykum, ${p.full_name}!\n\nChempionatdagi natijangiz (49/55, atigi 15 daqiqada) juda yuqori bo‘lgani uchun <b>ustoz natijangizni tekshirmoqchi</b>.\n\nHozir sizga chempionatdagi <b>${ids.length} ta savol</b> yuboriladi, har biriga <b>${SEC} soniya</b>. Kamida <b>3 tasini</b> to‘g‘ri topsangiz, 3-o‘rin sizda qoladi.\n\nBirinchi savol 15 soniyadan keyin keladi. Omad!`;
  console.log("Foydalanuvchi:", p.full_name, "| telegram:", p.telegram_id ? "bor" : "YO'Q", "| savollar:", ids.length);
  if (dry) { console.log(intro); process.exit(0); }
  const chat = Number(p.telegram_id);
  await call("sendMessage", { chat_id: chat, text: intro, parse_mode: "HTML" });
  await sleep(15000);
  let correct = 0;
  const log: string[] = [];
  for (const [n, id] of ids.entries()) {
    const q = byId.get(id)!;
    const opts: string[] = q.payload.options;
    const perm = opts.map((_, i) => i).sort(() => Math.random() - 0.5);
    const right = perm.indexOf(q.answer.index);
    const m = await call("sendPoll", { chat_id: chat, question: `${n + 1}/${ids.length}. ${q.stem}`.slice(0, 300), options: perm.map((i) => ({ text: opts[i] })),
      type: "quiz", correct_option_id: right, is_anonymous: false, open_period: SEC, protect_content: true });
    await sleep((SEC - 1) * 1000);
    const poll = await call("stopPoll", { chat_id: chat, message_id: m.message_id }).catch(() => null);
    const answered = poll ? poll.total_voter_count > 0 : false;
    const ok = poll ? poll.options[right].voter_count > 0 : false;
    if (ok) correct++;
    log.push(`${n + 1}) q${id}: ${!answered ? "javob yo'q" : ok ? "TO'G'RI" : "xato"}`);
    console.log(log.at(-1));
    await sleep(3000);
  }
  const pass = correct >= 3;
  await call("sendMessage", { chat_id: chat, parse_mode: "HTML",
    text: `Tekshiruv yakunlandi: <b>${correct}/${ids.length}</b>.\n\n${pass ? "Tabriklaymiz! Natijangiz tasdiqlandi — 3-o‘rin sizda qoladi. 🎉" : "Afsuski, natijangiz tasdiqlanmadi. Chempionat natijasi ustoz tomonidan ko‘rib chiqiladi."}` });
  console.log(`NATIJA: ${correct}/${ids.length} — ${pass ? "O'TDI" : "O'TMADI"}`);
} finally {
  await sql.end();
}
