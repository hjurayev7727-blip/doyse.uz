"use server";
// v8 2-bosqich amallari (16.11): do'kon (Doyse hamyoni), tanga bilan sinov varianti, do'stlar va juft seriya, asinxron duel, ustozga savol.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { buyItem, COIN_PRICE, isWallet, SHOP_IDS, spendCoins } from "@/lib/doyse-wallet";
import { DUEL_FREE_DAY } from "@/lib/practice";
import { addFriend, codeOwner, dropFriend, setPair } from "@/lib/social";
import { createSupabaseAdmin } from "@/lib/supabase/server";


export async function buyShop(form: FormData) {
  const { userId, profile } = await requireUser();
  const id = z.enum(SHOP_IDS).safeParse(form.get("id"));
  if (!id.success) redirect("/app/dokon");
  // kalit: forma bilan keladigan bir martalik qiymat (bir bosish — bitta xarid); bo'lmasa — daqiqa ichida takror bosish bitta xarid
  const nonce = z.string().regex(/^[a-z0-9]{8,32}$/).safeParse(form.get("k"));
  const key = `buy_${userId.replace(/-/g, "").slice(0, 16)}_${id.data}_${nonce.success ? nonce.data : Math.floor(Date.now() / 60_000)}`;
  const r = await buyItem(profile.telegram_id, id.data, key);
  revalidatePath("/app", "layout");
  redirect(`/app/dokon?${isWallet(r) ? `ok=${id.data}` : `xato=${r.err}`}`);
}

/** Bepul tarifda yopiq sinov variantini 200 tangaga ochish (abadiy) */
export async function unlockVariant(form: FormData) {
  const { supabase, userId, profile } = await requireUser();
  const n = z.coerce.number().int().min(1).max(99).safeParse(form.get("variant"));
  if (!n.success) redirect("/app/mashq");
  const admin = createSupabaseAdmin();
  const [{ data: v }, { data: own }, { data: premium }] = await Promise.all([
    admin.from("mock_variants").select("number, is_free").eq("number", n.data).maybeSingle<{ number: number; is_free: boolean }>(),
    admin.from("variant_unlocks").select("number").eq("user_id", userId).eq("number", n.data).maybeSingle(),
    supabase.rpc("is_premium"),
  ]);
  if (!v || v.is_free || own || premium) redirect("/app/mashq");
  // Avval tanga, keyin ochish qatori: qator faqat yechilgandan keyin paydo bo'ladi (parallel startVariant bepul ochmasin).
  // Ikki marta bosilsa — kalit bir xil, Doyse ikkinchisini yechmaydi ({ dup: 1 }); qator ikkinchi marta yozilmaydi (birlamchi kalit).
  const r = await spendCoins(profile.telegram_id, COIN_PRICE.variant, `var_${userId.replace(/-/g, "").slice(0, 24)}_${n.data}`);
  if (!isWallet(r)) redirect(`/app/dokon?variant=${n.data}&xato=${r.err}`);
  await admin.from("variant_unlocks").upsert({ user_id: userId, number: n.data }, { onConflict: "user_id,number", ignoreDuplicates: true });
  revalidatePath("/app/mashq");
  redirect(`/app/dokon?ok=variant&variant=${n.data}`);
}

export async function acceptFriend(form: FormData) {
  const { userId } = await requireUser();
  const owner = await codeOwner(String(form.get("code") ?? ""));
  if (!owner || owner.id === userId) redirect("/app/profil");
  await addFriend(userId, owner.id);
  revalidatePath("/app/profil");
  redirect("/app/profil?dost=ok#dostlar");
}

export async function togglePair(form: FormData) {
  const { userId } = await requireUser();
  const other = z.uuid().safeParse(form.get("id"));
  if (!other.success) redirect("/app/profil");
  await setPair(userId, other.data, form.get("on") === "1");
  revalidatePath("/app");
  redirect("/app/profil#dostlar");
}

export async function removeFriend(form: FormData) {
  const { userId } = await requireUser();
  const other = z.uuid().safeParse(form.get("id"));
  if (!other.success) redirect("/app/profil");
  await dropFriend(userId, other.data);
  revalidatePath("/app");
  redirect("/app/profil#dostlar");
}

