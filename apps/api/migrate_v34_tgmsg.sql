-- v34: DHN guruhi xabar ID lari (kunlik tozalash uchun). Faqat bitta chat.
CREATE TABLE IF NOT EXISTS tg_msg (chat INTEGER NOT NULL, mid INTEGER NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (chat, mid));
CREATE INDEX IF NOT EXISTS tg_msg_ts ON tg_msg (chat, ts);
