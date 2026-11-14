"use server";
import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin-log";
import { z } from "zod";
import { generateAndSave, type GenerateReport } from "@/lib/ai-server";
import { requireRole } from "@/lib/auth";
import { decideReport } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type GenState = { ok: true; report: GenerateReport } | { ok: false; message: string } | null;

const GenInput = z.object({
  doc: z.coerce.number().int().min(1).max(52),
  source: z.string().trim().min(200, "Manba matni kamida 200 belgi bo'lsin (qonun moddalarini joylashtiring)").max(60_000, "Manba matni 60 000 belgidan oshmasin"),
  count: z.coerce.number().int().min(3).max(10),
  types: z.array(z.enum(["single", "fill_blank", "case", "open"])).min(1, "Kamida bitta savol turini tanlang"),
});

export async function generateQuestions(_prev: GenState, form: FormData): Promise<GenState> {
  const { userId } = await requireRole("author", "admin");
  const input = GenInput.safeParse({
    doc: form.get("doc"),
    source: form.get("source"),
    count: form.get("count"),
    types: form.getAll("types"),
  });
  if (!input.success) return { ok: false, message: input.error.issues[0]?.message ?? "Ma'lumot noto'g'ri" };
  const r = await generateAndSave(userId, { documentNumber: input.data.doc, sourceText: input.data.source, count: input.data.count, types: input.data.types });
  if (!r.ok) return { ok: false, message: r.message };
  revalidatePath("/app/kontent");
  return { ok: true, report: r.value };
}

export async function reviewQuestion(form: FormData) {
  const { userId } = await requireRole("reviewer", "admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const decision = z.enum(["publish", "reject"]).parse(form.get("decision"));
  await createSupabaseAdmin()
    .from("questions")
    .update({ status: decision === "publish" ? "published" : "archived", reviewer_id: userId })
    .eq("id", id)
    .in("status", ["draft", "review"]);
  revalidatePath("/app/kontent");
}

export async function resolveReport(form: FormData) {
  const { userId } = await requireRole("reviewer", "admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const decision = z.enum(["accepted", "rejected"]).parse(form.get("decision"));
  // Tasdiqlansa — savol muomaladan olinadi (review), birinchi xabar egasiga +3 kun Premium, botga javob
  await decideReport(userId, id, decision === "accepted");
  revalidatePath("/app/kontent");
  revalidatePath("/admin", "layout");
}

/** Shikoyat qarorini bekor qilish: qayta «ochiq»; savol shu shikoyat sababli yashirilgan bo'lsa — qaytariladi (berilgan bonus qoladi) */
export async function reopenReport(form: FormData) {
  const { userId } = await requireRole("reviewer", "admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  const admin = createSupabaseAdmin();
  const { data: r } = await admin.from("reports").select("question_id, status").eq("id", id).maybeSingle<{ question_id: number; status: string }>();
  if (!r || r.status === "open") return;
  await admin.from("reports").update({ status: "open" }).eq("id", id);
  if (r.status === "accepted") {
    const { count } = await admin.from("reports").select("*", { count: "exact", head: true }).eq("question_id", r.question_id).eq("status", "accepted");
    if (!count) await admin.from("questions").update({ status: "published" }).eq("id", r.question_id).eq("status", "review");
  }
  await logAdmin(userId, "report_reopen", id);
  revalidatePath("/admin", "layout");
  revalidatePath("/app/kontent");
}
