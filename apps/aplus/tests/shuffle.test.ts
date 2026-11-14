import { describe, expect, it } from "vitest";
import type { ClientQuestion } from "@/lib/questions";
import { permutation, shuffleQuestion, toOriginal, toShown } from "@/lib/shuffle";

const q: ClientQuestion = { id: 7, type: "single", stem: "?", context: null, payload: { options: ["a", "b", "c", "d"] }, difficulty: 2 };
const att = "0b0e7d4e-8f8f-4c5a-9a0e-2a1f3c4d5e6f";

describe("shuffle", () => {
  it("deterministik va to'liq aralashma", () => {
    expect(permutation("x", 6)).toEqual(permutation("x", 6));
    expect([...permutation("x", 6)].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const differs = Array.from({ length: 20 }, (_, i) => permutation(`s${i}`, 4).join()).some((p) => p !== "0,1,2,3");
    expect(differs).toBe(true);
  });

  it("ekrandagi tanlov asl variantga qaytadi", () => {
    const shown = shuffleQuestion(q, att);
    const opts = (shown.payload as { options: string[] }).options;
    for (let i = 0; i < 4; i++) {
      const orig = toOriginal({ index: i }, att, q.id, 4) as { index: number };
      expect(["a", "b", "c", "d"][orig.index]).toBe(opts[i]);
      expect(toShown(orig, att, q.id, 4)).toEqual({ index: i });
    }
    const m = toOriginal({ indexes: [0, 2] }, att, q.id, 4) as { indexes: number[] };
    expect(m.indexes.map((i) => ["a", "b", "c", "d"][i])).toEqual([opts[0], opts[2]]);
  });

  it("variantsiz savollar o'zgarmaydi", () => {
    const open: ClientQuestion = { ...q, type: "open", payload: { kind: "number" } as never };
    expect(shuffleQuestion(open, att)).toBe(open);
    expect(toOriginal({ text: "15" }, att, 1, 4)).toEqual({ text: "15" });
  });
});
