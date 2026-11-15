"use server";
import { revalidatePath } from "next/cache";
import { track } from "@/lib/analytics";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { finishMock, saveMockAnswer, startMock, startVariantMock } from "@/lib/mock-server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export async function startMockExam() {
  const { supabase, userId } = await requireUser();
  const { data: premium } = await supabase.rpc("is_premium");
  const r = await startMock(userId, Boolean(premium));
  examStartTrack(userId, "random", r);
  if (!r.ok) redirect(`/app/imtihon?xato=${r.reason}`);
  redirect(`/app/imtihon/${r.id}`);
}

export async function startVariant(form: FormData) {
  const { supabase, userId } = await requireUser();
  const n = z.coerce.number().int().min(1).max(99).safeParse(form.get("variant"));
  if (!n.success) redirect("/app/imtihon");
  // v8: tanga bilan ochilgan variant — shu variant uchun Premium kabi (variant_unlocks, 16.11)
  const [{ data: premium }, { data: unlocked }] = await Promise.all([
    supabase.rpc("is_premium"),
    supabase.from("variant_unlocks").select("number").eq("user_id", userId).eq("number", n.data).maybeSingle(),
  ]);
  const r = await startVariantMock(userId, n.data, Boolean(premium) || Boolean(unlocked));
  examStartTrack(userId, "numbered", r);
  if (!r.ok) redirect(`/app/imtihon?xato=${r.reason}`);
  redirect(`/app/imtihon/${r.id}`);
}

export async function saveAnswer(attemptId: string, questionId: number, response: unknown) {
  const { userId } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return { ok: false, reason: "invalid" };
  return saveMockAnswer(userId, attemptId, questionId, response);
}

export async function finishMockExam(attemptId: string) {
  const { userId } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success) redirect("/app/imtihon");
  const r = await finishMock(userId, attemptId);
  revalidatePath("/app"); // Bosh reja yangilansin (mijoz keshi, staleTimes)
  redirect(r.ok ? `/app/imtihon/${attemptId}/natija` : "/app/imtihon");
}

/** Ilovadan chiqish (ko'chirishga qarshi himoya): ≥ 5 soniya — sanaladi, 3-chiqishda urinish shubhali bo'ladi */
export async function recordLeave(attemptId: string, ms: number): Promise<{ leaves: number; flagged: boolean }> {
  const { userId } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isFinite(ms)) return { leaves: 0, flagged: false };
  const { data } = await createSupabaseAdmin().rpc("record_leave", { p_user: userId, p_attempt: attemptId, p_ms: Math.min(Math.round(ms), 2 ** 31 - 1) });
  const r = data as { ok: boolean; leaves?: number; flagged?: boolean } | null;
  return { leaves: r?.leaves ?? 0, flagged: Boolean(r?.flagged) };
}

/** Musobaqa: savol birinchi ko'rilgan vaqt (har savolga vaqt chegarasi shundan hisoblanadi) */
export async function markSeen(attemptId: string, questionId: number): Promise<string | null> {
  const { userId } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return null;
  const { data } = await createSupabaseAdmin().rpc("mark_seen", { p_user: userId, p_attempt: attemptId, p_question: questionId });
  return (data as string | null) ?? null;
}

function examStartTrack(userId: string, variantKind: string, r: { ok: boolean; reason?: string }) {
  if (r.ok) track(userId, "exam.started", { variant_kind: variantKind });
  else if (r.reason === "limit" || r.reason === "premium") track(userId, "limit.reached", { limit_type: "mock", reason: r.reason });
}
