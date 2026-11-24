-- A+ D1: Supabase Auth o'rnida (Telegram ID sessiyasi, src/lib/d1/auth.ts).
-- auth_users — eski auth.users dan faqat id, email, app_metadata (telegram_id); parol xeshi va tokenlar ko'chirilmaydi.
CREATE TABLE IF NOT EXISTS auth_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  app_meta TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
-- Bir martalik kirish kodi (generateLink → verifyOtp o'rnida): faqat sha256 xeshi saqlanadi
CREATE TABLE IF NOT EXISTS auth_tokens (
  hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
