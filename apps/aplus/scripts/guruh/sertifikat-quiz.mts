/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript, Telegram/Supabase javoblari */
// Sertifikat formatidagi qiyin jonli quiz (bazadagi 3-daraja savollar): npx tsx --conditions=react-server scripts/guruh/sertifikat-quiz.mts <group_id> <soni> <HH:MM> [--dry]
process.loadEnvFile(".env.local");
process.env.NEXT_PUBLIC_SITE_URL = "https://aplushuquq.vercel.app";
const { createClient } = await import("@supabase/supabase-js");
const { finishQuiz, appLink } = await import("../../src/lib/guruh.ts");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const T = process.env.TELEGRAM_BOT_TOKEN!;
const [gid, nArg, at] = process.argv.slice(2);
const DRY = process.argv.includes("--dry");
const N = Number(nArg ?? 20);
const DOCS = [1, 19, 25, 24, 23, 27, 28, 20, 34, 35];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function tg(m: string, p: Record<string, unknown>) {
  for (let i = 0; i < 5; i++) {
    const b = (await (await fetch(`https://api.telegram.org/bot${T}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json()) as any;
    if (b.ok) return b.result;
    if (b.parameters?.retry_after) { await sleep((b.parameters.retry_after + 1) * 1000); continue; }
    throw new Error(`${m}: ${b.description}`);
  }
}
const { data: g } = await db.from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("id", Number(gid)).single();
const { data: docs } = await db.from("documents").select("id, number").in("number", DOCS);
const docNum = new Map((docs ?? []).map((d) => [d.id, d.number]));
const { data: rows } = await db.from("questions").select("id, type, stem, context, payload, answer, explanation, document_id")
  .in("document_id", (docs ?? []).map((d) => d.id)).eq("status", "published").eq("difficulty", 3).in("type", ["single", "case", "fill_blank"]).limit(2000);
const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");
const strip = (s: string) => s.replace(/\s*\([^()]*(moddasi|Kodeksining|Qonunining|Konstitutsiyasining)[^()]*\)\s*$/u, "").trim();
type Item = { qid: number; doc: number; kind: string; question: string; options: string[]; correct: number; explanation: string | null };
const items: Item[] = [];
for (const q of rows ?? []) {
  const p = q.payload as any, a = q.answer as any;
  if (!Array.isArray(p?.options) || p.options.length !== 4 || typeof a?.index !== "number") continue;
  let text = strip(q.stem);
  const kind = Array.isArray(p.statements) ? "fikr" : q.context ? "vaziyat" : "test";
  if (kind === "fikr") text = `${text}\n${p.statements.map((s: string, i: number) => `${i + 1}) ${s}`).join("\n")}`;
  if (kind === "vaziyat") text = `Vaziyat: ${q.context}\n${text}`;
  const opts = p.options.map((o: any) => String(typeof o === "string" ? o : o.text ?? o));
  if (text.length > 285 || opts.some((o: string) => o.length > 100)) continue;
  items.push({ qid: q.id, doc: docNum.get(q.document_id)!, kind, question: text, options: opts, correct: a.index, explanation: q.explanation ? cut(q.explanation, 200) : null });
}
// Aralash: har hujjatdan, uch turdan navbat bilan; tasodifiy, lekin har ishga tushishda bir xil emas
const pool = items.sort(() => Math.random() - 0.5);
const pick: Item[] = [];
const kinds = ["fikr", "vaziyat", "test"];
for (let round = 0; pick.length < N && round < 50; round++) {
  for (const d of DOCS) {
    const k = kinds[(round + DOCS.indexOf(d)) % 3];
    const it = pool.find((x) => x.doc === d && x.kind === k && !pick.includes(x)) ?? pool.find((x) => x.doc === d && !pick.includes(x));
    if (it && pick.length < N) pick.push(it);
  }
}
console.log(`bazada mos: ${items.length} (fikr ${items.filter((x) => x.kind === "fikr").length}, vaziyat ${items.filter((x) => x.kind === "vaziyat").length}, test ${items.filter((x) => x.kind === "test").length}); tanlandi ${pick.length}`);
if (DRY) { pick.forEach((q, i) => console.log(`${i + 1}. [№${q.doc} ${q.kind}] ${q.question.replace(/\n/g, " / ").slice(0, 160)} → ${q.options[q.correct]}`)); process.exit(0); }

// E'lon (hamma @), 21:55 da eslatma, belgilangan vaqtda boshlanadi
const { data: mem } = await db.from("tg_group_members").select("tg_user_id, name").eq("chat_id", g!.tg_chat_id).eq("status", "member");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tags = (mem ?? []).map((m) => `<a href="tg://user?id=${m.tg_user_id}">${esc(Array.from(m.name as string).slice(0, 18).join(""))}</a>`).join(", ");
await tg("sendMessage", { chat_id: g!.tg_chat_id, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [[{ text: "📚 Darsni ochish", url: appLink(g!) }]] },
  text: `🔥 <b>Bugun ${at} da — sertifikat formatidagi jonli quiz!</b>\n\nModul testini topshirdingizmi? Endi haqiqiy imtihon ohangida sinab ko‘ramiz 😏\n\n• ${pick.length} ta <b>eng qiyin</b> savol — 2-modul hujjatlari\n• «Qaysi fikrlar to‘g‘ri», vaziyatli va bitta javobli — xuddi imtihondagidek\n• Har biriga 60 soniya, bitta javob\n• Natija guruhda va har kimga shaxsan\n\nKim A+ ekanini ko‘ramiz 💪\n${tags}` });
const [h, mi] = at.split(":").map(Number);
const target = new Date(); target.setHours(h, mi, 0, 0);
const pre = target.getTime() - 5 * 60_000;
if (pre > Date.now()) { await sleep(pre - Date.now()); await tg("sendMessage", { chat_id: g!.tg_chat_id, parse_mode: "HTML", text: `⏰ <b>5 daqiqadan keyin jonli quiz!</b>\n${pick.length} ta qiyin savol. Konspekt yopiq, diqqat jamlangan 🙂` }); }
if (target.getTime() > Date.now()) await sleep(target.getTime() - Date.now());
const { data: quiz, error } = await db.from("group_quizzes").insert({ chat_id: g!.tg_chat_id, group_id: g!.id, title: "Sertifikat formatidagi jonli quiz · 2-modul", total: pick.length, status: "running" }).select("id").single();
if (error) throw error;
await tg("sendMessage", { chat_id: g!.tg_chat_id, parse_mode: "HTML", text: `🧠 <b>Boshladik!</b> ${pick.length} savol · har biriga 60 soniya\nQuiz tugaguncha guruhga yozmang — xabarlar o‘chiriladi. Omad! 🍀` });
await sleep(5000);
for (let i = 0; i < pick.length; i++) {
  const q = pick[i];
  try {
    const msg = await tg("sendPoll", { chat_id: g!.tg_chat_id, question: `[${i + 1}/${pick.length}] ${q.question}`.slice(0, 300), options: q.options.map((t) => ({ text: t })), type: "quiz", correct_option_id: q.correct, is_anonymous: false, open_period: 60, ...(q.explanation ? { explanation: q.explanation } : {}) });
    await db.from("group_quiz_polls").insert({ poll_id: msg.poll.id, quiz_id: quiz.id, idx: i + 1, correct: q.correct, message_id: msg.message_id, question: q.question, options: q.options, explanation: q.explanation });
    console.log(`${i + 1}/${pick.length} yuborildi`);
  } catch (e) { console.error("poll", (e as Error).message); }
  await sleep(63_000);
}
await sleep(8000);
await finishQuiz(g as any, quiz.id);
console.log("yakun", quiz.id);
