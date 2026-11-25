-- GIPER test natijalari (25.11.2026, APL-0008). Prodga: npx wrangler d1 execute aplus --remote --file d1/0004_giper_results.sql (egasi ruxsati bilan)
CREATE TABLE IF NOT EXISTS "giper_results" (
  "variant" TEXT NOT NULL,
  "tg_user_id" INTEGER NOT NULL,
  "name" TEXT,
  "username" TEXT,
  "correct" INTEGER NOT NULL,
  "closed" INTEGER NOT NULL,
  "open" INTEGER NOT NULL,
  "answered" INTEGER NOT NULL,
  "late" INTEGER NOT NULL DEFAULT 0 CHECK ("late" IN (0,1)),
  "answers" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("variant", "tg_user_id")
);
