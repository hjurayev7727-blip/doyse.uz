import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { TEST_HEADER, gradeGiper, looksLikeAnswers, rightAnswer, variantDate, variantOf, variantOnDate, type GiperResult } from "@/lib/giper-test";

// Toshkent UTC+5: test 21:00 da chiqadi, kalit 22:30 da — undan keyingi javob reytingga kirmaydi
const at = (sana: string, hm: string) => Date.parse(`${sana}T${hm}:00+05:00`);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type User = { id: number; first_name?: string; last_name?: string; username?: string };

/** Bot shaxsiy chati: «G-NN ...» matni bo'lsa baholab javob matnini qaytaradi, aks holda null. */
export async function giperAnswer(user: User, text: string, now = Date.now()): Promise<string | null> {
  let variant = variantOf(text);
  // 27.11: talabalar «G-03» yozmay javob yubordi — AI/operatorga ketdi. GIPER a'zosi test kuni 21:00 dan keyin
  // 20+ javob yuborsa, shu kungi variant deb olinadi.
  if (!variant && looksLikeAnswers(text)) {
    const v = variantOnDate(new Date(now + 5 * 3600_000).toISOString().slice(0, 10));
    if (v && now >= at(variantDate(v)!, "21:00") && (await isGiperMember(user.id))) {
      variant = v;
      text = `${v}\n${text.replace(TEST_HEADER, "")}`;
    }
  }
  if (!variant) return null;
  const sana = variantDate(variant)!;
  if (now < at(sana, "21:00")) return `⏳ <b>${variant}</b> testi ${sana.slice(8, 10)}.${sana.slice(5, 7)} kuni 21:00 da chiqadi. Javoblarni shundan keyin yuboring.`;
  const r = gradeGiper(variant, text);
  if (!r.answered) return javobNamuna(variant);
  const late = now > at(sana, "22:30");
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 64) || null;
  const admin = createSupabaseAdmin();
  // Birinchi yuborilgani hisoblanadi: xato raqamlarini ko'rib qayta yuborib ball yig'ib bo'lmasin
  const { data: added } = await admin
    .from("giper_results")
    .upsert(
      { variant, tg_user_id: user.id, name, username: user.username ?? null, correct: r.correct, closed: r.closed, open: r.open, answered: r.answered, late, answers: r.answers },
      { onConflict: "variant,tg_user_id", ignoreDuplicates: true },
    )
    .select("variant");
  if (!added?.length) {
    const { data: old } = await admin.from("giper_results").select("correct").eq("variant", variant).eq("tg_user_id", user.id).maybeSingle<{ correct: number }>();
    const msg = `ℹ️ <b>${variant}</b> javobingiz avval qabul qilingan: <b>${old?.correct ?? "?"}/45</b>. Birinchi yuborilgani hisoblanadi.`;
    // 01.12: talaba kechagi sarlavhani (G-06) nusxalab bugungi javobni yubordi — bugungi variantni ko'rsatamiz
    const today = variantOnDate(new Date(now + 5 * 3600_000).toISOString().slice(0, 10));
    if (today && today !== variant && now >= at(variantDate(today)!, "21:00"))
      return `${msg}\n\n❗️ Bugungi test — <b>${today}</b>. Javobingiz bugungi bo'lsa, xabarni «${today}» deb tahrirlang yoki qayta yuboring.`;
    return msg;
  }
  return natijaMatn(r, late);
}

export function natijaMatn(r: GiperResult, late: boolean): string {
  const lines = [
    `📝 <b>${r.variant} natijangiz: ${r.correct}/45</b>`,
    `1–35: ${r.closed}/35 · 36–45: ${r.open}/10`,
  ];
  // 22:30 gacha to'g'ri javob aytilmaydi (guruhga tarqalmasin); kalit chiqqach — xato bilan birga
  const fmt = (n: number) => (late ? `${n} (${esc(rightAnswer(r.variant, n))})` : String(n));
  if (r.wrong.length) lines.push(`❌ Xato: ${r.wrong.map(fmt).join(", ")}`);
  if (r.missing.length) lines.push(`⚪️ Javobsiz: ${r.missing.join(", ")}`);
  lines.push(late ? "Kalit chiqqandan keyin yuborildi — reytingga kirmaydi." : "22:30 da kalit, tahlil va guruh reytingi chiqadi.");
  return lines.join("\n");
}

export function javobNamuna(variant: string): string {
  return [
    `Javoblarni shunday yuboring (bitta xabarda):`,
    ``,
    `<code>${variant}`,
    `1B 2D 3A 4C … 35D`,
    `36-1948`,
    `37-58`,
    `…`,
    `45-uchdan ikki qismi</code>`,
    ``,
    `1–35 ni ketma-ket harflar bilan ham yozish mumkin: <code>BDAC…</code> (35 harf). Ochiq javoblar — har biri yangi qatorda.`,
  ].join("\n");
}

