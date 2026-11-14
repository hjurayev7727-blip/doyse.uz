// Bias/format check: node check.mjs a.json b.json ...
import fs from "node:fs";
const all = process.argv.slice(2).flatMap(f => JSON.parse(fs.readFileSync(f, "utf8")));
const errs = [], pos = [0, 0, 0, 0];
all.forEach((q, i) => {
  const L = q.options.map(o => o.length), mx = Math.max(...L), mn = Math.min(...L), c = q.correct;
  const tag = `#${i + 1}`;
  if (q.options.length !== 4) errs.push(`${tag} variant soni ${q.options.length}`);
  if (!(c >= 0 && c <= 3)) errs.push(`${tag} correct ${c}`); else pos[c]++;
  if (q.question.length > 272) errs.push(`${tag} savol ${q.question.length}>272`);
  if (mx > 95) errs.push(`${tag} variant ${mx}>95`);
  if ((q.explanation || "").length > 190) errs.push(`${tag} izoh ${q.explanation.length}>190`);
  if (L[c] === mx && L.filter(x => x === mx).length === 1) errs.push(`${tag} to'g'ri = yagona eng uzun`);
  if (mx / Math.max(mn, 1) > 1.6) errs.push(`${tag} uzunlik nisbati ${(mx / mn).toFixed(2)}`);
  if (/[а-яё]/i.test(q.question + q.options.join(""))) errs.push(`${tag} kirill harf`);
  if (new Set(q.options).size !== 4) errs.push(`${tag} takror variant`);
});
const longest = all.filter(q => q.options[q.correct].length === Math.max(...q.options.map(o => o.length))).length;
console.log(`jami ${all.length}; o'rinlar A-D ${pos.join("/")}; to'g'ri eng uzun (teng bilan) ${longest}`);
console.log(errs.length ? errs.join("\n") : "XATO YO'Q");
