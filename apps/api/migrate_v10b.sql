-- DOYSE v10, 4-bosqich (freemium) — jonli D1 da BIR MARTA. Mavjud ma'lumotga tegmaydi.
-- Obuna: talaba profili (prog kaliti) bo'yicha
CREATE TABLE IF NOT EXISTS sub (pk TEXT PRIMARY KEY, until INTEGER NOT NULL DEFAULT 0, trial INTEGER NOT NULL DEFAULT 0, src TEXT, ts INTEGER);
-- Buyurtmalar: click | payme | stars | manual | admin
CREATE TABLE IF NOT EXISTS pay (id TEXT PRIMARY KEY, pk TEXT NOT NULL, gr TEXT, name TEXT, method TEXT NOT NULL, amount INTEGER NOT NULL, days INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', ext TEXT, note TEXT, ts INTEGER NOT NULL, done INTEGER);
CREATE INDEX IF NOT EXISTS pay_pk ON pay(pk);
CREATE INDEX IF NOT EXISTS pay_st ON pay(status, ts);
-- Payme (Paycom) tranzaksiyalari: state 1 yaratilgan, 2 bajarilgan, -1 bekor (bajarilmasdan), -2 bekor (bajarilgandan keyin)
CREATE TABLE IF NOT EXISTS ptx (id TEXT PRIMARY KEY, oid TEXT NOT NULL, amount INTEGER NOT NULL, state INTEGER NOT NULL, time INTEGER, ctime INTEGER, ptime INTEGER, xtime INTEGER, reason INTEGER);
CREATE INDEX IF NOT EXISTS ptx_oid ON ptx(oid);
