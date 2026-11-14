import { describe, expect, it } from "vitest";
import { pickFromBank, type BankItem } from "@/lib/quiz-bank";

const q = (docs: number[], i: number, darslik = false): BankItem => ({ docs, question: `${docs[0]}-${i}${darslik ? "d" : ""}`, options: ["a", "b", "c", "d"], correct: 0, explanation: null, darslik });
const pool = [...Array.from({ length: 10 }, (_, i) => q([34], i)), ...Array.from({ length: 10 }, (_, i) => q([35], i)), ...Array.from({ length: 6 }, (_, i) => q([34, 35], i, true)), q([2], 0)];

describe("pickFromBank", () => {
  it("faqat kun hujjatlari, teng taqsimlangan", () => {
    const got = pickFromBank([34, 35], new Set(), "2026-11-04", 20, pool);
    expect(got).toHaveLength(20);
    expect(got.every((x) => x.docs.some((d) => d === 34 || d === 35))).toBe(true);
    expect(got.filter((x) => x.darslik)).toHaveLength(6);
  });
  it("berilgan savol qaytmaydi, tartib barqaror", () => {
    const asked = new Set(["34-0", "35-0"]);
    const a = pickFromBank([34, 35], asked, "k", 20, pool), b = pickFromBank([34, 35], asked, "k", 20, pool);
    expect(a.map((x) => x.question)).toEqual(b.map((x) => x.question));
    expect(a.some((x) => asked.has(x.question))).toBe(false);
  });
});
