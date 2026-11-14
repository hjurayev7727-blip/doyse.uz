import { describeAnswer, type Answer, type Payload, type QuestionType } from "@/lib/questions";

export type PreviewQ = {
  id: number; type: QuestionType; stem: string; context: string | null; payload: Payload; answer: Answer;
  explanation: string | null; source_note: string | null; difficulty: number; source: string;
};

/** Savolning ixcham ko'rinishi (kontent paneli va admin shikoyatlari) */
export function QuestionPreview({ q }: { q: PreviewQ }) {
  const options = "options" in q.payload ? q.payload.options : null;
  const correct = "index" in q.answer ? q.answer.index : -1;
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold text-mute">
        #{q.id} · {q.type} · qiyinlik {q.difficulty} · {q.source === "ai" ? "AI qoralama" : q.source}
      </p>
      {q.context && <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm">{q.context}</p>}
      <p className="font-bold leading-snug">{q.stem}</p>
      {options ? (
        <ol className="space-y-1 text-sm">
          {options.map((o, i) => (
            <li key={i} className={i === correct ? "font-bold text-ok" : ""}>{String.fromCharCode(65 + i)}) {o}{i === correct && " ✓"}</li>
          ))}
        </ol>
      ) : (
        <p className="text-sm">To&apos;g&apos;ri javob: <b className="text-ok">{describeAnswer(q.type, q.payload, q.answer)}</b></p>
      )}
      {q.explanation && <p className="text-sm text-mute">{q.explanation}</p>}
      {q.source_note && <p className="text-xs text-mute">Manba: {q.source_note}</p>}
    </div>
  );
}
