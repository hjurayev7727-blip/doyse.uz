// Tekshirilgan quiz fayllarini (content/quiz-*/…json) hujjat bankiga qo'shadi: src/data/quiz-bank.json (savol matni bo'yicha takrorsiz).
// node scripts/guruh/quiz-bank-build.mjs content/quiz-0411/34-35.json content/quiz-0411/2-3.json …
import fs from "node:fs";
const OUT = "src/data/quiz-bank.json";
const bank = JSON.parse(fs.readFileSync(OUT, "utf8"));
const seen = new Set(bank.map((q) => q.question));
let added = 0;
for (const f of process.argv.slice(2)) {
  for (const q of JSON.parse(fs.readFileSync(f, "utf8"))) {
    if (!Array.isArray(q.docs) || !q.docs.length) throw new Error(`${f}: docs yo'q — «${q.question.slice(0, 40)}»`);
    if (q.options?.length !== 4 || !(q.correct >= 0 && q.correct <= 3)) throw new Error(`${f}: variant/correct xato`);
    if (seen.has(q.question)) continue;
    seen.add(q.question);
    bank.push({ docs: q.docs, question: q.question, options: q.options, correct: q.correct, explanation: q.explanation ?? null, darslik: !!q.darslik });
    added++;
  }
}
fs.writeFileSync(OUT, JSON.stringify(bank, null, 1) + "\n");
console.log(`qo'shildi ${added}, bankda jami ${bank.length}`);
