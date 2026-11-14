import { describe, expect, it } from "vitest";
import { toGame, toLesson } from "@/app/api/doyse/oyin";
import { forecast } from "@/lib/readiness";

const Q = (o: Record<string, unknown>) => ({ id: 1, stem: "S", context: null, explanation: "izoh", source_note: "JK", ...o }) as Parameters<typeof toGame>[0][number];

describe("toGame — A+ savoli → DOYSE o'yin ma'lumoti", () => {
  it("bitta javobli va bo'sh joyli savol — viktorina; kazus, ko'p javobli va ochiq — o'yinga kirmaydi", () => {
    const g = toGame([
      Q({ id: 1, type: "single", payload: { options: ["a", "b", "c"] }, answer: { index: 2 } }),
      Q({ id: 2, type: "fill_blank", payload: { options: ["x", "y"] }, answer: { index: 0 } }),
      Q({ id: 3, type: "case", payload: { options: ["a", "b"] }, answer: { index: 0 } }),
      Q({ id: 4, type: "multi", payload: { options: ["a", "b"] }, answer: { indexes: [0, 1] } }),
      Q({ id: 5, type: "open", payload: { kind: "term" }, answer: { accepted: ["x"], show: "x" } }),
      Q({ id: 6, type: "single", payload: { options: ["a"] }, answer: { index: 0 } }),   // bitta variant — yaroqsiz
      Q({ id: 7, type: "single", payload: { options: ["a", "b"] }, answer: { index: 5 } }),   // javob indeksi yo'q — yaroqsiz
    ]);
    expect(g.q).toEqual([{ id: 1, q: "S", o: ["a", "b", "c"], c: 2, e: "izoh", s: "JK" }, { id: 2, q: "S", o: ["x", "y"], c: 0, e: "izoh", s: "JK" }]);
    expect(g.p).toEqual([]);
    expect(g.o).toEqual([]);
  });
  it("moslashtirish — juftlar (map bo'yicha), tartiblash — to'g'ri ketma-ketlik", () => {
    const g = toGame([
      Q({ id: 8, type: "matching", payload: { left: ["1-m", "4-m"], right: ["Til", "Tavsif"] }, answer: { map: [1, 0] } }),
      Q({ id: 9, type: "ordering", payload: { items: ["Qonun", "Konstitutsiya", "Farmon"] }, answer: { order: [1, 0, 2] } }),
      Q({ id: 10, type: "ordering", payload: { items: ["a", "b"] }, answer: { order: [1, 0] } }),   // 3 tadan kam — o'tkaziladi
    ]);
    expect(g.p).toEqual([["1-m", "Tavsif"], ["4-m", "Til"]]);
    expect(g.o).toEqual([{ id: 9, title: "S", items: ["Konstitutsiya", "Qonun", "Farmon"], years: ["1", "2", "3"] }]);
  });
});

describe("toLesson — konspekt → qisqa dars kartalari", () => {
  it("sarlavhalar bo'yicha bo'linadi, markdown belgilari olib tashlanadi", () => {
    expect(toLesson("## Asosiy qonun\n**1992**-yil\n\n## Til\n4-modda", "T")).toEqual([["Asosiy qonun", "1992-yil"], ["Til", "4-modda"]]);
  });
  it("sarlavhasiz matn — bitta karta, ko'pi bilan 6 ta", () => {
    expect(toLesson("oddiy matn", "Mavzu")).toEqual([["Mavzu", "oddiy matn"]]);
    expect(toLesson(Array.from({ length: 9 }, (_, i) => `# H${i}\nb`).join("\n"), "T")).toHaveLength(6);
  });
});

describe("forecast — prognoz bali", () => {
  const rows = [{ title: "a", answered: 100, correct: 80 }];   // readiness: 80% → 60 ball
  it("variant yo'q — mashq readiness; 20 javobdan kam ham bo'lsa — null", () => {
    expect(forecast([], rows)).toBe(60);
    expect(forecast([], [{ title: "a", answered: 5, correct: 5 }])).toBeNull();
  });
  it("oxirgi 3 variant 70% + mashq 30%", () => {
    expect(forecast([50, 40, 30, 10], rows)).toBe(Math.round(40 * 0.7 + 60 * 0.3));
    expect(forecast([50], [])).toBe(50);
  });
});
