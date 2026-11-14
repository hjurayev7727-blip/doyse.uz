/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// Ertangi guruh postlarini (06:00 + PDF, 09/10/14 topshiriq, 20:00) guruhga emas, TO ga shaxsiy yuboradi (04.11: «avval o'zimga»).
// Bazaga hech narsa yozilmaydi; topshiriqlar hali ochilmagan bo'lsa course_items'dan soxta qilib olinadi (havolalar ishlamaydi).
// DAY=2026-11-05 GROUPS=1,3,4,5 NODE_USE_ENV_PROXY=1 npx tsx --conditions=react-server scripts/guruh/preview.mts
process.loadEnvFile(".env.local");
const DAY = process.env.DAY ?? "2026-11-05", TO = Number(process.env.TO ?? 1912830573);
const GROUPS = (process.env.GROUPS ?? "1,3,4,5").split(",").map(Number);
const { createClient } = await import("@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

const fake = new Map<number, any[]>();
let label = "";
const real = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input instanceof Request ? input.url : input);
  const method = (init?.method ?? "GET").toUpperCase();
  const m = url.match(/api\.telegram\.org\/bot[^/]+\/(\w+)/);
  if (m) {
    if (/^(pinChatMessage|unpinChatMessage|deleteMessage)$/.test(m[1])) return Response.json({ ok: true, result: true });
    if (/^(sendMessage|sendDocument)$/.test(m[1])) {
      const tag = `🔎 <b>NAMUNA · ${label}</b>\n\n`;
      if (init.body instanceof FormData) {
        init.body.set("chat_id", String(TO)); init.body.delete("reply_to_message_id");
        init.body.set("caption", tag + (init.body.get("caption") ?? ""));
      } else {
        const b = JSON.parse(init.body); b.chat_id = TO; b.text = tag + b.text; delete b.reply_parameters; init = { ...init, body: JSON.stringify(b) };
      }
    }
    return real(input, init);
  }
  if (/\/rest\/v1\/(?!rpc\/)/.test(url) && method !== "GET") return new Response(method === "POST" ? "[]" : null, { status: method === "POST" ? 201 : 204 });
  const a = url.match(/\/rest\/v1\/assignments\?.*group_id=eq\.(\d+)/);
  if (a && fake.has(Number(a[1])) && url.includes(`course_items.day=eq.${DAY}`)) return Response.json(fake.get(Number(a[1])));
  return real(input, init);
}) as typeof fetch;

const G = await import("../../src/lib/guruh");
const { data: groups } = await db.from("groups").select("id, name, tg_chat_id, free_code, teacher_id, quiz_days, personal_care").in("id", GROUPS);
for (const g of groups ?? []) {
  const { data: real } = await db.from("assignments").select("id, course_items!inner(day)").eq("group_id", g.id).eq("course_items.day", DAY);
  if (!real?.length) {
    const { data: gc } = await db.from("group_courses").select("plan_id, shift_days").eq("group_id", g.id).single();
    const src = new Date(Date.parse(DAY) - gc!.shift_days * 86400_000).toISOString().slice(0, 10);
    const { data: items } = await db.from("course_items").select("id, kind, title, test_count, written_count").eq("plan_id", gc!.plan_id).eq("day", src);
    fake.set(g.id, (items ?? []).map((i: any) => ({ id: -i.id, kind: i.kind, title: i.title, due_at: `${DAY}T23:59:59+05:00`, question_count: i.test_count, written_count: i.written_count, guide: null, course_item_id: null, course_items: { day: DAY } })));
  }
  label = `${g.name} · ${DAY} 06:00`;
  await G.morningPost(g as any, DAY, Infinity);
  for (const h of [9, 10, 14]) { label = `${g.name} · ${DAY} ${h}:00`; await G.taskPosts(g as any, DAY, h); }
  label = `${g.name} · ${DAY} 20:00`;
  await G.eveningPost(g as any, DAY);
  console.log("yuborildi:", g.name);
}
