// Ekran → amal qamrovi: v2 ekranlari qaysi amallarni chaqiradi, qaysilari faqat «Boshqa amallar» (umumiy forma) zaxirasida.
//   node apps/admin/scripts/ekranlar.mjs        → docs/ADMIN-EKRANLAR.md
// Ekranda yozilgan amal nomi ro'yxatda (packages/api/src/admin-registry.ts + gateway adm.*) bo'lmasa — xato bilan chiqadi.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const R = new URL("../../../", import.meta.url), SRC = new URL("apps/admin/src/", R);
const EKRAN = { "app/page.tsx": "Bosh sahifa", "lib/home.ts": "Bosh sahifa / To'lovlar", "app/tolovlar/page.tsx": "To'lovlar", "app/odam/[tg]/page.tsx": "Odam kartasi",
  "lib/person.ts": "Odam kartasi", "app/odam/page.tsx": "Odamlar", "app/guruhlar/page.tsx": "Guruhlar va ustozlar", "app/kontent/page.tsx": "Kontent", "app/xabarlar/page.tsx": "Xabarlar",
  "app/statistika/page.tsx": "Statistika", "app/matnlar/page.tsx": "Sozlamalar va matnlar", "app/matnlar/bot/page.tsx": "Bot matnlari", "app/jurnal/page.tsx": "Jurnal",
  "lib/data.ts": "Odamlar", "app/layout.tsx": "Menyu", "app/actions.ts": "Chek rasmi / tasdiq oynasi", "app/_c/BotTexts.tsx": "Bot matnlari",
  // v3 (Mini App darajasi)
  "lib/v3.ts": "Bugun / Pul", "app/_c/Pane.tsx": "Odamlar: yon panel", "app/_c/pacts.ts": "Odam kartasi", "app/seminar/page.tsx": "Seminar va pult / Doska" };
// Ustozlarning dars vositasi: v3 da asosiy pult/doska amallari «Seminar va pult» ekraniga chiqdi; qolgani zaxira formada
const USTOZ = new Set(["Seminar", "Doska", "Vazifalar"]);   // vazifalar (uy vazifasi, quiz, nazorat sanalari) ham dars vositasi

const walk = (d) => readdirSync(d).flatMap((f) => { const p = new URL(f, d); return statSync(p).isDirectory() ? walk(new URL(f + "/", d)) : [p]; });

export function scan() {
  const reg = readFileSync(new URL("packages/api/src/admin-registry.ts", R), "utf8"), sec = readFileSync(new URL("lib/sections.ts", SRC), "utf8");
  const all = new Map();
  const add = (side, list) => { for (const m of list.matchAll(/\{"a":"([^"]+)","t":"([^"]+)","s":"(\w+)","g":"([^"]+)","w":(\d)/g)) all.set(`${side}:${m[1]}`, { side, a: m[1], t: m[2], s: m[3], g: m[4], w: +m[5], on: new Set() }); };
  const i = reg.indexOf("APLUS_AMALLAR");
  add("doyse", reg.slice(0, i)); add("aplus", reg.slice(i));
  for (const m of sec.matchAll(/\{ a: "([^"]+)", t: "([^"]+)", s: "(\w+)", g: "([^"]+)", w: (\d)/g)) all.set(`doyse:${m[1]}`, { side: "doyse", a: m[1], t: m[2], s: m[3], g: m[4], w: +m[5], on: new Set() });
  const bad = [];
  for (const f of walk(SRC).filter((u) => /\.tsx?$/.test(u.pathname) && !/\.test\./.test(u.pathname))) {
    const rel = fileURLToPath(f).split("/apps/admin/src/")[1], name = EKRAN[rel];
    if (!name) continue;
    const txt = readFileSync(f, "utf8"), hits = [];
    for (const m of txt.matchAll(/side: "(doyse|aplus)", a: "([^"]+)"/g)) hits.push([m[1], m[2]]);
    for (const m of txt.matchAll(/side="(doyse|aplus)" a="([^"]+)"/g)) hits.push([m[1], m[2]]);
    for (const m of txt.matchAll(/runAmal\("(doyse|aplus)", "([^"]+)"/g)) hits.push([m[1], m[2]]);
    for (const m of txt.matchAll(/read\("(doyse|aplus)", "([^"]+)"/g)) hits.push([m[1], m[2]]);
    for (const m of txt.matchAll(/\b(doyse|aplus)\("([a-zA-Z.]+)"/g)) hits.push([m[1], m[2]]);
    for (const m of txt.matchAll(/\b(dy|ap)\("([a-zA-Z.]+)"/g)) hits.push([m[1] === "dy" ? "doyse" : "aplus", m[2]]);
    for (const [side, a] of hits) { const x = all.get(`${side}:${a}`); if (x) x.on.add(name); else bad.push(`${rel}: ${side} ${a}`); }
  }
  return { all: [...all.values()], bad: [...new Set(bad)] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { all, bad } = scan();
  if (bad.length) { console.error("Ro'yxatda yo'q amal:\n" + bad.join("\n")); process.exit(1); }
  const onS = all.filter((x) => x.on.size), ust = all.filter((x) => !x.on.size && USTOZ.has(x.g)), rest = all.filter((x) => !x.on.size && !USTOZ.has(x.g));
  const row = (x) => `| ${x.side === "aplus" ? "A+" : "Doyse"} | \`${x.a}\` | ${x.t} | ${x.w ? "o'zgartiradi" : "ko'rish"} | ${[...x.on].join(", ") || "—"} |`;
  const tbl = (L) => ["| Tomon | Amal | Nima | Turi | Ekran |", "|---|---|---|---|---|", ...L.sort((a, b) => a.side.localeCompare(b.side) || a.g.localeCompare(b.g) || a.a.localeCompare(b.a)).map(row)].join("\n");
  writeFileSync(new URL("docs/ADMIN-EKRANLAR.md", R), `# Admin v3: ekran → amal jadvali
YASALGAN — \`node apps/admin/scripts/ekranlar.mjs\` (qo'lda tahrirlamang). Jami ${all.length} amal: ekranda ${onS.length}, ustoz dars vositasi (faqat zaxira) ${ust.length}, faqat zaxira ${rest.length}.
Hech bir amal yo'qolmagan: ekranda bo'lmaganlari ham menyudagi «Boshqa amallar» → umumiy forma (\`/amal/<tomon>/<amal>\`) orqali ishlaydi (tasdiq oynasi + jurnal bilan).

## Ekranlarda (${onS.length})
${tbl(onS)}

## Faqat zaxirada — ustozlarning dars vositasi (8-poll №7: seminar, doska, pult, vazifalar) (${ust.length})
${tbl(ust)}

## Faqat zaxirada — qolganlari (${rest.length})
Bir martalik/eskirgan tuzatishlar, kirish (parol, token), cron qo'lda ishga tushirish, xom eksport va ekranga hali chiqmagan kam ishlatiladigan amallar.
${tbl(rest)}
`);
  console.log(`ekranda ${onS.length}, ustoz vositasi ${ust.length}, faqat zaxira ${rest.length} (jami ${all.length})`);
}
