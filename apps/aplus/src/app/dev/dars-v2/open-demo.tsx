"use client";
import { QuestionView } from "@/components/question/question-view";
import type { ClientQuestion } from "@/lib/questions";

/** Namuna: uy vazifasidagi yozma (36–45 formatidagi) savol, javob tekshirilgan holatda */
export function OpenDemo({ q, text }: { q: ClientQuestion; text: string }) {
  return (
    <div className="card">
      <QuestionView question={q} response={{ text }} onChange={() => {}} reveal={{ accepted: [text.toLowerCase()], show: text }} disabled />
      <div className="mt-4 space-y-2">
        <p className="font-bold text-ok">To‘g‘ri! ✓</p>
        <p className="rounded-r-xl border-l-4 border-cyan bg-cyan-soft px-4 py-3 text-[15px]">11-modda: fuqarolar yig‘ini «fuqarolar yig‘ini raisining taqdimiga ko‘ra fuqarolar yig‘inining mas’ul kotibini tasdiqlaydi».</p>
      </div>
    </div>
  );
}
