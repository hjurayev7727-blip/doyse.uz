import { describe, expect, it } from "vitest";
import { DOMAIN_SPEC, DOMAINS, validateDomainFile, variantOrder, type ClosedItem, type Domain, type DomainFile } from "@/lib/variants";

const single = (difficulty: 1 | 2 | 3, index = 1): ClosedItem => ({
  type: "single", difficulty, stem: "Savol?", options: ["bir oy", "ikki oy", "uch oy", "to'rt oy"], answer: { index },
  explanation: "Izoh.", source: "SK 1-modda · 01.09.2026 holatiga ko'ra", document_number: 25,
});
const multi = (): ClosedItem => ({
  type: "multi", difficulty: 3, stem: "Qaysilari?", options: ["a", "b", "c", "d", "e", "f"], answer: { indexes: [0, 2, 4] },
  explanation: "Izoh.", source: "Konstitutsiya", document_number: 1,
});
const part = { stem: "?", kind: "number" as const, accepted: ["15"], show: "15", explanation: "x", source: "y" };

function file(domain: Domain, variant = 1): DomainFile {
  const s = DOMAIN_SPEC[domain];
  const closed: ClosedItem[] = [];
  const [e, m, h] = s.mix;
  for (let i = 0; i < e; i++) closed.push(single(1, i % 4));
  for (let i = 0; i < m; i++) closed.push(single(2, (i + 1) % 4));
  for (let i = 0; i < h - s.multi; i++) closed.push(single(3, (i + 2) % 4));
  for (let i = 0; i < s.multi; i++) closed.push(multi());
  return { domain, variant, closed, written: Array.from({ length: s.written }, () => ({ document_number: 25, a: part, b: part })) };
}

describe("validateDomainFile", () => {
  it("to'g'ri fayl — muammosiz", () => {
    for (const d of DOMAINS) expect(validateDomainFile(file(d), d, 1)).toEqual([]);
  });

  it("son, qiyinlik, variantlar, bias va yozma javob tekshiriladi", () => {
    const f = file("d1");
    f.closed[0] = { ...single(1), options: ["ha", "yo'q", "Qonunda belgilangan hollarda sud qarori bilan", "hech qachon"], answer: { index: 2 } };
    f.closed[1] = { ...single(1), options: ["a", "b", "c"] };
    f.written[0] = { ...f.written[0], b: { ...part, accepted: [] } };
    const issues = validateDomainFile(f, "d1", 1).join("\n");
    expect(issues).toMatch(/keskin uzun/);
    expect(issues).toMatch(/variantlar 3 ≠ 4/);
    expect(issues).toMatch(/yozma 1b: javob yo'q/);
    expect(validateDomainFile({ ...file("d4"), closed: file("d4").closed.slice(1) }, "d4", 1).join()).toMatch(/yopiq 5 ≠ 6/);
  });
});

describe("variantOrder", () => {
  it("32 bitta javobli (osondan qiyinga) + 3 ta A–F + 10 yozma", () => {
    const files = Object.fromEntries(DOMAINS.map((d) => [d, file(d)])) as Record<Domain, DomainFile>;
    const o = variantOrder(files);
    expect(o.closed).toHaveLength(35);
    expect(o.written).toHaveLength(10);
    const diffs = o.closed.slice(0, 32).map((r) => files[r.domain].closed[r.index].difficulty);
    expect(diffs).toEqual([...diffs].sort((a, b) => a - b));
    expect(o.closed.slice(32).map((r) => files[r.domain].closed[r.index].type)).toEqual(["multi", "multi", "multi"]);
    expect(o.closed.slice(32).map((r) => r.domain)).toEqual(["d1", "d2", "d3"]);
    // qiyinlik taqsimoti rasmiy ball jadvaliga mos: 10 / 18 / 7
    const all = o.closed.map((r) => files[r.domain].closed[r.index].difficulty);
    expect([1, 2, 3].map((d) => all.filter((x) => x === d).length)).toEqual([10, 18, 7]);
  });
});