/** 22:30 dagi guruh reytingi: o'z vaqtida yuborganlar, ball bo'yicha, keyin tezlik. */
export async function giperReyting(variant: string, top = 15): Promise<{ total: number; rows: { name: string; correct: number }[] }> {
  const { data } = await createSupabaseAdmin()
    .from("giper_results")
    .select("name, username, correct, created_at")
    .eq("variant", variant)
    .eq("late", false)
    .order("correct", { ascending: false })
    .order("created_at", { ascending: true });
  const all = (data ?? []) as { name: string | null; username: string | null; correct: number }[];
  return { total: all.length, rows: all.slice(0, top).map((x) => ({ name: x.name || (x.username ? `@${x.username}` : "Talaba"), correct: x.correct })) };
}

// ─────────────── GIPER kunlik quiz (Mac'dagi quiz_yubor.py yuboradi) ───────────────
export const GIPER_CHAT = -1003934488605;
const GIPER_GROUP = 8;
const GIPER_START = "2026-11-25";

type Poll = { poll_id: string; idx: number; correct: number; message_id: number; question: string; options: string[]; explanation: string };

async function isGiperMember(tgId: number): Promise<boolean> {
  const { data } = await createSupabaseAdmin().from("tg_group_members").select("tg_user_id").eq("chat_id", GIPER_CHAT).eq("tg_user_id", tgId).eq("status", "member").maybeSingle();
  return !!data;
}

/** Yuborilgan pollarni kun quiziga yozadi: bot poll_answer'ni shu ro'yxat bo'yicha saqlaydi. */
export async function giperQuizPolls(day: string, polls: Poll[]): Promise<number> {
  const admin = createSupabaseAdmin();
  const { data: old } = await admin.from("group_quizzes").select("id").eq("chat_id", GIPER_CHAT).eq("day", day).limit(1).maybeSingle<{ id: number }>();
  let id = old?.id;
  if (!id) {
    // status 'done': A+ jonli quiz dvigateli (quizTick) bu qatorni yurgizmasin
    const { data, error } = await admin.from("group_quizzes")
      .insert({ chat_id: GIPER_CHAT, group_id: GIPER_GROUP, day, title: `GIPER ${day} quiz`, total: 100, status: "done", ended_at: new Date().toISOString() })
      .select("id").single<{ id: number }>();
    if (error || !data) throw new Error(`group_quizzes: ${error?.message}`);
    id = data.id;
  }
  if (polls.length) {
    const { error } = await admin.from("group_quiz_polls").upsert(polls.map((p) => ({ ...p, quiz_id: id })), { onConflict: "poll_id" });
    if (error) throw new Error(`group_quiz_polls: ${error.message}`);
  }
  return id;
}

/** 22:30 natija posti uchun xom ma'lumot: a'zolar, har kun bo'yicha quiz to'g'ri/javob, G testlari. */
export async function giperNatija() {
  const admin = createSupabaseAdmin();
  const { data: members } = await admin.from("tg_group_members").select("tg_user_id, name, username").eq("chat_id", GIPER_CHAT).eq("status", "member");
  const { data: quizzes } = await admin.from("group_quizzes").select("id, day").eq("chat_id", GIPER_CHAT).gte("day", GIPER_START);
  const dayOf = new Map((quizzes ?? []).map((q) => [Number(q.id), String(q.day)]));
  const quiz: Record<string, Record<string, { ok: number; n: number }>> = {};
  const total: Record<string, number> = {};
  if (dayOf.size) {
    const { data: polls } = await admin.from("group_quiz_polls").select("quiz_id").in("quiz_id", [...dayOf.keys()]);
    for (const p of polls ?? []) total[dayOf.get(Number(p.quiz_id))!] = (total[dayOf.get(Number(p.quiz_id))!] ?? 0) + 1;
    const { data: ans } = await admin.from("group_quiz_answers").select("tg_user_id, is_correct, group_quiz_polls!inner(quiz_id)")
      .in("group_quiz_polls.quiz_id", [...dayOf.keys()])
      .returns<{ tg_user_id: number; is_correct: boolean; group_quiz_polls: { quiz_id: number } }[]>();
    for (const a of ans ?? []) {
      const d = dayOf.get(Number(a.group_quiz_polls.quiz_id))!;
      const r = ((quiz[d] ??= {})[String(a.tg_user_id)] ??= { ok: 0, n: 0 });
      r.n++;
      if (a.is_correct) r.ok++;
    }
  }
  const { data: tests } = await admin.from("giper_results").select("variant, tg_user_id, correct, late");
  return { members: members ?? [], quiz, total, tests: tests ?? [] };
}
