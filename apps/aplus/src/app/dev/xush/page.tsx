// Faqat ishlab chiqish uchun: yangi foydalanuvchi tanishtiruvi (2 sahifa)
import { notFound } from "next/navigation";
import { EXAM_DATE } from "@/lib/plan";
import { Welcome } from "@/app/app/xush/welcome";
import { welcomeQuestion } from "@/app/app/xush/question";

export default async function DevXush() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Welcome q={await welcomeQuestion()} examAt={EXAM_DATE.toISOString()} />;
}
