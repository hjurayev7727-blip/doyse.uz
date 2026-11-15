// node --test scripts/admin-config.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkAdminConfig } from "./admin-config.mjs";

const real = readFileSync(new URL("../apps/admin/wrangler.jsonc", import.meta.url), "utf8");
test("joriy apps/admin/wrangler.jsonc o'tadi", () => assert.deepEqual(checkAdminConfig(real), []));
test("sinov prod DOYSE ga bog'langan — rad", () => assert.match(checkAdminConfig(real.replace('"service": "doyse-api-sinov"', '"service": "doyse-api"')).join(), /faqat doyse-api-sinov/));
test("sinovga A+ bog'langan — rad", () => assert.match(checkAdminConfig(real.replace('[{ "binding": "DOYSE", "service": "doyse-api-sinov" }]', '[{ "binding": "DOYSE", "service": "doyse-api-sinov" }, { "binding": "APLUS", "service": "aplus" }]')).join(), /ortiqcha/));
test("sinovda A+ o'chirilmagan — rad", () => assert.match(checkAdminConfig(real.replace('"ADMIN_APLUS_OFF": "1"', '"ADMIN_APLUS_OFF": "0"')).join(), /ADMIN_APLUS_OFF/));
test("sinov prod manzilida — rad", () => assert.match(checkAdminConfig(real.replace('"pattern": "admin-sinov.doyse.uz"', '"pattern": "admin.doyse.uz"')).join(), /admin-sinov/));
test("workers.dev ochiq — rad", () => assert.match(checkAdminConfig(real.replace('"workers_dev": false,\n  // DOYSE', '"workers_dev": true,\n  // DOYSE')).join(), /workers_dev/));
