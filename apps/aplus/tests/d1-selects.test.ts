// D1 klienti ilovadagi har bir select shaklini tushunadimi: src/ dagi from("jadval")…select("…") (shablonsiz) juftliklari
// bo'sh D1 sxemasida ishga tushiriladi. Xato = shim yoki sxema bo'shlig'i (embed, !hint, ustun nomi).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createD1Client } from "../src/lib/d1/client";
import { RPCS } from "../src/lib/d1/rpc";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

const src = join(__dirname, "..", "src");
const files: string[] = [];
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f) && !p.includes("/lib/d1/")) files.push(p); } };
walk(src);
// Postgres'da ham yo'q (YAGONA_ID=1 bo'lgandagina, yagona tizim keyin qo'shadi) — xato ikkala tomonda bir xil
const ABSENT = new Set(["people", "memberships"]);
const pairs = new Map<string, string>();
for (const f of files) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/\.from\(\s*"([a-z_0-9]+)"\s*\)\s*\.select\(\s*(["'`])((?:(?!\2)[^$])*?)\2/g)) if (!ABSENT.has(m[1])) pairs.set(`${m[1]}|${m[3]}`, f.slice(src.length + 1));
}

describe("D1 klienti: ilovadagi select shakllari", () => {
  it(`${pairs.size} ta noyob (jadval, select) juftligi xatosiz bajariladi`, async () => {
    const db = createD1Client(sqliteSql(createD1TestDb()), RPCS);
    const bad: string[] = [];
    for (const [k, where] of pairs) {
      const [t, sel] = k.split("|");
      const { error } = await db.from(t).select(sel).limit(1);
      if (error) bad.push(`${t}.select(${sel}) [${where}]: ${error.message}`);
    }
    expect(bad).toEqual([]);
    expect(pairs.size).toBeGreaterThan(200);
  });
});
