import { describe, expect, it } from "vitest";
import KALIT from "@/lib/giper-kalit.json";
import { gradeGiper, looksLikeAnswers, parseAnswers, rightAnswer, variantOf, variantOnDate } from "@/lib/giper-test";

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

  // 08.12: 6 variantda javoblar ABCDABCD… bo'lib qolgan edi — o'qimasdan 35/35 olish mumkin edi (G-05, G-13 o'tib ketgan)
  it("kalit harflari ABCD tartibida aylanmaydi", () => {
    for (const [v, x] of Object.entries(KALIT as Record<string, { k: unknown[] }>)) {
      if (v === "G-05" || v === "G-13") continue;
      expect(x.k.slice(0, 35).join(""), v).not.toContain("ABCDABCDABCD");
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

  it("«G-NN» siz javob ro'yxati (27.11 haqiqiy xabarlar) — test deb taniladi", () => {
    const zulfiya = "1C\n2B\n3C\n4A\n5A\n6B\n7A\n8A\n9A\n10A\n11C\n12B\n13A\n14C\n15A\n16D\n17A\n18D\n19A\n20B\n21B\n22D\n23A\n24A\n25C\n26C\n27D\n28B\n29B\n30A\n31A\n32A\n33A\n34C\n35C\n36.282 ta\n37.1916-yil\n38.7kundan\n39. Urush va tinchlik\n40.10yillik\n41.7 yil\n42.48 soat\n43. 60kun\n44.100ming nafar\n45.bo'g'ini";
    expect(looksLikeAnswers(zulfiya)).toBe(true);
    expect(gradeGiper("G-03", `G-03\n${zulfiya}`).correct).toBe(26);
    expect(looksLikeAnswers("3-test\n" + zulfiya)).toBe(true);
    expect(looksLikeAnswers("35,36 39-savollarga to'g'ri javob berganmanku")).toBe(false);
    expect(looksLikeAnswers("Salom, test qachon?")).toBe(false);
    expect(variantOnDate("2026-11-27")).toBe("G-03");
    expect(variantOnDate("2026-01-01")).toBeNull();
  });
});
