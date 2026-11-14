/* eslint-disable @typescript-eslint/no-explicit-any -- tekshiruv skripti */
// Guruh postlarini haqiqiy ma'lumot bilan ko'rish — hech narsa yuborilmaydi va bazaga yozilmaydi:
// npx tsx --conditions=react-server scripts/guruh/post-preview.mts <kun> [morning|evening|rating|quiz|wquiz|wplan|tasks|careask] [--care]
process.loadEnvFile(".env.local");
const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = (init?.method ?? "GET").toUpperCase();
  if (/api\.telegram\.org\/bot[^/]+\/(sendMessage|pinChatMessage|unpinChatMessage|sendPoll)/.test(url)) {
    const body = JSON.parse(init?.body ?? "{}");
    if (body.question) console.log("\n──────── POLL ────────\n" + body.question + "\n" + body.options.map((o: any, i: number) => `${i === body.correct_option_id ? "✅" : "▫️"} ${o.text}`).join("\n") + "\nIzoh: " + body.explanation);
    if (body.text) console.log("\n──────── POST ────────\n" + body.text.replace(/<a href="tg:\/\/user\?id=\d+">([^<]*)<\/a>/g, "@$1").replace(/<[^>]+>/g, ""), body.reply_markup ? `\n[tugma: ${body.reply_markup.inline_keyboard?.[0]?.[0]?.text}]` : "");
    return new Response(JSON.stringify({ ok: true, result: { message_id: 0, poll: { id: "x" } } }), { headers: { "content-type": "application/json" } });
  }
  // --sim: kun topshiriqlari hali ochilmagan bo'lsa (06:00 dan oldin) — kurs rejasidan taxminiy
  const sim = process.argv.includes("--sim") && /\/rest\/v1\/assignments\?/.test(url) && url.includes(`course_items.day=eq.${process.argv[2]}`);
  if (sim) {
    const { createClient } = await import("@supabase/supabase-js");
    const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    const { data } = await c.from("course_items").select("id, kind, title, test_count, written_count").eq("plan_id", 1).eq("day", process.argv[2]);
    const due = (k: string) => (k === "vazifa" && new Date(`${process.argv[2]}T12:00:00Z`).getUTCDay() === 5 ? new Date(Date.parse(`${process.argv[2]}T23:59:59+05:00`) + 2 * 86400_000).toISOString() : `${process.argv[2]}T23:59:59+05:00`);
    return new Response(JSON.stringify((data ?? []).map((i: any) => ({ kind: i.kind, title: i.title, id: 900000 + (i.id ?? 0), due_at: due(i.kind), question_count: i.test_count, written_count: i.written_count, course_items: { day: process.argv[2] } }))), { headers: { "content-type": "application/json" } });
  }
  if (/\/rest\/v1\/(group_posts|user_badges|group_quizzes|bot_notices)/.test(url) && method !== "GET") return new Response(method === "POST" ? "[]" : null, { status: method === "POST" ? 201 : 204 });
  return real(input, init);
}) as typeof fetch;
const G = await import("../../src/lib/guruh");
const { createSupabaseAdmin } = await import("../../src/lib/supabase/server");
const { data: g } = await createSupabaseAdmin().from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("id", Number(process.env.G ?? 1)).single();
// --care: SUPER rejimini sinash (20:00 shaxsiy qatorlar) — istalgan guruh ma'lumotida
if (process.argv.includes("--care")) (g as any).personal_care = true;
const day = process.argv[2], kind = process.argv.slice(3).find((a) => !a.startsWith("--")) ?? "morning";
if (kind === "morning") await G.morningPost(g as any, day);
if (kind === "evening") await G.eveningPost(g as any, day);
if (kind === "rating") await G.fridayRating(g as any, day);
if (kind === "wquiz") await G.weekendQuiz(g as any, day);
if (kind === "wplan") await G.weekendPlan(g as any, day);
if (kind === "careask") await G.careAskPost(g as any, day);
if (kind === "tasks") for (const h of [9, 10, 14]) await G.taskPosts(g as any, day, h);
if (kind === "quiz") { const { data: q } = await createSupabaseAdmin().from("group_quizzes").select("id").order("id", { ascending: false }).limit(1).single(); await createSupabaseAdmin(); console.log("(quiz", q?.id, "— finishQuiz faqat running bo'lsa ishlaydi)"); }
