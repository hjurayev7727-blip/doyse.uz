// 04.11 polli: 21:00 jonli quiz — savollar hujjatga bog'langan bank (src/data/quiz-bank.json, content/quiz-*/ dan yig'iladi).
// Prodda bank Storage'dagi materials/quiz/bank.json dan o'qiladi (guruh.ts quizBank), bu JSON — zaxira.
// Guruh kuni qaysi hujjatni o'tsa, o'sha hujjatlarning savollari; shu guruhga avval berilgani qaytarilmaydi.
import bank from "@/data/quiz-bank.json";

export type BankItem = { docs: number[]; question: string; options: string[]; correct: number; explanation: string | null; darslik?: boolean };
export const BUNDLED_BANK = bank as BankItem[];
const ALL = BUNDLED_BANK;

/** Kun kaliti bilan barqaror aralashtirish: bitta quiz davomida har chaqiruvda bir xil tartib */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** docs bo'yicha n ta savol: avval berilmaganlari, hujjatlar orasida teng, darslik ulushi saqlanadi */
export function pickFromBank(docs: number[], asked: Set<string>, key: string, n: number, pool: BankItem[] = ALL): BankItem[] {
  const want = new Set(docs);
  const fresh = pool.filter((q) => q.docs.some((d) => want.has(d)) && !asked.has(q.question));
  const sorted = [...fresh].sort((a, b) => hash(key + a.question) - hash(key + b.question));
  // hujjatlar bo'yicha navbatma-navbat (round-robin), bitta hujjat butun quizni egallamasin
  const groups = new Map<string, BankItem[]>();
  for (const q of sorted) {
    const k = q.darslik ? "d" : String(q.docs[0]);
    groups.set(k, [...(groups.get(k) ?? []), q]);
  }
  const lists = [...groups.values()], out: BankItem[] = [];
  for (let i = 0; out.length < n && lists.some((l) => l.length > i); i++) for (const l of lists) if (l[i] && out.length < n) out.push(l[i]);
  return out;
}

/** Guruhga chiqqan savol matni ("[3/20] " old qo'shimchasi bilan) → bankdagi hujjatlari */
export function bankDocs(question: string, pool: BankItem[] = ALL): number[] {
  const text = question.replace(/^\[\d+\/\d+\]\s*/, "");
  return pool.find((q) => q.question === text)?.docs ?? [];
}
