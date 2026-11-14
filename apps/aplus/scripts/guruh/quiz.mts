/* eslint-disable @typescript-eslint/no-explicit-any -- Telegram API javoblari, bir martalik skript */
// Telegram guruhida jonli quiz: npx tsx scripts/guruh/quiz.mts <kun.json> <QUIZ.html> [--dry] [--at HH:MM]
// Savollar Telegram quiz-poll bo'lib ketma-ket yuboriladi; javoblar webhook orqali group_quiz_answers ga yoziladi; oxirida ism-ism natija.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const [cfgPath, htmlPath] = process.argv.slice(2).filter((a) => !a.startsWith("--") && !/^\d\d:\d\d$/.test(a));
const DRY = process.argv.includes("--dry");
const atIdx = process.argv.indexOf("--at");
const AT = atIdx > 0 ? process.argv[atIdx + 1] : null;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const CHAT: number = cfg.chat_id;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function tg<T = any>(method: string, params: Record<string, unknown>): Promise<T> {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(params) });
    const b = (await r.json()) as any;
    if (b.ok) return b.result;
    if (b.parameters?.retry_after) { await sleep((b.parameters.retry_after + 1) * 1000); continue; }
    throw new Error(`${method}: ${b.description}`);
  }
  throw new Error(`${method}: retries`);
}

type Q = { type: string; q: string; o: string[]; a: number; e?: string; list?: string[]; keys?: string; src?: string };
const html = readFileSync(htmlPath, "utf8");
const line = html.split("\n").find((l) => l.startsWith("const QUIZ="))!;
const bank: Q[] = JSON.parse(line.slice("const QUIZ=".length).replace(/;\s*$/, "")).questions;

function cutTo(s: string, n: number) {
  if (s.length <= n) return s;
  const c = s.slice(0, n - 1);
  const dot = c.lastIndexOf(". ");
  return dot > n * 0.5 ? c.slice(0, dot + 1) : c.replace(/\s+\S*$/, "") + "…";
}
const items = bank
  .filter((q) => q.type === "mc" && q.o?.length >= 2)
  .map((q) => {
    let text = q.q;
    // «Qonun nechta bob...» — qaysi qonunligi ko'rinsin
    const law = q.src?.match(/^(“[^”]+”gi qonun)/)?.[1];
    if (law && /^Qonun\b/.test(text)) text = text.replace(/^Qonun/, law);
    if (q.list) text = `${q.q}\n${q.list.map((x, i) => `${i + 1}) ${x}`).join("\n")}`;
    if (q.keys) text = `Vaziyat: ${q.keys}\n${q.q}`;
    return { text, o: q.o, a: q.a, e: q.e ? cutTo(q.e, 200) : undefined };
  })
  .filter((q) => q.text.length <= 285 && q.o.every((o) => o.length <= 100));
// Bank tartibida (№34 → №35 → darslik) teng oraliq bilan tanlash
const N = Math.min(cfg.quiz.count, items.length);
const pick = Array.from({ length: N }, (_, i) => items[Math.floor((i * items.length) / N)]);
const period = (q: { text: string; o: string[] }) => { const n = q.text.length + q.o.join("").length; return n <= 170 ? 30 : n <= 300 ? 45 : 60; };

console.log(`bank ${bank.length}, mos ${items.length}, tanlandi ${pick.length}, ~${Math.round(pick.reduce((s, q) => s + period(q) + 3, 0) / 60)} daqiqa`);
const bfIdx = process.argv.indexOf("--backfill");
if (bfIdx > 0) {
  const qid = Number(process.argv[bfIdx + 1]);
  for (let i = 0; i < pick.length; i++) {
    const q = pick[i];
    await db.from("group_quiz_polls").update({ question: q.text, options: q.o, explanation: q.e ?? null }).eq("quiz_id", qid).eq("idx", i + 1);
  }
  console.log("backfill", qid, pick.length);
  process.exit(0);
}
if (DRY) {
  pick.forEach((q, i) => console.log(`${i + 1}. [${period(q)}s] ${q.text.replace(/\n/g, " / ")} → ${q.o[q.a]}`));
  process.exit(0);
}

