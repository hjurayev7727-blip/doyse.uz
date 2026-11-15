// v8 2-bosqich (16.11): do'stlar, juft seriya, duel, davomat — server hisoblari (service_role; RLS o'z qatorlari uchun).
import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const admin = () => createSupabaseAdmin();
const pair = (x: string, y: string) => (x < y ? { a: x, b: y } : { a: y, b: x });
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);
const todayT = () => Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }));
/** Juft seriya kuni — ikkalasi ham kamida shuncha savol yechgan kun */
export const PAIR_MIN = 10;

/** Taklif kodi (8 belgi) — yo'q bo'lsa yaratiladi */
export async function friendCode(userId: string): Promise<string> {
  const db = admin();
  const { data } = await db.from("friend_codes").select("code").eq("user_id", userId).maybeSingle<{ code: string }>();
  if (data) return data.code;
  for (let i = 0; i < 5; i++) {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
    const { error } = await db.from("friend_codes").insert({ user_id: userId, code });
    if (!error) return code;
    const { data: again } = await db.from("friend_codes").select("code").eq("user_id", userId).maybeSingle<{ code: string }>();
    if (again) return again.code;
  }
  throw new Error("friend_code");
}

export async function codeOwner(code: string): Promise<{ id: string; name: string } | null> {
  if (!/^[a-z0-9]{8}$/.test(code)) return null;
  const { data } = await admin().from("friend_codes").select("user_id, profiles(full_name)").eq("code", code)
    .maybeSingle<{ user_id: string; profiles: { full_name: string } | null }>();
  return data ? { id: data.user_id, name: shortName(data.profiles?.full_name ?? "") } : null;
}

export async function addFriend(me: string, other: string): Promise<boolean> {
  if (me === other) return false;
  const { error } = await admin().from("friendships").upsert({ ...pair(me, other) }, { onConflict: "a,b", ignoreDuplicates: true });
  return !error;
}

export async function setPair(me: string, other: string, on: boolean) {
  await admin().from("friendships").update({ pair: on }).match(pair(me, other));
}

/** «Ism F.» — boshqa talabaning ismi faqat shu ko'rinishda */
export function shortName(full: string): string {
  const [f, l] = full.trim().split(/\s+/);
  return f ? `${f}${l ? ` ${l.charAt(0)}.` : ""}` : "Talaba";
}

export type Friend = { id: string; name: string; pair: boolean; streak: number; todayMe: boolean; todayThem: boolean; answered7: number };

/** Do'stlar ro'yxati: juft seriya (ikkalasi ham ≥ PAIR_MIN savol yechgan ketma-ket kunlar) va so'nggi 7 kun faolligi */
export async function friendsOf(me: string): Promise<Friend[]> {
  const db = admin();
  const { data: rows } = await db.from("friendships").select("a, b, pair").or(`a.eq.${me},b.eq.${me}`).limit(50)
    .returns<{ a: string; b: string; pair: boolean }[]>();
  if (!rows?.length) return [];
  const ids = rows.map((r) => (r.a === me ? r.b : r.a));
  const since = ymd(todayT() - 60 * 86_400_000);
  const [{ data: profs }, { data: usage }] = await Promise.all([
    db.from("profiles").select("id, full_name").in("id", ids).returns<{ id: string; full_name: string }[]>(),
    db.from("daily_usage").select("user_id, day, questions").in("user_id", [me, ...ids]).gte("day", since).returns<{ user_id: string; day: string; questions: number }[]>(),
  ]);
  const by = new Map<string, Map<string, number>>();
  for (const u of usage ?? []) {
    if (!by.has(u.user_id)) by.set(u.user_id, new Map());
    by.get(u.user_id)!.set(u.day, Number(u.questions));
  }
  const t0 = todayT(), today = ymd(t0), week = Array.from({ length: 7 }, (_, i) => ymd(t0 - i * 86_400_000));
  const mine = by.get(me) ?? new Map<string, number>();
  return rows.map((r) => {
    const id = r.a === me ? r.b : r.a, theirs = by.get(id) ?? new Map<string, number>();
    const both = (d: string) => (mine.get(d) ?? 0) >= PAIR_MIN && (theirs.get(d) ?? 0) >= PAIR_MIN;
    // bugun hali yechilmagan bo'lsa — seriya kechadan sanaladi (uzilmagan)
    let k = both(today) ? 0 : 1, streak = 0;
    while (k < 60 && both(ymd(t0 - k * 86_400_000))) { streak++; k++; }
    if (both(today)) streak = Math.max(streak, 1);
    return {
      id, name: shortName(profs?.find((p) => p.id === id)?.full_name ?? ""), pair: r.pair, streak,
      todayMe: (mine.get(today) ?? 0) >= PAIR_MIN, todayThem: (theirs.get(today) ?? 0) >= PAIR_MIN,
      answered7: week.reduce((s, d) => s + (theirs.get(d) ?? 0), 0),
    };
  }).sort((x, y) => Number(y.pair) - Number(x.pair) || y.streak - x.streak);
}

