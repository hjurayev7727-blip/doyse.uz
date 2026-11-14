import type { EditableQuestion } from "./editor";

export const EDIT_COLS = "id, type, stem, context, payload, answer, explanation, source_note, difficulty, status, version";
type Raw = { id: number; type: string; stem: string; context: string | null; payload: unknown; answer: unknown; explanation: string | null; source_note: string | null; difficulty: number; status: string; version: number };

/** Bazadagi savol → tahrirlash formasi qiymatlari (kontent sahifasi va admin shikoyatlarida bir xil) */
export function toEditable(q: Raw): EditableQuestion {
  const p = (q.payload ?? {}) as Record<string, unknown>;
  const a = (q.answer ?? {}) as Record<string, unknown>;
  return {
    id: q.id, version: q.version, type: q.type, stem: q.stem, context: q.context,
    options: Array.isArray(p.options) && typeof a.index === "number" ? (p.options as string[]) : null,
    statements: Array.isArray(p.statements) ? (p.statements as string[]) : null,
    correct: typeof a.index === "number" ? a.index : null,
    kind: q.type === "open" ? String(p.kind) : null,
    accepted: Array.isArray(a.accepted) ? (a.accepted as string[]) : null,
    show: typeof a.show === "string" ? a.show : null,
    explanation: q.explanation, source_note: q.source_note, difficulty: q.difficulty, status: q.status,
    readonlyStructure: q.type === "matching" || q.type === "ordering" || q.type === "multi"
      ? "Moslashtirish/tartiblash tuzilmasi bu yerda tahrirlanmaydi — matn, izoh, qiyinlik va holatni o'zgartirish mumkin."
      : null,
  };
}
