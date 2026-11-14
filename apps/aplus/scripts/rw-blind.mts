// Tekshiruvchi uchun javobsiz nusxa: rewriteNN.json → blindNN.json
import { readFileSync, writeFileSync } from "node:fs";
const nn = process.argv[2].padStart(2, "0");
const rw = JSON.parse(readFileSync(`content/audit/rw/rewrite${nn}.json`, "utf8"));
const items = rw.items.filter((i: any) => i.action === "rewrite" && i.new).map((i: any) => ({ id: i.id, type: i.new.type, stem: i.new.stem, context: i.new.context ?? null, payload: i.new.payload }));
writeFileSync(`content/audit/rw/blind${nn}.json`, JSON.stringify({ items }, null, 1));
console.log(`blind${nn}: ${items.length}`);
