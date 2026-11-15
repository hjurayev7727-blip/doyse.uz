// scripts/access-prod.sh: prod Access qiymatlari to'liq va to'g'ri bo'lsagina ACC=1 (aks holda prod gateway yopiq chiqadi)
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "access-prod.sh");
const acc = (env) => {
  const root = mkdtempSync(join(tmpdir(), "acc-"));
  mkdirSync(join(root, "scripts"));
  copyFileSync(src, join(root, "scripts/access-prod.sh"));
  if (env !== null) writeFileSync(join(root, "scripts/sinov.env"), env);
  return execFileSync("sh", ["-c", 'ROOT="$1"; . "$ROOT/scripts/access-prod.sh"; printf %s "$ACC"', "sh", root], { env: { PATH: process.env.PATH } }).toString();
};
const T = "ACCESS_TEAM_DOMAIN=jamoa.cloudflareaccess.com\n", A = `PROD_ACCESS_AUD=${"a1".repeat(32)}\n`, E = "PROD_ADMIN_EMAILS=egasi@example.com=1912830573\n";

test("to'liq va to'g'ri — ACC=1", () => assert.equal(acc(T + A + E), "1"));
test("sinov.env yo'q — bo'sh", () => assert.equal(acc(null), ""));
test("faqat sinov qiymatlari (prod qatorlari yo'q) — bo'sh", () => assert.equal(acc(T + `SINOV_ACCESS_AUD=${"a1".repeat(32)}\nSINOV_ADMIN_EMAILS=egasi@example.com=1\n`), ""));
test("AUD noto'g'ri, email Telegram ID siz — bo'sh", () => { assert.equal(acc(T + "PROD_ACCESS_AUD=xyz\n" + E), ""); assert.equal(acc(T + A + "PROD_ADMIN_EMAILS=egasi@example.com\n"), ""); });
