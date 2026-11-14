// Ustoz panelini haqiqiy ma'lumot bilan tekshirish (faqat o'qiydi): npx tsx scripts/guruh/panel-check.mts [guruh_id]
process.loadEnvFile(".env.local");
const { loadTeacherPanel } = await import("../../src/lib/ustoz-panel");
const { createSupabaseAdmin } = await import("../../src/lib/supabase/server");
const id = Number(process.argv[2] ?? 1);
const { data: g } = await createSupabaseAdmin().from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("id", id).single();
if (!g) throw new Error("guruh topilmadi");
const d = await loadTeacherPanel(g);
console.log(JSON.stringify({ today: d.today, done: `${d.doneCount}/${d.students.length}`, quiz: d.quiz, students: d.students.map((s) => ({ n: s.name, tasks: s.tasks.map((t) => `${t.kind}:${t.answered}/${t.total}${t.done ? "✓" : ""}`), quiz: s.quiz, inTg: s.inTg })), onlyTg: d.onlyTg.length, onlyApp: d.onlyApp.length, debts: d.debts.length, hard: d.hard.map((h) => `${h.wrong}/${h.answered} ${h.stem.slice(0, 50)}`), open: d.openAnswers.map((a) => `${a.isCorrect ? "✓" : "✕"} ${a.name}: ${a.response.slice(0, 30)}`) }, null, 1));
