// Supabase Storage → Cloudflare R2 (receipts, materials, kitob → R2 bucket "aplus-files", kalit "<bucket>/<yo'l>").
// FAQAT reliz sessiyasida, egasining «ha» si bilan (cheklarda shaxsiy ma'lumot bor). O'tish kechasidan OLDIN ishlatiladi;
// qayta ishga tushirilsa davom etadi (manifestda borlari o'tkazib yuboriladi), oxirida o'tish kechasi yana bir marta — yangilari uchun.
//
//   APLUS_R2_COPY=ha SUPABASE_URL=… SUPABASE_SECRET_KEY=… npx tsx scripts/d1/r2-copy.mts --out <repodan tashqari papka> [--bucket receipts] [--dry-run]
//
// Natija: <out>/r2-manifest.json — har fayl: kalit, hajm, sha256. Tekshiruv: --verify (R2 dan tasodifiy 20 tasini qayta yuklab sha256 solishtiradi).
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
if (process.env.APLUS_R2_COPY !== "ha") throw new Error("Faqat reliz sessiyasida: APLUS_R2_COPY=ha");
const url = process.env.SUPABASE_URL, keyS = process.env.SUPABASE_SECRET_KEY;
if (!url || !keyS) throw new Error("SUPABASE_URL va SUPABASE_SECRET_KEY kerak (terminalda, faylga yozilmaydi)");
const out = resolve(arg("--out") ?? "");
const repo = resolve(import.meta.dirname, "..", "..", "..", "..");
if (!arg("--out") || out.startsWith(repo)) throw new Error("--out repodan tashqarida bo'lsin");
const R2 = arg("--r2") ?? "aplus-files";
const dry = process.argv.includes("--dry-run");
const buckets = arg("--bucket") ? [arg("--bucket")!] : ["receipts", "materials", "kitob"];
const sb = createClient(url, keyS, { auth: { persistSession: false } });

mkdirSync(out, { recursive: true });
const mfile = join(out, "r2-manifest.json");
type Entry = { key: string; size: number; sha256: string; type: string };
const manifest: Record<string, Entry> = existsSync(mfile) ? JSON.parse(readFileSync(mfile, "utf8")) : {};
const save = () => writeFileSync(mfile, JSON.stringify(manifest, null, 1));
const wrangler = (args: string[]) => execFileSync("npx", ["wrangler", "r2", "object", ...args, "--remote"], { stdio: ["ignore", "pipe", "inherit"] });

async function list(bucket: string, prefix = ""): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`${bucket}/${prefix}: ${error.message}`);
    for (const o of data ?? []) {
      const p = prefix ? `${prefix}/${o.name}` : o.name;
      if (o.id === null) paths.push(...(await list(bucket, p))); // papka
      else paths.push(p);
    }
    if ((data ?? []).length < 1000) return paths;
  }
}

if (process.argv.includes("--verify")) {
  const keys = Object.keys(manifest).sort(() => Math.random() - 0.5).slice(0, 20);
  let bad = 0;
  for (const k of keys) {
    const f = join(out, "tmp.bin");
    wrangler(["get", `${R2}/${k}`, "--file", f]);
    const h = createHash("sha256").update(readFileSync(f)).digest("hex");
    if (h !== manifest[k].sha256) { bad++; console.error(`FARQ ${k}`); }
    rmSync(f, { force: true });
  }
  console.log(`verify: ${keys.length} ta tekshirildi, ${bad} farq`);
  process.exit(bad ? 1 : 0);
}

let copied = 0, skipped = 0, bytes = 0;
for (const bucket of buckets) {
  const paths = await list(bucket);
  console.log(`${bucket}: ${paths.length} fayl`);
  for (const p of paths) {
    const key = `${bucket}/${p}`;
    if (manifest[key]) { skipped++; continue; }
    if (dry) continue;
    const { data, error } = await sb.storage.from(bucket).download(p);
    if (error || !data) throw new Error(`${key}: ${error?.message}`);
    const buf = Buffer.from(await data.arrayBuffer());
    const f = join(out, "tmp.bin");
    writeFileSync(f, buf);
    wrangler(["put", `${R2}/${key}`, "--file", f, "--content-type", data.type || "application/octet-stream"]);
    rmSync(f, { force: true });
    manifest[key] = { key, size: buf.length, sha256: createHash("sha256").update(buf).digest("hex"), type: data.type };
    copied++;
    bytes += buf.length;
    if (copied % 50 === 0) { save(); console.log(`… ${copied} fayl, ${(bytes / 1e6).toFixed(1)} MB`); }
  }
}
save();
console.log(`r2-copy: ${copied} ko'chirildi, ${skipped} oldin bor edi, ${(bytes / 1e6).toFixed(1)} MB${dry ? " (dry-run: hech narsa yozilmadi)" : ""}`);
