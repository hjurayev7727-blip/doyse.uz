-- 26.11.2026 (DOY-0027 3e): segment 'doysesiz' — DOYSE botida yo'q A+ foydalanuvchilari (DOYSE «Hammaga» xabarining A+ qismi).
-- SQLite CHECK ni o'zgartirib bo'lmaydi — jadval qayta quriladi (ma'lumot va id lar saqlanadi). DROP TABLE broadcast_recipients ni kaskad bilan
-- o'chiradi (defer_foreign_keys to'xtatmaydi) — shuning uchun avval nusxasi olinadi va oxirida qaytariladi.
-- Prodga (A+ jadvallari doyse bazasida): npx wrangler d1 execute doyse --remote --file apps/aplus/d1/0005_broadcast_doysesiz.sql (egasi ruxsati bilan)
PRAGMA defer_foreign_keys = on;
CREATE TABLE "broadcast_recipients_z" AS SELECT * FROM "broadcast_recipients";
CREATE TABLE "broadcasts_yangi" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "created_by" TEXT,
  "segment" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "button_text" TEXT,
  "button_path" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "total" INTEGER NOT NULL DEFAULT 0,
  "sent" INTEGER NOT NULL DEFAULT 0,
  "failed" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "tested_at" TEXT,
  "started_at" TEXT,
  "finished_at" TEXT,
  "scheduled_at" TEXT,
  "photo_file_id" TEXT,
  "lock_until" TEXT,
  "deleted_count" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("created_by") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK (((length(body) >= 1) AND (length(body) <= 4000))),
  CHECK ((segment IN ('all', 'free', 'premium', 'inactive3', 'not_onboarded', 'no_diagnostic', 'doysesiz'))),
  CHECK ((status IN ('draft', 'tested', 'scheduled', 'sending', 'done', 'deleting', 'deleted')))
);
INSERT INTO "broadcasts_yangi" SELECT * FROM "broadcasts";
DROP TABLE "broadcasts";
ALTER TABLE "broadcasts_yangi" RENAME TO "broadcasts";
CREATE INDEX IF NOT EXISTS "broadcasts_created_idx" ON "broadcasts" (created_at DESC);
INSERT INTO "broadcast_recipients" SELECT * FROM "broadcast_recipients_z";
DROP TABLE "broadcast_recipients_z";
