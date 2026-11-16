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
// Inventarda (docs/ADMIN-INVENTAR.md) hali yo'q yangi server amallari: [amal, nomi, bo'lim, guruh, xavf, fayl, izoh]
const EXTRA = [
  ["exam.set", "Milliy sertifikat imtihoni sanasi", "odamlar", "Sozlamalar", "yoz", "ops.mjs", "bo'sh — o'chiradi; sayt kunlar sanog'i"],
];
for (const [a, t, s, g, x, file, n] of EXTRA) if (!rows.some((r) => r.a === a)) rows.push({ a, t, s, g, w: 1, x, p: params(body(file, a)), n });
const out = `// YASALGAN FAYL — apps/admin/scripts/registry.mjs. Qo'lda tahrirlamang.
// DOYSE admin amallari: a — amal, t — nomi, s — bo'lim, g — guruh, w — yozadimi, x — xavf (pul|xabar|ochir|yoz|pii|""), p — parametrlar, n — izoh.
// Zod yo'q: Worker to'plamiga ham kiradi (admin gateway jurnali w ga qaraydi).
export type DoyseAmal = { a: string; t: string; s: "odamlar" | "kontent" | "xabar" | "nazorat"; g: string; w: 0 | 1; x: "pul" | "xabar" | "ochir" | "yoz" | "pii" | ""; p: string[]; n: string };
export const DOYSE_AMALLAR: DoyseAmal[] = ${JSON.stringify(rows, null, 0).replace(/\},\{/g, "},\n  {").replace(/^\[\{/, "[\n  {").replace(/\}\]$/, "},\n]")};
`;
writeFileSync(new URL("packages/api/src/admin-registry.ts", R), out);
console.log(rows.length, "amal;", rows.filter((r) => r.w).length, "yozadi;", rows.filter((r) => !r.p.length).length, "parametrsiz");

// ---------- A+ : apps/aplus admin server-action'lari (yozuv) ----------
import { readdirSync, existsSync } from "node:fs";
const ap = md.slice(md.indexOf("## 6. A+"));
const apLabel = {}, apNote = {};
for (const ln of ap.split("\n")) {
  const c = ln.split("|").map((x) => x.trim());
  if (c.length < 8 || c[5] !== "W") continue;
  for (const m of `${c[3]} ${c[4]}`.matchAll(/`(?:[\w./-]+ )?(?:→ )?(\w+)`/g)) if (/^[a-z]+[A-Z]\w*$/.test(m[1]) && !apLabel[m[1]]) { apLabel[m[1]] = c[2]; apNote[m[1]] = c[7]; }
}
const AP_SEC = { foydalanuvchilar: "odamlar", tolovlar: "odamlar", promo: "odamlar", tariflar: "odamlar", sozlamalar: "odamlar",
  elonlar: "kontent", musobaqalar: "kontent", "bot-matnlar": "kontent", kontent: "kontent", guruhlar: "xabar", xabar: "xabar", lidlar: "xabar", manbalar: "nazorat" };
const AP_G = { foydalanuvchilar: "Foydalanuvchilar", tolovlar: "To'lovlar", promo: "Promo-kodlar", tariflar: "Tariflar", sozlamalar: "To'lov sozlamalari",
  elonlar: "E'lonlar", musobaqalar: "Musobaqalar", "bot-matnlar": "Bot matnlari", kontent: "Shikoyatlar", guruhlar: "Guruhlar", xabar: "Ommaviy xabar", lidlar: "Lidlar", manbalar: "Manbalar va hamkorlar" };
