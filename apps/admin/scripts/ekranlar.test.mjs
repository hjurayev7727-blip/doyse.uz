// Ekranlarda yozilgan har amal nomi ro'yxatda bor (xato nom — tugma ishlamay qoladi); docs jadvali eskirmagan.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { scan } from "./ekranlar.mjs";

test("ekrandagi amallar ro'yxatda bor", () => {
  const { all, bad } = scan();
  assert.deepEqual(bad, []);
  assert.ok(all.filter((x) => x.on.size).length > 150, "ekranlarda 150+ amal");
});
test("docs/ADMIN-EKRANLAR.md yangi (node apps/admin/scripts/ekranlar.mjs)", () => {
  const { all } = scan(), doc = readFileSync(new URL("../../../docs/ADMIN-EKRANLAR.md", import.meta.url), "utf8");
  assert.ok(doc.includes(`Jami ${all.length} amal: ekranda ${all.filter((x) => x.on.size).length},`));
});
