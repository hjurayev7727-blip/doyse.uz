import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import type { WelcomeQuestion } from "./welcome";

/** Tanishtiruvdagi bitta haqiqiy savol (tekshirilgan, «Mahalliy davlat hokimiyati to‘g‘risida»gi Qonun 8¹-modda) */
export const WELCOME_QUESTION_ID = 3628;

export async function welcomeQuestion(): Promise<WelcomeQuestion> {
  const { data: q } = await createSupabaseAdmin().from("questions").select("stem, payload, answer, explanation, source_note").eq("id", WELCOME_QUESTION_ID)
    .maybeSingle<{ stem: string; payload: { options: string[] }; answer: { index: number }; explanation: string; source_note: string | null }>();
  if (!q) throw new Error("welcome question missing");
  // Manba: faqat qonun nomi va tahrir sanasi; modda izohda qoladi
  const note = q.source_note ?? "";
  const law = note.split(/,\s*\d/)[0].replace(/\s*\([^)]*\)\s*$/, "").trim();
  const asOf = note.match(/(\d{2}\.\d{2}\.\d{4}) holatiga/)?.[1];
  // Izoh: bitta jumla (moddaga havola bilan)
  const firstSentence = (q.explanation.match(/^.*?[.!?»](?=\s+[A-ZА-ЯЎҚҒҲ‘“«]|\s*$)/)?.[0] ?? q.explanation).trim();
  return {
    stem: q.stem.replace(/\s*\((“|")[^()]*\)\s*$/, "").trim(),
    options: q.payload.options,
    correct: q.answer.index,
    explanation: firstSentence,
    source: asOf ? `${law} · ${asOf} tahririda` : law,
  };
}
