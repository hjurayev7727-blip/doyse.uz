import { describe, expect, it } from "vitest";
import KALIT from "@/lib/giper-kalit.json";
import { gradeGiper, parseAnswers, rightAnswer, variantOf } from "@/lib/giper-test";

const fullText = (v: string) => {
  const k = (KALIT as Record<string, { k: (string | { s: string })[] }>)[v].k;
  return `${v}\n` + k.map((x, i) => `${i + 1}-${typeof x === "string" ? x : x.s}`).join("\n");
};

describe("GIPER test baholash", () => {
  it("variantni taniydi", () => {
    expect(variantOf("G-02\n1B")).toBe("G-02");
    expect(variantOf("g2 1B")).toBe("G-02");
    expect(variantOf("Г-01 ...")).toBe("G-01");
    expect(variantOf("G-99")).toBeNull();
    expect(variantOf("salom")).toBeNull();
  });

  it("barcha variantlarda kalitning o'zi 45/45 oladi", () => {
    for (const v of Object.keys(KALIT)) {
      const r = gradeGiper(v, fullText(v));
      expect(r.correct, `${v} xato: ${r.wrong.join(",")}`).toBe(45);
    }
  });

  it("formatlar: bir qatorda, 35 harf, kirill harflar", () => {
    expect(parseAnswers("G-01 1B 2-d 3.A, 4) С")).toMatchObject({ 1: "B", 2: "D", 3: "A", 4: "C" });
    const p = parseAnswers(`G-01\n${"ABCD".repeat(8)}ABC\n36 - 1948\n43: uchdan ikki qismi`);
    expect(p[1]).toBe("A");
    expect(p[35]).toBe("C");
    expect(p[36]).toBe("1948");
    expect(p[43]).toBe("uchdan ikki qismi");
    // o'nli vergul bo'linmaydi, «1948,37-58» esa ikki javob
    expect(parseAnswers("G-08 36-90,21 foiz\n40-1948,41-58")).toMatchObject({ 36: "90,21 foiz", 40: "1948", 41: "58" });
  });

  it("xato va javobsizlarni ajratadi", () => {
    const r = gradeGiper("G-02", "G-02\n1-B\n2-A\n36-1948-yil");
    expect(r.closed).toBe(1);
    expect(r.open).toBe(1);
    expect(r.wrong).toEqual([2]);
    expect(r.missing).toHaveLength(42);
    expect(rightAnswer("G-02", 2)).toBe("D");
  });
});
