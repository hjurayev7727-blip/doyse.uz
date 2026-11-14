// Amallar ro'yxatini yasaydi: docs/ADMIN-INVENTAR.md dagi DOYSE jadvallari + apps/api/src dagi handler tanasidan parametr nomlari.
// Ishga tushirish: node apps/admin/scripts/registry.mjs  → packages/api/src/admin-registry.ts (gitga kiradi; qo'lda tahrirlanmaydi)
import { readFileSync, writeFileSync } from "node:fs";
const R = new URL("../../../", import.meta.url);
const md = readFileSync(new URL("docs/ADMIN-INVENTAR.md", R), "utf8");
const doyse = md.slice(md.indexOf("## 5. DOYSE"), md.indexOf("## 6. A+"));

// Bo'limlar (8-poll, 2-qaror): odamlar — foydalanuvchilar va to'lovlar; kontent; xabar — xabarlar va guruhlar; nazorat — statistika va nazorat
const SEC = { "Foydalanuvchilar": "odamlar", "To'lovlar": "odamlar", "Kontent": "kontent", "Vazifalar": "kontent",
  "Guruhlar": "xabar", "Ustozlar": "xabar", "Ustozlar (sayt)": "xabar", "Xabar yuborish": "xabar", "Bot": "xabar",
  "Statistika": "nazorat", "Seminar": "nazorat", "Doska": "nazorat", "Liga/Arxiv": "nazorat", "Zaxira": "nazorat", "Cron (qo'lda)": "nazorat", "Kirish": "nazorat" };
const danger = (rw, note) => rw === "R" ? (/telefon|shaxsiy/i.test(note) ? "pii" : "") :
  /PUL/.test(note) ? "pul" : /TG|ommaviy|xabar/i.test(note) ? "xabar" : /XAVFLI|o.chir|qayta yoz|tozala/i.test(note) ? "ochir" : "yoz";

const src = {};
const lines = (file) => (src[file] ??= readFileSync(new URL(`apps/api/src/${file}`, R), "utf8").split("\n"));
// Inventardagi qator raqami eskirishi mumkin — handler fayl ichidan nomi bo'yicha topiladi
const body = (file, a) => {
  const L = lines(file), line = L.findIndex((l) => l.includes(`'${a}'(S`) || l.includes(`'${a}': async`) || l.includes(`'${a}': (S`)) + 1;
  if (!line) return "";
  const out = [L[line - 1]];
  for (let i = line; i < L.length && !/^\s{0,4}(async\s+)?'[\w.]+'\s*\(|^\s{0,4}'[\w.]+'\s*:|^};?\s*$/.test(L[i]); i++) out.push(L[i]);
  return out.join("\n");
};
const SKIP = new Set(["a", "tok", "_au", "_ip", "stok"]);
// Bir daraja ichkariga: handler `f(S, b)` yoki `f(b)` chaqirsa — o'sha fayldagi f ning tanasi ham qo'shiladi (bc.send → bcText)
const helpers = (file, code) => [...code.matchAll(/\b(\w+)\((?:S, )?b[,)]/g)].map((m) => {
  const L = lines(file), i = L.findIndex((l) => new RegExp(`(function ${m[1]}\\b|const ${m[1]} = )`).test(l));
  return i < 0 ? "" : L.slice(i, i + 12).join("\n");
}).join("\n");
const params = (code) => {
  const s = new Set([...code.matchAll(/\bb\.([A-Za-z_]\w*)/g)].map((m) => m[1]));
  for (const m of code.matchAll(/\{([^{}]+)\}\s*=\s*b\b/g)) for (const k of m[1].split(",")) s.add(k.split(/[:=]/)[0].trim());
  return [...s].filter((k) => k && !SKIP.has(k) && /^\w+$/.test(k));
};

let area = "", rows = [];
for (const ln of doyse.split("\n")) {
  const h = ln.match(/^#### (.+?) \(\d+\)$/); if (h) { area = h[1]; continue; }
  const c = ln.split("|").map((x) => x.trim());
  if (!SEC[area] || c.length < 8 || !/^`[\w.]+`$/.test(c[2])) continue;
  const [, label, act, , handler, rw, , note] = c;
  const [file] = handler.split(":");
  rows.push({ a: act.slice(1, -1), t: label, s: SEC[area], g: area, w: rw === "W" ? 1 : 0, x: danger(rw, `${note} ${label}`), p: file ? params(((c) => c + "\n" + helpers(file, c))(body(file, act.slice(1, -1)))) : [], n: note });
}
const out = `// YASALGAN FAYL — apps/admin/scripts/registry.mjs. Qo'lda tahrirlamang.
// DOYSE admin amallari: a — amal, t — nomi, s — bo'lim, g — guruh, w — yozadimi, x — xavf (pul|xabar|ochir|yoz|pii|""), p — parametrlar, n — izoh.
// Zod yo'q: Worker to'plamiga ham kiradi (admin gateway jurnali w ga qaraydi).
export type DoyseAmal = { a: string; t: string; s: "odamlar" | "kontent" | "xabar" | "nazorat"; g: string; w: 0 | 1; x: "pul" | "xabar" | "ochir" | "yoz" | "pii" | ""; p: string[]; n: string };
export const DOYSE_AMALLAR: DoyseAmal[] = ${JSON.stringify(rows, null, 0).replace(/\},\{/g, "},\n  {").replace(/^\[\{/, "[\n  {").replace(/\}\]$/, "},\n]")};
`;
writeFileSync(new URL("packages/api/src/admin-registry.ts", R), out);
console.log(rows.length, "amal;", rows.filter((r) => r.w).length, "yozadi;", rows.filter((r) => !r.p.length).length, "parametrsiz");
