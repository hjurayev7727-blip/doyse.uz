// Eksport papkasini D1 ga yuklash va tekshirish (manifest.json bo'yicha).
//
//   import  <papka> --sqlite <fayl.sqlite>                     — node:sqlite (sandbox/CI mashqi)
//   import  <papka> --wrangler local [--persist-to <papka>]     — wrangler d1 execute --local (d1/wrangler.sinov.jsonc)
//   import  <papka> --wrangler remote --config wrangler.jsonc   — FAQAT reliz sessiyasi, APLUS_D1_REMOTE=ha bilan
//   verify  <papka> …xuddi shu manba bayroqlari…              — har jadval: qatorlar soni + checksum (+ sqlite da qator xeshi)
//   reset   <papka> …                                          — hamma jadval va triggerni o'chiradi (qayta urinish oldidan)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCHEMA } from "../../src/lib/d1/schema.gen";
import type { Row } from "../../src/lib/d1/types";
import { diffStats, statsOf, statsSql, type TableStats } from "./transfer";

const [cmd, dir] = process.argv.slice(2);
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
if (!cmd || !dir) throw new Error("ishlatish: load.mts import|verify <papka> --sqlite <fayl> | --wrangler local|remote");
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as { files: string[]; tables: Record<string, TableStats> };
const sqliteFile = arg("--sqlite");
const wr = arg("--wrangler");
if (wr === "remote" && process.env.APLUS_D1_REMOTE !== "ha") throw new Error("remote D1 ga yozish/o'qish faqat reliz sessiyasida: APLUS_D1_REMOTE=ha");
const config = arg("--config") ?? join(import.meta.dirname, "..", "..", "d1", "wrangler.sinov.jsonc");
const db = arg("--db") ?? "aplus";
const wargs = (extra: string[]) => ["wrangler", "d1", "execute", db, `--${wr}`, "--config", config, ...(arg("--persist-to") ? ["--persist-to", arg("--persist-to")!] : []), ...extra];

async function sqlite() {
  const { DatabaseSync } = await import("node:sqlite");
  return new DatabaseSync(sqliteFile!);
}

const exec1 = async (q: string): Promise<Row[]> => {
  if (sqliteFile) return (await sqlite()).prepare(q).all() as Row[];
  return (JSON.parse(execFileSync("npx", wargs(["--json", "--command", q]), { encoding: "utf8" })) as { results: Row[] }[])[0].results;
};

if (cmd === "reset") {
  const objs = await exec1(`SELECT type, name FROM sqlite_master WHERE type IN ('table','trigger') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'`);
  const drop = ["PRAGMA defer_foreign_keys = true;", ...objs.filter((o) => o.type === "trigger").map((o) => `DROP TRIGGER IF EXISTS "${o.name}";`),
    ...objs.filter((o) => o.type === "table").map((o) => `DROP TABLE IF EXISTS "${o.name}";`)].join("\n");
  if (sqliteFile) (await sqlite()).exec(drop.replace("PRAGMA defer_foreign_keys = true;", "PRAGMA foreign_keys = OFF;"));
  else execFileSync("npx", wargs(["--command", drop, "--yes"]), { stdio: "inherit" });
  console.log(`reset: ${objs.length} obyekt o'chirildi`);
}

if (cmd === "import") {
  const t0 = Date.now();
  // Ikki marta import qilinmasin: bo'sh bo'lmagan bazaga yozilmaydi (avval reset)
  const exists = await exec1(`SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'profiles'`).catch(() => [{ n: 0 }]);
  if (Number(exists[0]?.n)) throw new Error("bazada jadvallar bor — avval: load.mts reset (yoki yangi baza)");
  if (sqliteFile) {
    const s = await sqlite();
    s.exec("PRAGMA foreign_keys = ON;");
    for (const f of manifest.files) {
      // wrangler --file kabi: fayl bitta bo'lak, defer_foreign_keys tranzaksiya oxirida tekshiradi
      s.exec("BEGIN");
      try { s.exec(readFileSync(join(dir, f), "utf8")); s.exec("COMMIT"); } catch (e) { s.exec("ROLLBACK"); throw new Error(`${f}: ${(e as Error).message}`); }
    }
    const fk = s.prepare("PRAGMA foreign_key_check").all();
    if (fk.length) throw new Error(`FK buzilgan: ${JSON.stringify(fk.slice(0, 5))}`);
  } else if (wr) {
    for (const f of manifest.files) {
      console.log(`→ ${f}`);
      execFileSync("npx", wargs(["--file", join(dir, f), "--yes"]), { stdio: "inherit" });
    }
  } else throw new Error("--sqlite yoki --wrangler kerak");
  console.log(`import: ${manifest.files.length} fayl, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

if (cmd === "verify") {
  const bad: string[] = [];
  let rows = 0;
  if (sqliteFile) {
    const s = await sqlite();
    for (const t of Object.keys(SCHEMA)) {
      const got = statsOf(SCHEMA, t, s.prepare(`SELECT * FROM "${t}"`).all() as Row[], true);
      rows += got.rows;
      const d = diffStats(manifest.tables[t], got);
      if (d.length) bad.push(`${t}: ${d.join("; ")}`);
    }
    const au = Number((s.prepare(`SELECT count(*) n FROM auth_users`).get() as Row).n);
    if (au !== manifest.tables.auth_users.rows) bad.push(`auth_users: ${manifest.tables.auth_users.rows} ≠ ${au}`);
  } else if (wr) {
    for (const t of Object.keys(SCHEMA)) {
      const out = execFileSync("npx", wargs(["--json", "--command", statsSql(SCHEMA, t)]), { encoding: "utf8" });
      const r = (JSON.parse(out) as { results: Row[] }[])[0].results[0];
      const got: TableStats = { rows: Number(r.__rows), sums: Object.fromEntries(Object.entries(r).filter(([k]) => k !== "__rows").map(([k, v]) => [k, Number(v ?? 0)])) };
      rows += got.rows;
      const d = diffStats(manifest.tables[t], got);
      if (d.length) bad.push(`${t}: ${d.join("; ")}`);
    }
  }
  console.log(`verify: ${Object.keys(SCHEMA).length} jadval, ${rows} qator — ${bad.length ? `${bad.length} FARQ:\n  ${bad.join("\n  ")}` : "hammasi mos"}`);
  if (bad.length) process.exit(1);
}
