import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { examDate } from "@/lib/exam-date";
import { finishOnboarding } from "./actions";
import { welcomeQuestion } from "./question";
import { Welcome } from "./welcome";

export const metadata: Metadata = { title: "Xush kelibsiz" };

/** Yangi foydalanuvchi tanishtiruvi (bir marta) */
export default async function Xush() {
  const { profile } = await requireUser();
  if (profile.onboarded_at) redirect("/app");
  return <Welcome q={await welcomeQuestion()} examAt={(await examDate()).toISOString()} action={finishOnboarding} />;
}
