import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { gradeGiper, rightAnswer, variantDate, variantOf, type GiperResult } from "@/lib/giper-test";

// Toshkent UTC+5: test 21:00 da chiqadi, kalit 22:30 da — undan keyingi javob reytingga kirmaydi
const at = (sana: string, hm: string) => Date.parse(`${sana}T${hm}:00+05:00`);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type User = { id: number; first_name?: string; last_name?: string; username?: string };

/** Bot shaxsiy chati: «G-NN ...» matni bo'lsa baholab javob matnini qaytaradi, aks holda null. */
export async function giperAnswer(user: User, text: string, now = Date.now()): Promise<string | null> {
  const variant = variantOf(text);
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
    return `ℹ️ <b>${variant}</b> javobingiz avval qabul qilingan: <b>${old?.correct ?? "?"}/45</b>. Birinchi yuborilgani hisoblanadi.`;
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
