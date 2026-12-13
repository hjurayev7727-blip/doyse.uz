-- 13.12.2026 (Sultan, D1 limiti): /api/cron/tick har daqiqada «vaqti kelgan, chiqmagan» kanal postlarini so'raydi (src/lib/channel.ts) —
-- indekssiz butun jadval o'qilardi (har daqiqada 220+ qator). Qisman indeks faqat chiqmaganlarni saqlaydi.
-- Prodga (A+ jadvallari doyse bazasida): npx wrangler d1 execute doyse --remote --file apps/aplus/d1/0006_channel_posts_idx.sql
CREATE INDEX IF NOT EXISTS channel_posts_due ON channel_posts (send_at) WHERE sent_at IS NULL;
