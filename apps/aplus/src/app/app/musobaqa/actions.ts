"use server";
import { track } from "@/lib/analytics";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { questionExpired } from "@/lib/anti-cheat";
import { saveMockAnswer } from "@/lib/mock-server";
import type { Response } from "@/lib/questions";
import { toOriginal } from "@/lib/shuffle";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export async function joinContest(form: FormData) {
  const { supabase, userId } = await requireUser();
  const id = z.coerce.number().int().positive().safeParse(form.get("id"));
  if (!id.success) redirect("/app/musobaqa");
  const { data: premium } = await supabase.rpc("is_premium");
  const { data } = await createSupabaseAdmin().rpc("start_contest", { p_user: userId, p_contest: id.data, p_premium: Boolean(premium) });
  const r = data as { ok: boolean; reason?: string } | null;
  if (r?.ok) track(userId, "contest.joined", { contest_id: id.data });
  redirect(r?.ok ? `/app/musobaqa/${id.data}` : `/app/musobaqa/${id.data}?xato=${r?.reason ?? "server"}`);
}

export async function saveContestAnswer(attemptId: string, questionId: number, response: unknown) {
  const { userId } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return { ok: false, reason: "invalid" };
  // Har savolga vaqt chegarasi: savol ko'rilganidan 2 daqiqa o'tgach javob qabul qilinmaydi
  const { data: att } = await createSupabaseAdmin().from("attempts").select("q_seen").eq("id", attemptId).eq("user_id", userId)
    .maybeSingle<{ q_seen: Record<string, string> }>();
  if (questionExpired(att?.q_seen?.[String(questionId)], Date.now())) return { ok: false, reason: "locked" };
  // Variantlar aralashtirilgan musobaqada ekrandagi indeks asl indeksga qaytariladi
  let resp = response;
  if (response && typeof response === "object" && ("index" in response || "indexes" in response)) {
    const admin = createSupabaseAdmin();
    const { data: e } = await admin.from("contest_entries").select("contests(shuffle_options)").eq("attempt_id", attemptId).eq("user_id", userId)
      .maybeSingle<{ contests: { shuffle_options: boolean } | null }>();
    if (e?.contests?.shuffle_options) {
      const { data: q } = await admin.from("questions").select("payload").eq("id", questionId).maybeSingle<{ payload: { options?: string[] } }>();
      const n = q?.payload.options?.length ?? 0;
      if (n) resp = toOriginal(response as Response, attemptId, questionId, n);
    }
  }
  // save_mock_answer egalik, muddat va savol tegishliligini tekshiradi (mock va contest rejimlari)
  return saveMockAnswer(userId, attemptId, questionId, resp);
}

export async function finishContest(attemptId: string) {
  const { userId } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success) redirect("/app/musobaqa");
  const admin = createSupabaseAdmin();
  const { data: entry } = await admin.from("contest_entries").select("contest_id").eq("attempt_id", attemptId).eq("user_id", userId)
    .maybeSingle<{ contest_id: number }>();
  if (!entry) redirect("/app/musobaqa");
  // Faqat yopiladi — baholash va natijalar musobaqa tugagach (finalizeIfEnded)
  await admin.rpc("close_contest_attempt", { p_user: userId, p_attempt: attemptId });
  redirect(`/app/musobaqa/${entry.contest_id}`);
}
