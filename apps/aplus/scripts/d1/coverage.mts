// O'tish darvozasi: kodda chaqiriladigan har RPC ning D1 nusxasi bormi; supabase.auth / storage ning
// ishlatilayotgan har metodi D1 klientida (src/lib/d1/auth.ts, storage.ts) bormi. RLS — src/lib/d1/rls.ts.
// Chiqish kodi 1 — hali tayyor emas (runbook: o'tish faqat 0 bilan). npx tsx scripts/d1/coverage.mts [--list]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { RPCS } from "../../src/lib/d1/rpc";

const src = join(import.meta.dirname, "..", "..", "src");
const files: string[] = [];
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f) && !p.includes("/lib/d1/")) files.push(p); } };
walk(src);
const called = new Map<string, Set<string>>();
// D1 klientida bor metodlar; Google (signInWithOAuth/exchangeCodeForSession) faylda D1 tarmog'i bo'lsa joiz (src/lib/d1/google.ts)
const AUTH_OK = new Set(["getClaims", "getUser", "signOut", "verifyOtp", "admin.getUserById", "admin.createUser", "admin.generateLink"]);
const AUTH_WARN = new Set(["signInWithOAuth", "exchangeCodeForSession"]);
const STORAGE_OK = new Set(["upload", "remove", "download", "createSignedUrl", "createSignedUrls", "getPublicUrl"]);
const bad = { auth: new Map<string, Set<string>>(), storage: new Map<string, Set<string>>(), browser: new Set<string>() };
const warn = new Map<string, Set<string>>();
const add = (m: Map<string, Set<string>>, k: string, f: string) => (m.get(k) ?? m.set(k, new Set()).get(k)!).add(f);
for (const f of files) {
  const s = readFileSync(f, "utf8");
  const rel = f.slice(src.length + 1);
  const d1Branch = /dbMode\(\) === "d1"|if \(d1\)/.test(s); // Supabase chaqiruvi yonida D1 yo'li bor
  for (const m of s.matchAll(/\.rpc\(\s*["'`]([a-z_0-9]+)/g)) (called.get(m[1]) ?? called.set(m[1], new Set()).get(m[1])!).add(rel);
  for (const m of s.matchAll(/\.auth\.(admin\.)?([a-zA-Z]+)\(/g)) {
    const k = `${m[1] ?? ""}${m[2]}`;
    if (k === "uid") continue; // SQL matnidagi auth.uid()
    if (AUTH_WARN.has(k)) { if (!d1Branch) add(warn, k, rel); } else if (!AUTH_OK.has(k)) add(bad.auth, k, rel);
  }
  for (const m of s.matchAll(/storage\s*\.from\([^)]*\)\s*\.([a-zA-Z]+)\(/g)) if (!STORAGE_OK.has(m[1])) add(bad.storage, m[1], rel);
  // Brauzer klienti (createSupabaseBrowser) D1 da yo'q: faqat Google tugmasi ishlatsa — ogohlantirish
  if (/createSupabaseBrowser\(/.test(s) && !rel.startsWith("lib/supabase/")) { if (/signInWithOAuth/.test(s)) { if (!d1Branch) add(warn, "brauzer klienti (Google)", rel); } else bad.browser.add(rel); }
}
const missing = [...called.keys()].filter((n) => !RPCS[n]).sort();
console.log(`RPC: ${called.size} chaqiriladi, ${called.size - missing.length} ko'chirilgan, ${missing.length} qolgan`);
const fmt = (m: Map<string, Set<string>>) => [...m].map(([k, v]) => `${k} ← ${[...v].join(", ")}`).join("; ") || "yo'q";
console.log(`D1 da yo'q auth metodlari: ${fmt(bad.auth)} · storage metodlari: ${fmt(bad.storage)} · brauzer klienti: ${[...bad.browser].join(", ") || "yo'q"}`);
if (warn.size) console.log(`OGOHLANTIRISH (egasi qarori): ${fmt(warn)}`);
if (process.argv.includes("--list")) console.log("\nQolgan RPC lar:\n" + missing.map((n) => `  ${n}  ← ${[...called.get(n)!].slice(0, 2).join(", ")}`).join("\n"));
process.exit(missing.length || bad.auth.size || bad.storage.size || bad.browser.size ? 1 : 0);