const apDanger = (s) => /pul|premium|to.lov|narx|karta|payme|hamkor/i.test(s) ? "pul" : /xabar|e.lon|broadcast|ommaviy/i.test(s) ? "xabar" : /o.chir|delete|blok|bekor|arxiv|qaytar/i.test(s) ? "ochir" : "yoz";
const apRows = [];
const apFiles = [...readdirSync(new URL("apps/aplus/src/app/admin/", R)).map((d) => [d, `apps/aplus/src/app/admin/${d}/actions.ts`]), ["kontent", "apps/aplus/src/app/app/kontent/actions.ts"]];
for (const [dir, rel] of apFiles) {
  if (!AP_SEC[dir] || !existsSync(new URL(rel, R))) continue;
  const code = readFileSync(new URL(rel, R), "utf8");
  const fns = [...code.matchAll(/^export async function (\w+)\(([^)]*)\)/gm)];
  for (const [i, m] of fns.entries()) {
    const name = m[1];
    if (dir === "kontent" && !/Report$/.test(name)) continue;   // app/kontent — faqat shikoyat amallari admin'ga tegishli
    const sig = m[2].replace(/\s/g, "");
    const k = /^_\w*:\w+,form:FormData$/.test(sig) ? "prev" : /^form:FormData$/.test(sig) ? "form" : !sig ? "none" : /^id:number,at:/.test(sig) ? "idAt" : /^id:number$/.test(sig) ? "id" : "?";
    const body = code.slice(m.index, fns[i + 1]?.index ?? code.length);
    const f = new Set([...body.matchAll(/\.get(?:All)?\("([a-z_]+)"\)/g)].map((x) => x[1]));
    for (const u of body.matchAll(/\buuid\(form(?:, "([a-z_]+)")?\)/g)) f.add(u[1] ?? "user");
    for (const h of body.matchAll(/\b(\w+)\(form\b/g)) { const hb = code.match(new RegExp(`const ${h[1]} = \\([^)]*\\) =>[^\\n]*`)); if (hb) for (const x of hb[0].matchAll(/\.get\("([a-z_]+)"\)/g)) f.add(x[1]); }
    if (k === "id" || k === "idAt") f.add("id"); if (k === "idAt") f.add("at");
    const t = apLabel[name] ?? name;
    apRows.push({ a: name, t, s: AP_SEC[dir], g: AP_G[dir], w: 1, x: apDanger(`${t} ${apNote[name] ?? ""} ${name}`), p: [...f], n: apNote[name] ?? "", k, d: dir });
  }
}
// O'qish amallari — A+ ichki route'idagi READ (apps/aplus/src/app/api/admin/[amal]/reads.ts) bilan bir xil nomlar
const apReads = [
  ["r.overview", "Bosh sahifa ko'rsatkichlari", "nazorat", "Statistika", []], ["r.find", "Odamni topish (Telegram ID yoki ism)", "odamlar", "Foydalanuvchilar", ["tg", "q"]],
  ["r.bytg", "Telegram ID bo'yicha holat", "odamlar", "Foydalanuvchilar", ["tg"]],
  ["r.counts", "Kutilayotgan ishlar soni", "nazorat", "Statistika", []], ["r.stats", "Umumiy statistika (admin_stats)", "nazorat", "Statistika", []],
  ["r.users", "Foydalanuvchilar ro'yxati (filtr, qidiruv)", "odamlar", "Foydalanuvchilar", ["filter", "q", "offset"]], ["r.user", "Profil kartasi", "odamlar", "Foydalanuvchilar", ["id"]],
  ["r.staff", "Xodimlar", "odamlar", "Foydalanuvchilar", []], ["r.payments", "To'lovlar (holat bo'yicha)", "odamlar", "To'lovlar", ["status"]],
  ["r.requests", "Guruhga yozilish so'rovlari", "xabar", "Guruhlar", ["status"]], ["r.groups", "Guruhlar ro'yxati", "xabar", "Guruhlar", ["archived"]],
  ["r.group", "Guruh a'zolari", "xabar", "Guruhlar", ["id"]], ["r.reports", "Shikoyatlar", "kontent", "Shikoyatlar", ["status"]],
  ["r.leads", "Lidlar", "xabar", "Lidlar", []], ["r.support", "Yordam suhbatlari", "xabar", "Lidlar", []],
  ["r.broadcasts", "Ommaviy xabarlar (qoralama va yuborilgan)", "xabar", "Ommaviy xabar", []], ["r.announcements", "E'lonlar", "kontent", "E'lonlar", []],
  ["r.contests", "Musobaqalar", "kontent", "Musobaqalar", []], ["r.promo", "Promo-kodlar", "odamlar", "Promo-kodlar", []],
  ["r.plans", "Tariflar", "odamlar", "Tariflar", []], ["r.settings", "To'lov va ilova sozlamalari", "odamlar", "To'lov sozlamalari", []],
  ["r.bottexts", "Bot matnlari", "kontent", "Bot matnlari", []], ["r.partners", "Manbalar va hamkorlar", "nazorat", "Manbalar va hamkorlar", []],
  ["r.shares", "Ustozlar ulushi (oyma-oy)", "odamlar", "To'lovlar", ["month"]], ["r.log", "A+ admin jurnali", "nazorat", "Statistika", ["before"]],
  ["r.export", "Foydalanuvchilar eksporti (telefonlar bilan)", "odamlar", "Foydalanuvchilar", ["filter", "q"]],
  ["r.receipt", "Chek rasmi (10 daqiqalik havola)", "odamlar", "To'lovlar", ["id"]], ["r.daily", "14 kunlik tushum", "nazorat", "Statistika", []],
].map(([a, t, s, g, p]) => ({ a, t, s, g, w: 0, x: a === "r.export" || a === "r.user" ? "pii" : "", p, n: "", k: "read", d: "" }));
apRows.push(...apReads);
writeFileSync(new URL("packages/api/src/admin-registry.ts", R), readFileSync(new URL("packages/api/src/admin-registry.ts", R), "utf8") + `
// A+ admin amallari (apps/aplus): w=1 — server-action (k: chaqirish shakli, d: papka), w=0 — ichki route o'qishi
export type AplusAmal = Omit<DoyseAmal, "a"> & { a: string; k: "form" | "prev" | "none" | "id" | "idAt" | "read" | "?"; d: string };
export const APLUS_AMALLAR: AplusAmal[] = ${JSON.stringify(apRows, null, 0).replace(/\},\{/g, "},\n  {").replace(/^\[\{/, "[\n  {").replace(/\}\]$/, "},\n]")};
`);
console.log("A+:", apRows.length, "amal;", apRows.filter((r) => r.w).length, "yozadi;", apRows.filter((r) => r.k === "?").map((r) => r.a));
