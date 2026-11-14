"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { requirePerm } from "@/lib/auth";
import { botApi } from "@/lib/bot/server";
import { BC_COLS, deleteBatch, runBatch, sendOne, uploadPhoto, type BatchResult, type Broadcast, type DeleteResult } from "@/lib/broadcast-server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const SEGMENTS = ["all", "free", "premium", "inactive3", "not_onboarded", "no_diagnostic"] as const;
const Draft = z.object({
  segment: z.enum(SEGMENTS),
  body: z.string().trim().min(1, "Matn bo‘sh").max(3500, "Matn juda uzun"),
  button_text: z.string().trim().max(40).optional().transform((v) => v || null),
  button_path: z.string().trim().max(200).regex(/^\/app(\/|$|\?)/, "Tugma yo‘li /app bilan boshlansin").optional().or(z.literal("")).transform((v) => v || null),
});

export type DraftState = { ok: boolean; message: string; id?: number; total?: number; tested?: boolean } | null;
const refresh = () => revalidatePath("/admin/xabar");

/** Qoralamani saqlash (yangi yoki mavjud); «test» bo'lsa — adminning o'ziga namuna yuboriladi */
export async function saveBroadcast(_prev: DraftState, form: FormData): Promise<DraftState> {
  const { userId, profile } = await requirePerm("broadcast");
  const d = Draft.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  if (!d.success) return { ok: false, message: d.error.issues[0]?.message ?? "Ma’lumot noto‘g‘ri" };
  if (Boolean(d.data.button_text) !== Boolean(d.data.button_path)) return { ok: false, message: "Tugma uchun nom va yo‘lni birga yozing" };
  const test = form.get("intent") === "test";
  const id = Number(form.get("id") ?? 0) || null;
  const admin = createSupabaseAdmin();
  let photo = String(form.get("photo_file_id") ?? "") || null;
  if (form.get("remove_photo") === "1") photo = null;
  const file = form.get("photo");
  if (file instanceof File && file.size > 0) {
    if (!profile.telegram_id) return { ok: false, message: "Rasm yuklash uchun profilingiz Telegram’ga bog‘langan bo‘lishi kerak" };
    if (file.size > 5 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) return { ok: false, message: "Rasm: JPG/PNG/WebP, 5 MB gacha" };
    try { photo = await uploadPhoto(Number(profile.telegram_id), file, "📎 Ommaviy xabar rasmi (saqlandi)"); } catch (e) { return { ok: false, message: (e as Error).message }; }
  }
  if (photo && d.data.body.length > 1000) return { ok: false, message: "Rasmli xabar matni 1000 belgidan oshmasin" };
  if (test) {
    const api = botApi();
    if (!api || !profile.telegram_id) return { ok: false, message: "Namuna uchun profilingiz Telegram’ga bog‘langan bo‘lishi kerak" };
    try { await sendOne(api, Number(profile.telegram_id), { ...d.data, photo_file_id: photo }, "🧪 <i>Namuna</i>\n\n"); } catch (e) { return { ok: false, message: `Telegram rad etdi: ${(e as Error).message.slice(0, 120)}` }; }
  }
  const { data: cnt } = await admin.rpc("broadcast_count", { p_segment: d.data.segment });
  const row = { ...d.data, photo_file_id: photo, total: Number(cnt ?? 0), status: test ? "tested" : "draft", tested_at: test ? new Date().toISOString() : null, scheduled_at: null };
  const res = id
    ? await admin.from("broadcasts").update(row).eq("id", id).in("status", ["draft", "tested", "scheduled"]).select("id").maybeSingle<{ id: number }>()
    : await admin.from("broadcasts").insert({ ...row, created_by: userId }).select("id").single<{ id: number }>();
  if (res.error || !res.data) return { ok: false, message: res.error?.message ?? "Bu xabar allaqachon yuborilgan" };
  refresh();
  return { ok: true, id: res.data.id, total: row.total, tested: test, message: test ? "Namuna Telegram’ingizga yuborildi. Ko‘rib chiqing, keyin yuboring yoki vaqtini belgilang." : "Qoralama saqlandi" };
}

/** Hozir yuborish yoki belgilangan vaqtga rejalashtirish (faqat namuna yuborilgan xabar) */
export async function scheduleBroadcast(id: number, at: string | null): Promise<{ ok: boolean; message: string }> {
  const { userId } = await requirePerm("broadcast");
  const when = at ? new Date(`${at}:00+05:00`) : new Date();
  if (Number.isNaN(when.getTime())) return { ok: false, message: "Vaqt noto‘g‘ri" };
  const { data } = await createSupabaseAdmin().from("broadcasts").update({ status: "scheduled", scheduled_at: when.toISOString() })
    .eq("id", id).in("status", ["tested", "scheduled"]).select("id").maybeSingle();
  if (!data) return { ok: false, message: "Avval o‘zingizga namuna yuboring" };
  await logAdmin(userId, "broadcast_schedule", id, { at: at ?? "hozir" });
  refresh();
  return { ok: true, message: at ? `Rejalashtirildi: ${at.replace("T", " ")}` : "Yuborish boshlandi" };
}

/** Rejani bekor qilish — namuna holatiga qaytadi */
export async function unscheduleBroadcast(form: FormData) {
  const { userId } = await requirePerm("broadcast");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  await createSupabaseAdmin().from("broadcasts").update({ status: "tested", scheduled_at: null }).eq("id", id).eq("status", "scheduled");
  await logAdmin(userId, "broadcast_unschedule", id);
  refresh();
}

/** Yuborish sikli (sahifa ochiq turganda tezroq; yopilsa — fonda davom etadi) */
export async function sendBatch(id: number): Promise<BatchResult> {
  const { userId } = await requirePerm("broadcast");
  const r = await runBatch(id, userId);
  if (r.done) refresh();
  return r;
}

export async function deleteSentBatch(id: number): Promise<DeleteResult> {
  const { userId } = await requirePerm("broadcast");
  const r = await deleteBatch(id, userId);
  if (r.done) refresh();
  return r;
}

export async function deleteDraft(form: FormData) {
  const { userId } = await requirePerm("broadcast");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  await createSupabaseAdmin().from("broadcasts").delete().eq("id", id).in("status", ["draft", "tested", "scheduled"]);
  await logAdmin(userId, "broadcast_draft_delete", id);
  refresh();
}

export async function duplicateBroadcast(form: FormData) {
  const { userId } = await requirePerm("broadcast");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const admin = createSupabaseAdmin();
  const { data: b } = await admin.from("broadcasts").select(BC_COLS).eq("id", id).maybeSingle<Broadcast>();
  if (!b) return;
  await admin.from("broadcasts").insert({ created_by: userId, segment: b.segment, body: b.body, button_text: b.button_text, button_path: b.button_path, photo_file_id: b.photo_file_id, total: b.total, status: "draft" });
  refresh();
}
