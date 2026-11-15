"use server";
// v8 2-bosqich amallari (16.11): do'kon (DOYSE hamyoni), tanga bilan sinov varianti, do'stlar va juft seriya, asinxron duel, ustozga savol.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { buyItem, COIN_PRICE, isWallet, spendCoins } from "@/lib/doyse-wallet";
import { addFriend, codeOwner, setPair } from "@/lib/social";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const SHOP_IDS = ["fz", "hat", "fr_oltin", "bg"] as const;

export async function buyShop(form: FormData) {
  const { profile } = await requireUser();
  const id = z.enum(SHOP_IDS).safeParse(form.get("id"));
  if (!id.success) redirect("/app/dokon");
  const r = await buyItem(profile.telegram_id, id.data);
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
  const r = await spendCoins(profile.telegram_id, COIN_PRICE.variant);
  if (!isWallet(r)) redirect(`/app/dokon?variant=${n.data}&xato=${r.err}`);
  await admin.from("variant_unlocks").insert({ user_id: userId, number: n.data });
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

/** Duel: do'st uchun yangi (havola orqali) yoki tasodifiy — ochiq duelga qo'shilish, bo'lmasa yangi ochiq duel */
export async function startDuel(form: FormData) {
  const { userId } = await requireUser();
  const admin = createSupabaseAdmin();
  const kind = form.get("kind") === "rand" ? "rand" : "friend";
  let duelId: string | null = null;
  if (kind === "rand") {
    const { data: open } = await admin.from("duels").select("id").is("opponent", null).neq("creator", userId).not("c_correct", "is", null)
      .gt("created_at", new Date(Date.now() - 2 * 86_400_000).toISOString()).order("created_at").limit(1).maybeSingle<{ id: string }>();
    duelId = open?.id ?? null;
  }
  if (!duelId) {
    const { data: qs } = await admin.from("questions").select("id").eq("status", "published").eq("pool", "practice").eq("type", "single").limit(400)
      .returns<{ id: number }[]>();
    const ids = (qs ?? []).map((q) => q.id).sort(() => Math.random() - 0.5).slice(0, 10);
    if (ids.length < 5) redirect("/app/duel?xato=savol");
    const { data: d, error } = await admin.from("duels").insert({ creator: userId, question_ids: ids }).select("id").single<{ id: string }>();
    if (error || !d) redirect("/app/duel?xato=server");
    duelId = d.id;
  }
  const { data: r } = await admin.rpc("start_duel_attempt", { p_user: userId, p_duel: duelId });
  const res = r as { ok: boolean; id?: string; reason?: string } | null;
  if (!res?.ok || !res.id) redirect(`/app/duel?xato=${res?.reason ?? "server"}`);
  redirect(`/app/mashq/s/${res.id}`);
}

/** Do'st yuborgan duelni qabul qilish (havola: /app/duel/<id>) */
export async function acceptDuel(form: FormData) {
  const { userId } = await requireUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/app/duel");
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
