// apps/admin/wrangler.jsonc himoyasi (deploy-admin.sh chaqiradi): sinov paneli hech qachon prod DOYSE/A+ ga bog'lanmasin.
//   node scripts/admin-config.mjs apps/admin/wrangler.jsonc   → xato bo'lsa 1 bilan chiqadi
import { readFileSync } from "node:fs";

export function checkAdminConfig(text) {
  const c = JSON.parse(text.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"));
  const err = [];
  const svc = (x) => Object.fromEntries((x?.services ?? []).map((s) => [s.binding, s.service]));
  const top = svc(c), sin = svc(c.env?.sinov);
  if (c.name !== "doyse-admin") err.push(`prod nomi doyse-admin emas: ${c.name}`);
  if (top.DOYSE !== "doyse-api") err.push(`prod DOYSE → ${top.DOYSE} (kutilgan doyse-api)`);
  if (!c.env?.sinov) err.push("env.sinov yo'q");
  else {
    const s = c.env.sinov;
    if (s.name !== "doyse-admin-sinov") err.push(`sinov nomi doyse-admin-sinov emas: ${s.name}`);
    if (sin.DOYSE !== "doyse-api-sinov") err.push(`sinov DOYSE → ${sin.DOYSE} (faqat doyse-api-sinov bo'lishi mumkin)`);
    // A+: faqat aplus-sinov (alohida sinov bazasi) yoki umuman yo'q + ADMIN_APLUS_OFF=1
    if (sin.APLUS === undefined) { if (s.vars?.ADMIN_APLUS_OFF !== "1") err.push("sinovda A+ bog'lanmagan, lekin ADMIN_APLUS_OFF=1 yo'q"); }
    else if (sin.APLUS !== "aplus-sinov") err.push(`sinov APLUS → ${sin.APLUS} (faqat aplus-sinov bo'lishi mumkin — prod A+ ga yozuv xavfi)`);
    const other = Object.entries(sin).filter(([b]) => b !== "DOYSE" && b !== "APLUS");
    if (other.length) err.push(`sinovda ortiqcha bog'lanish: ${other.map(([b, v]) => `${b}→${v}`).join(", ")}`);
    if (s.vars?.ADMIN_MUHIT !== "sinov") err.push("sinovda ADMIN_MUHIT=sinov yo'q");
    const routes = (s.routes ?? []).map((r) => r.pattern);
    if (routes.length !== 1 || routes[0] !== "admin-sinov.doyse.uz") err.push(`sinov manzili faqat admin-sinov.doyse.uz bo'lishi kerak: ${routes.join(", ") || "yo'q"}`);
    if (s.workers_dev !== false || c.workers_dev !== false) err.push("workers_dev ochiq — Access qulfini aylanib o'tadi");
  }
  return err;
}

if (process.argv[2]) {
  const e = checkAdminConfig(readFileSync(process.argv[2], "utf8"));
  if (e.length) { console.error("❌ apps/admin/wrangler.jsonc:\n  - " + e.join("\n  - ")); process.exit(1); }
  console.log("✓ admin sozlamasi: sinov → doyse-api-sinov + aplus-sinov; prod → doyse-api");
}
