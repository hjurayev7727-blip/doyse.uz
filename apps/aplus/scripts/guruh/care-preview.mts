/* eslint-disable @typescript-eslint/no-explicit-any -- tekshiruv skripti */
// SUPER matnlarini haqiqiy ma'lumotda ko'rish — Telegram'ga hech narsa ketmaydi, bazaga yozilmaydi (AI chaqiriladi).
// npx tsx --conditions=react-server scripts/guruh/care-preview.mts yozma [attempt_id] | hafta <group_id> <yakshanba> | salom <group_id> <user_id>
process.loadEnvFile(".env.local");
const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = (init?.method ?? "GET").toUpperCase();
  const m = url.match(/api\.telegram\.org\/bot[^/]+\/(\w+)/);
  if (m && m[1] !== "getChatAdministrators") {
    const body = JSON.parse(init?.body ?? "{}");
    console.log(`\n──────── ${m[1]} → ${body.chat_id} ────────\n${String(body.text ?? "").replace(/<[^>]+>/g, "")}\n[tugmalar: ${(body.reply_markup?.inline_keyboard ?? []).flat().map((b: any) => b.text).join(" | ")}]`);
    return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }), { headers: { "content-type": "application/json" } });
  }
  if (/\/rest\/v1\/(care_reviews|attempts|ai_usage)/.test(url) && method === "POST") {
    const body = JSON.parse(init?.body ?? "{}");
    if (body.draft !== undefined) console.log(`\n──────── QORALAMA: ${body.title} ────────\n${body.draft}`);
    return new Response("[]", { status: 201 });
  }
  if (/\/rest\/v1\//.test(url) && method !== "GET") return new Response(null, { status: 204 });
  return real(input, init);
}) as typeof fetch;
const care = await import("../../src/lib/care");
const { createSupabaseAdmin } = await import("../../src/lib/supabase/server");
const db = createSupabaseAdmin();
const [cmd, a1, a2] = process.argv.slice(2);
if (cmd === "yozma") {
  // Eng so'nggi yozma javobli urinish (yoki berilgani) — bitta guruh kabi
  let att = a1;
  if (!att) {
    const { data } = await db.from("attempt_answers").select("attempt_id, questions!inner(type), attempts!inner(finished_at, assignment_id)").eq("questions.type", "open").not("attempts.finished_at", "is", null).not("attempts.assignment_id", "is", null).order("answered_at", { ascending: false }).limit(1).single();
    att = (data as any).attempt_id;
  }
  const { data: a } = await db.from("attempts").select("id, user_id, assignment_id, assignments(group_id, title)").eq("id", att).single();
  const gid = (a as any).assignments.group_id;
  const { data: g } = await db.from("groups").select("id, name, teacher_id").eq("id", gid).single();
  // draftWritten shu guruhning birinchi qoralanmagan urinishini oladi — aynan shu urinish uchun: boshqalarni «ko'rilgan» deb ko'rsatamiz
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(input instanceof Request ? input.url : input);
    if (/\/rest\/v1\/attempts\?select=id%2Cuser_id%2Cassignment_id/.test(url)) return new Response(JSON.stringify([{ id: a!.id, user_id: a!.user_id, assignment_id: a!.assignment_id }]), { headers: { "content-type": "application/json" } });
    if (/\/rest\/v1\/care_reviews\?select=ref/.test(url)) return new Response("[]", { headers: { "content-type": "application/json" } });
    if (/\/rest\/v1\/group_members\?select=user_id/.test(url)) return new Response(JSON.stringify([{ user_id: a!.user_id }]), { headers: { "content-type": "application/json" } });
    if (/\/rest\/v1\/care_reviews\?select=id/.test(url)) return new Response("[]", { headers: { "content-type": "application/json", "content-range": "*/1" } });
    return realFetch(input, init);
  }) as typeof fetch;
  console.log("urinish", att, "guruh", gid, "→", await care.draftWritten(g as any, new Set()));
}
if (cmd === "hafta") {
  const { data: g } = await db.from("groups").select("id, name, teacher_id").eq("id", Number(a1)).single();
  const { data: mem } = await db.from("group_members").select("user_id, profiles!inner(full_name, telegram_id)").eq("group_id", Number(a1)).limit(3);
  console.log("→", await care.draftWeekly(g as any, a2, (mem ?? []).map((m: any) => ({ user_id: m.user_id, full_name: m.profiles.full_name, telegram_id: m.profiles.telegram_id }))));
}
if (cmd === "salom") {
  // personal_care hali yo'q bo'lsa ham sinash uchun: groups so'rovi personal_care=true qaytaradi
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(input instanceof Request ? input.url : input);
    if (/\/rest\/v1\/groups\?select=name%2Cpersonal_care/.test(url)) return new Response(JSON.stringify({ name: "FAQAT A+ SUPER GROUP", personal_care: true }), { headers: { "content-type": "application/vnd.pgrst.object+json" } });
    return realFetch(input, init);
  }) as typeof fetch;
  await care.welcomeCare(Number(a1), a2);
}