export type DuelRow = { id: string; creator: string; opponent: string | null; c_correct: number | null; o_correct: number | null; c_ms: number | null; o_ms: number | null; created_at: string; question_ids: number[] };

/** Duel natijasi: kim yutdi (to'g'ri javob, teng bo'lsa — tezroq) */
export function duelWinner(d: Pick<DuelRow, "creator" | "opponent" | "c_correct" | "o_correct" | "c_ms" | "o_ms">): string | "draw" | null {
  if (d.c_correct == null || d.o_correct == null || !d.opponent) return null;
  if (d.c_correct !== d.o_correct) return d.c_correct > d.o_correct ? d.creator : d.opponent;
  if (d.c_ms != null && d.o_ms != null && d.c_ms !== d.o_ms) return d.c_ms < d.o_ms ? d.creator : d.opponent;
  return "draw";
}

/** Davomat pasporti: guruhning jonli quizlari, talaba savollarning kamida yarmiga javob bergan bo'lsa — shtamp */
export async function attendance(tgId: number | null, chatIds: number[], limit = 20): Promise<{ day: string; ok: boolean }[]> {
  if (!tgId || !chatIds.length) return [];
  const db = admin();
  const { data: qz } = await db.from("group_quizzes").select("id, total, started_at").in("chat_id", chatIds).eq("status", "done")
    .order("started_at", { ascending: false }).limit(limit).returns<{ id: number; total: number; started_at: string }[]>();
  if (!qz?.length) return [];
  const { data: ans } = await db.from("group_quiz_answers").select("tg_user_id, group_quiz_polls!inner(quiz_id)").eq("tg_user_id", tgId)
    .in("group_quiz_polls.quiz_id", qz.map((q) => q.id)).returns<{ group_quiz_polls: { quiz_id: number } }[]>();
  const n = new Map<number, number>();
  for (const a of ans ?? []) n.set(a.group_quiz_polls.quiz_id, (n.get(a.group_quiz_polls.quiz_id) ?? 0) + 1);
  return qz.reverse().map((q) => ({
    day: new Date(q.started_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit" }),
    ok: (n.get(q.id) ?? 0) >= Math.max(1, Math.ceil(q.total / 2)),
  }));
}

/** Duel urinishi tugaganda: natijani yozish; ikkalasi ham tugatgan bo'lsa — g'olibga tanga (bir marta, DOYSE hamyoni) */
export async function settleDuel(attemptId: string, give: (tg: number | null, n: number, key: string) => Promise<unknown>) {
  const db = admin();
  const { data: d } = await db.from("duels").select("id, creator, opponent, c_attempt, o_attempt, c_correct, o_correct, c_ms, o_ms")
    .or(`c_attempt.eq.${attemptId},o_attempt.eq.${attemptId}`).maybeSingle<DuelRow & { c_attempt: string | null; o_attempt: string | null }>();
  if (!d) return;
  const [{ data: att }, { data: ans }] = await Promise.all([
    db.from("attempts").select("correct_count").eq("id", attemptId).maybeSingle<{ correct_count: number | null }>(),
    db.from("attempt_answers").select("time_ms").eq("attempt_id", attemptId).returns<{ time_ms: number | null }[]>(),
  ]);
  const correct = att?.correct_count ?? 0, ms = (ans ?? []).reduce((s, a) => s + (a.time_ms ?? 0), 0);
  const side = d.c_attempt === attemptId ? { c_correct: correct, c_ms: ms } : { o_correct: correct, o_ms: ms };
  await db.from("duels").update(side).eq("id", d.id);
  const w = duelWinner({ ...d, ...side });
  if (!w || w === "draw") return;
  const { data: p } = await db.from("profiles").select("telegram_id").eq("id", w).maybeSingle<{ telegram_id: number | null }>();
  await give(p?.telegram_id ?? null, 10, `duel_${d.id.replace(/-/g, "")}`);
}
