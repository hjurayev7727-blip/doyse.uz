// v3 sinov variantlari: agentlar yozgan soha fayllarini (content/v3/<soha>/vNN.json) tekshirish va
// rasmiy formatdagi variantga (35 yopiq + 10 yozma a/b) yig'ish. Sof funksiyalar — skript ham, testlar ham ishlatadi.
import { longestOptionBias } from "@/lib/bias";

export const DOMAINS = ["d1", "d2", "d3", "d4", "d5"] as const;
export type Domain = (typeof DOMAINS)[number];

/** Har bir soha: yopiq savollar soni, shundan "multi" (A–F), qiyinlik taqsimoti [oson, o'rta, qiyin], yozma */
export const DOMAIN_SPEC: Record<Domain, { closed: number; multi: number; mix: [number, number, number]; written: number }> = {
  d1: { closed: 8, multi: 1, mix: [2, 4, 2], written: 2 },
  d2: { closed: 7, multi: 1, mix: [2, 4, 1], written: 2 },
  d3: { closed: 7, multi: 1, mix: [2, 4, 1], written: 2 },
  d4: { closed: 6, multi: 0, mix: [2, 3, 1], written: 2 },
  d5: { closed: 7, multi: 0, mix: [2, 3, 2], written: 2 },
};

export type ClosedItem = {
  type: "single" | "multi";
  difficulty: 1 | 2 | 3;
  stem: string;
  statements?: string[];
  options: string[];
  answer: { index: number } | { indexes: number[] };
  explanation: string;
  source: string;
  document_number: number | null;
  topic?: string;
};
export type WrittenPart = { stem: string; kind: "number" | "article" | "text"; accepted: string[]; show: string; explanation: string; source: string };
export type WrittenItem = { document_number: number | null; topic?: string; a: WrittenPart; b: WrittenPart };
export type DomainFile = { domain: Domain; variant: number; closed: ClosedItem[]; written: WrittenItem[] };

/** Fayldagi muammolar ro'yxati (bo'sh — hammasi to'g'ri) */
export function validateDomainFile(f: DomainFile, expectDomain: Domain, expectVariant: number): string[] {
  const p = `${expectDomain}/v${String(expectVariant).padStart(2, "0")}`;
  const issues: string[] = [];
  const spec = DOMAIN_SPEC[expectDomain];
  if (f.domain !== expectDomain) issues.push(`${p}: domain ${f.domain}`);
  if (f.variant !== expectVariant) issues.push(`${p}: variant ${f.variant}`);
  if (!Array.isArray(f.closed) || f.closed.length !== spec.closed) issues.push(`${p}: yopiq ${f.closed?.length} ≠ ${spec.closed}`);
  if (!Array.isArray(f.written) || f.written.length !== spec.written) issues.push(`${p}: yozma ${f.written?.length} ≠ ${spec.written}`);
  const closed = f.closed ?? [];
  const multi = closed.filter((q) => q.type === "multi");
  if (multi.length !== spec.multi) issues.push(`${p}: multi ${multi.length} ≠ ${spec.multi}`);
  const mix = [1, 2, 3].map((d) => closed.filter((q) => q.difficulty === d).length);
  if (mix.join() !== spec.mix.join()) issues.push(`${p}: qiyinlik ${mix.join("/")} ≠ ${spec.mix.join("/")}`);

  closed.forEach((q, i) => {
    const at = `${p} #${i + 1}`;
    if (!q.stem?.trim()) issues.push(`${at}: stem bo'sh`);
    if (!q.explanation?.trim()) issues.push(`${at}: izoh yo'q`);
    if (!q.source?.trim()) issues.push(`${at}: manba yo'q`);
    if (q.type === "single") {
      if (q.options?.length !== 4) issues.push(`${at}: variantlar ${q.options?.length} ≠ 4`);
      const idx = "index" in q.answer ? q.answer.index : -1;
      if (!(idx >= 0 && idx < 4)) issues.push(`${at}: javob indeksi ${idx}`);
      else if (longestOptionBias(q.options, idx).biased) issues.push(`${at}: to'g'ri javob keskin uzun (bias)`);
      if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) issues.push(`${at}: takroriy variant`);
    } else if (q.type === "multi") {
      if (q.options?.length !== 6) issues.push(`${at}: A–F variantlar ${q.options?.length} ≠ 6`);
      const ix = "indexes" in q.answer ? q.answer.indexes : [];
      if (ix.length < 2 || ix.length > 4 || ix.some((x) => x < 0 || x > 5)) issues.push(`${at}: multi javoblar ${JSON.stringify(ix)}`);
    } else issues.push(`${at}: tur ${String((q as { type: string }).type)}`);
  });
  (f.written ?? []).forEach((w, i) => {
    for (const part of ["a", "b"] as const) {
      const x = w[part];
      const at = `${p} yozma ${i + 1}${part}`;
      if (!x?.stem?.trim()) issues.push(`${at}: stem bo'sh`);
      if (!["number", "article", "text"].includes(x?.kind)) issues.push(`${at}: kind ${x?.kind}`);
      if (!x?.accepted?.length || !x.show?.trim()) issues.push(`${at}: javob yo'q`);
    }
  });
  return issues;
}

/** Bitta variant ichida to'g'ri javoblar A–D bo'yicha qanchalik tekis (max − min) */
export function answerSpread(files: DomainFile[]): number[] {
  const counts = [0, 0, 0, 0];
  for (const f of files) for (const q of f.closed) if (q.type === "single" && "index" in q.answer) counts[q.answer.index]++;
  return counts;
}

export type SlotRef = { domain: Domain; kind: "closed"; index: number } | { domain: Domain; kind: "written"; index: number };

/**
 * Variant tartibi: 1–32 — bitta javobli savollar, osondan qiyinga (sohalar aralash);
 * 33–35 — A–F savollar (d1, d2, d3); 36–45 — yozma (har sohadan 2 ta).
 */
export function variantOrder(files: Record<Domain, DomainFile>): { closed: SlotRef[]; written: SlotRef[] } {
  const singles: (SlotRef & { d: number; k: number })[] = [];
  const multis: SlotRef[] = [];
  DOMAINS.forEach((dom, di) => {
    files[dom].closed.forEach((q, i) => {
      if (q.type === "multi") multis.push({ domain: dom, kind: "closed", index: i });
      else singles.push({ domain: dom, kind: "closed", index: i, d: q.difficulty, k: i * 10 + di });
    });
  });
  singles.sort((x, y) => x.d - y.d || x.k - y.k);
  const written = DOMAINS.flatMap((dom) => files[dom].written.map((_, i) => ({ domain: dom, kind: "written" as const, index: i })));
  return { closed: [...singles.map(({ domain, kind, index }) => ({ domain, kind, index })), ...multis], written };
}