async function waitUntil(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = new Date(); t.setHours(h, m, 0, 0);
  const ms = t.getTime() - Date.now();
  if (ms > 0) { console.log(`kutish ${Math.round(ms / 1000)} s`); await sleep(ms); }
}

if (AT) {
  const [h, m] = AT.split(":").map(Number);
  const pre = `${String(m >= 5 ? h : h - 1).padStart(2, "0")}:${String((m + 55) % 60).padStart(2, "0")}`;
  await waitUntil(pre);
  await tg("sendMessage", { chat_id: CHAT, parse_mode: "HTML", text: `⏰ <b>5 daqiqadan keyin jonli quiz!</b>\n\n${esc(cfg.quiz.title)} — ${N} savol.\nTayyorlaning: konspekt yopiq, telefon zaryadda 🙂` });
  await waitUntil(AT);
}

const { data: quiz, error } = await db.from("group_quizzes").insert({ chat_id: CHAT, title: cfg.quiz.title, total: N }).select("id").single();
if (error) throw error;
await tg("sendMessage", {
  chat_id: CHAT, parse_mode: "HTML",
  text: `🧠 <b>Jonli quiz boshlandi!</b>\n${esc(cfg.quiz.title)}\n\n• ${N} savol, har biriga 30–60 soniya\n• Bitta javob — o‘zgartirib bo‘lmaydi\n• Quiz tugaguncha guruhga yozmang — xabarlar o‘chiriladi\n• Oxirida hammaning natijasi ism-ism e’lon qilinadi\n\nOmad! 🍀`,
});
await sleep(5000);
for (let i = 0; i < pick.length; i++) {
  const q = pick[i];
  const p = period(q);
  const msg = await tg<{ message_id: number; poll: { id: string } }>("sendPoll", {
    chat_id: CHAT, question: `[${i + 1}/${N}] ${q.text}`, options: q.o.map((t) => ({ text: t })),
    type: "quiz", correct_option_id: q.a, is_anonymous: false, open_period: p, ...(q.e ? { explanation: q.e } : {}),
  });
  await db.from("group_quiz_polls").insert({ poll_id: msg.poll.id, quiz_id: quiz.id, idx: i + 1, correct: q.a, message_id: msg.message_id, question: q.text, options: q.o, explanation: q.e ?? null });
  console.log(`${i + 1}/${N} yuborildi (${p}s)`);
  await sleep((p + 3) * 1000);
}
await sleep(8000); // oxirgi javoblar webhookdan yetib kelsin
await db.from("group_quizzes").update({ status: "done", ended_at: new Date().toISOString() }).eq("id", quiz.id);

const { data: polls } = await db.from("group_quiz_polls").select("poll_id").eq("quiz_id", quiz.id);
const { data: ans } = await db.from("group_quiz_answers").select("tg_user_id, name, username, is_correct").in("poll_id", (polls ?? []).map((p) => p.poll_id));
const per = new Map<number, { name: string; ok: number; n: number }>();
for (const a of ans ?? []) {
  const r = per.get(a.tg_user_id) ?? { name: a.name || (a.username ? `@${a.username}` : "—"), ok: 0, n: 0 };
  r.n++; if (a.is_correct) r.ok++;
  per.set(a.tg_user_id, r);
}
const rows = [...per.values()].sort((a, b) => b.ok - a.ok || b.n - a.n);
const medal = ["🥇", "🥈", "🥉"];
const list = rows.map((r, i) => `${medal[i] ?? `${i + 1}.`} ${esc(r.name)} — <b>${r.ok}/${N}</b> (${Math.round((100 * r.ok) / N)}%)${r.n < N / 2 ? " · <i>qatnashmagan</i>" : ""}`).join("\n");
const present = rows.filter((r) => r.n >= N / 2).length;
await tg("sendMessage", {
  chat_id: CHAT, parse_mode: "HTML",
  text: `🏁 <b>Quiz yakunlandi!</b> ${esc(cfg.quiz.title)}\n\n${list || "Hech kim javob bermadi."}\n\n👥 Qatnashdi: ${present} kishi (savollarning yarmiga javob bergan)\n\n📌 Xato qilgan savollaringizni o‘qish PDF’idan qayta ko‘ring. Juma — <b>2-modul yakuniy testi</b>!`,
});
console.log("yakun:", rows.length, "kishi");
