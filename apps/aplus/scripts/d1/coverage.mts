// O'tish darvozasi: kodda chaqiriladigan har RPC ning D1 nusxasi bormi, Supabase Auth/Storage/RLS klienti qayerda ishlatiladi.
// Chiqish kodi 1 — hali tayyor emas (runbook: o'tish faqat 0 bilan). npx tsx scripts/d1/coverage.mts [--list]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { RPCS } from "../../src/lib/d1/rpc";

const src = join(import.meta.dirname, "..", "..", "src");
const files: string[] = [];
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f) && !p.includes("/lib/d1/")) files.push(p); } };
walk(src);
const called = new Map<string, Set<string>>();
const hits = { userClient: new Set<string>(), storage: new Set<string>(), auth: new Set<string>() };
for (const f of files) {
  const s = readFileSync(f, "utf8");
  const rel = f.slice(src.length + 1);
  for (const m of s.matchAll(/\.rpc\(\s*["'`]([a-z_0-9]+)/g)) (called.get(m[1]) ?? called.set(m[1], new Set()).get(m[1])!).add(rel);
  if (/createSupabase\(\)|createBrowserClient|supabase\/client/.test(s)) hits.userClient.add(rel);
  if (/\.storage\.from\(/.test(s)) hits.storage.add(rel);
  if (/\.auth\.(getClaims|getUser|admin|signIn|signOut|verifyOtp|exchangeCodeForSession)/.test(s)) hits.auth.add(rel);
}
const missing = [...called.keys()].filter((n) => !RPCS[n]).sort();
console.log(`RPC: ${called.size} chaqiriladi, ${called.size - missing.length} ko'chirilgan, ${missing.length} qolgan`);
console.log(`Foydalanuvchi klienti (RLS/Auth sessiya): ${hits.userClient.size} fayl · Storage: ${hits.storage.size} fayl · Auth API: ${hits.auth.size} fayl`);
if (process.argv.includes("--list")) {
  console.log("\nQolgan RPC lar:\n" + missing.map((n) => `  ${n}  ← ${[...called.get(n)!].slice(0, 2).join(", ")}`).join("\n"));
  for (const [k, v] of Object.entries(hits)) console.log(`\n${k}:\n  ${[...v].sort().join("\n  ")}`);
}
process.exit(missing.length || hits.userClient.size || hits.storage.size || hits.auth.size ? 1 : 0);
