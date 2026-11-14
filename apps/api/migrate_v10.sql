-- DOYSE v9 -> v10 migratsiyasi (jonli D1 da BIR MARTA bajariladi). Mavjud ma'lumotlarga tegmaydi.
-- Telegram foydalanuvchilari: talaba (r='s') yoki o'qituvchi (r='t')
CREATE TABLE IF NOT EXISTS tg_user (
  tg INTEGER PRIMARY KEY, r TEXT NOT NULL DEFAULT 's', lang TEXT NOT NULL DEFAULT 'uz',
  phone TEXT, gr TEXT, name TEXT, pk TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS tg_user_gr ON tg_user(gr);
CREATE UNIQUE INDEX IF NOT EXISTS tg_user_pk ON tg_user(pk) WHERE pk IS NOT NULL;
-- Guruhlarning Telegram chatlari (shtab tugmasi bilan post qilinadi)
CREATE TABLE IF NOT EXISTS tg_chat (gr TEXT PRIMARY KEY, chat INTEGER NOT NULL, title TEXT, ts INTEGER);