/** Duel: do'st uchun yangi (havola orqali) yoki tasodifiy — ochiq duelga qo'shilish, bo'lmasa yangi ochiq duel */
/** Bepul tarif: duel kunlik limitga kirmaydi, shuning uchun kuniga DUEL_FREE_DAY ta (yaratish ham, qabul qilish ham) */
async function duelQuotaLeft(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], userId: string): Promise<boolean> {
  const { data: premium } = await supabase.rpc("is_premium");
  if (premium) return true;
  const day0 = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })}T00:00:00+05:00`).toISOString();
  const { count } = await createSupabaseAdmin().from("attempts").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("label", "duel").gte("started_at", day0);
  return (count ?? 0) < DUEL_FREE_DAY;
}

export async function startDuel(form: FormData) {
  const { supabase, userId } = await requireUser();
  const admin = createSupabaseAdmin();
  const kind = form.get("kind") === "rand" ? "rand" : "friend";
  if (!(await duelQuotaLeft(supabase, userId))) redirect("/app/duel?xato=limit");
  const tryStart = async (id: string) => {
    const { data } = await admin.rpc("start_duel_attempt", { p_user: userId, p_duel: id });
    return data as { ok: boolean; id?: string; reason?: string } | null;
  };
  // Tasodifiy: faqat 'rand' turidagi ochiq duellar (do'stga yuborilgani olinmaydi); bir vaqtda band bo'lsa — keyingisi, bo'lmasa yangisi
  if (kind === "rand") {
    const { data: open } = await admin.from("duels").select("id").eq("kind", "rand").is("opponent", null).neq("creator", userId).not("c_correct", "is", null)
      .gt("created_at", new Date(Date.now() - 2 * 86_400_000).toISOString()).order("created_at").limit(3).returns<{ id: string }[]>();
    for (const o of open ?? []) {
      const r = await tryStart(o.id);
      if (r?.ok && r.id) redirect(`/app/mashq/s/${r.id}`);
    }
  }
  const { data: ids } = await admin.rpc("duel_question_ids", { p_n: 10 });
  const qs = (ids ?? []) as number[];
  if (qs.length < 5) redirect("/app/duel?xato=savol");
  const { data: d, error } = await admin.from("duels").insert({ creator: userId, question_ids: qs, kind }).select("id").single<{ id: string }>();
  if (error || !d) redirect("/app/duel?xato=server");
  const res = await tryStart(d.id);
  if (!res?.ok || !res.id) redirect(`/app/duel?xato=${res?.reason ?? "server"}`);
  redirect(`/app/mashq/s/${res.id}`);
}

/** Do'st yuborgan duelni qabul qilish (havola: /app/duel/<id>) */
export async function acceptDuel(form: FormData) {
  const { supabase, userId } = await requireUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/app/duel");
  // allaqachon boshlangan o'z urinishiga qaytish — limitsiz; yangi urinish — kunlik chegara bilan
  const { data: d } = await createSupabaseAdmin().from("duels").select("o_attempt, opponent").eq("id", id.data).maybeSingle<{ o_attempt: string | null; opponent: string | null }>();
  if (!(d?.o_attempt && d.opponent === userId) && !(await duelQuotaLeft(supabase, userId))) redirect(`/app/duel/${id.data}?xato=limit`);
  const { data: r } = await createSupabaseAdmin().rpc("start_duel_attempt", { p_user: userId, p_duel: id.data });
  const res = r as { ok: boolean; id?: string; reason?: string } | null;
  if (!res?.ok || !res.id) redirect(`/app/duel/${id.data}?xato=${res?.reason ?? "server"}`);
  redirect(`/app/mashq/s/${res.id}`);
}

/** Ustozga savol (ilovadan): guruhning savollar ro'yxatiga tushadi, ustoz haftalik ovozli javobda javob beradi */
export async function askTeacherQuestion(form: FormData) {
  const { userId, profile } = await requireUser();
  const body = z.string().trim().min(5).max(800).safeParse(form.get("body"));
  if (!body.success) redirect("/app/dars?savol=qisqa#savol");
  if (!profile.telegram_id) redirect("/app/dars?savol=tg#savol");
  const admin = createSupabaseAdmin();
  // Kuniga 3 ta savol — ustoz ro'yxati to'lib ketmasin
  const day0 = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })}T00:00:00+05:00`).toISOString();
  const { count } = await admin.from("care_questions").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", day0);
  if ((count ?? 0) >= 3) redirect("/app/dars?savol=limit#savol");
  const { data: m } = await admin.from("group_members").select("group_id").eq("user_id", userId).limit(1).maybeSingle<{ group_id: number }>();
  if (!m) redirect("/app/dars");
  const anon = form.get("anon") === "1";
  await admin.from("care_questions").insert({
    group_id: m.group_id, tg_user_id: profile.telegram_id, user_id: userId, body: body.data,
    name: anon ? "Anonim" : profile.full_name.slice(0, 120) || "Talaba",
  });
  revalidatePath("/app/dars");
  redirect("/app/dars?savol=ok#savol");
}

export async function voteQuestion(form: FormData) {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().safeParse(form.get("id"));
  if (!id.success) redirect("/app/dars");
  const admin = createSupabaseAdmin();
  const { data: q } = await admin.from("care_questions").select("group_id").eq("id", id.data).maybeSingle<{ group_id: number }>();
  const { data: m } = q ? await admin.from("group_members").select("group_id").eq("user_id", userId).eq("group_id", q.group_id).maybeSingle() : { data: null };
  if (!m) redirect("/app/dars");
  const { error } = await admin.from("care_question_votes").insert({ question_id: id.data, user_id: userId });
  if (error) await admin.from("care_question_votes").delete().eq("question_id", id.data).eq("user_id", userId);   // ikkinchi bosish — qaytarib olish
  revalidatePath("/app/dars");
  redirect("/app/dars#savol");
}
