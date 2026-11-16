-- v35 (16.11 audit, server-A): indekslar va to'lov/obuna/foydalanuvchi snapshotlari. Qayta qo'llash xavfsiz (IF NOT EXISTS).
-- Qo'llash: npx wrangler d1 execute doyse --remote --file migrate_v35_audit.sql (avval sinov bazasida)
-- Bosh ekran: taklif qilingan do'stlar (center.mjs me.stats: ref WHERE by_tg = ?)
CREATE INDEX IF NOT EXISTS ref_by ON ref(by_tg, ts);
-- Guruh arxivi (premium.mjs tahlil, tg.mjs: arch WHERE gr = ? ORDER BY ts)
CREATE INDEX IF NOT EXISTS arch_gr ON arch(gr, ts);
-- Xona bo'yicha arxiv (results.mjs finalizeRoom, group.mjs arch.add: json_extract(json, '$.room') = ?)
CREATE INDEX IF NOT EXISTS arch_room ON arch(json_extract(json, '$.room'));
-- Ma'ruza ustunlari (teacher.mjs lecCols): faqat ma'ruza yozuvlari
CREATE INDEX IF NOT EXISTS arch_lec ON arch(gr) WHERE json_extract(json, '$.lec') IS NOT NULL;
-- Duellar (center.mjs, mini6.mjs: a = ? OR b = ?; activity.mjs)
CREATE INDEX IF NOT EXISTS duel_a ON duel(a, ts);
CREATE INDEX IF NOT EXISTS duel_b ON duel(b, ts);
-- Faol obunalar soni (admin statistikasi: sub WHERE until > ?)
CREATE INDEX IF NOT EXISTS sub_until ON sub(until);
-- Tushum (admingw: pay WHERE status = 'paid' AND done >= ?)
CREATE INDEX IF NOT EXISTS pay_done ON pay(status, done);
-- Yangi foydalanuvchilar (admingw: tg_user WHERE st = 'ok' AND ts >= ?) va ism bo'yicha qidiruv (prefiks, katta-kichik harfsiz)
CREATE INDEX IF NOT EXISTS tg_user_st ON tg_user(st, ts);
CREATE INDEX IF NOT EXISTS tg_user_name ON tg_user(name COLLATE NOCASE);
-- Kunlik snapshot: to'lov, obuna va Telegram foydalanuvchilari (ops.mjs takeSnapshot, 14 kun)
CREATE TABLE IF NOT EXISTS snap_sub (day TEXT NOT NULL, pk TEXT NOT NULL, until INTEGER, trial INTEGER, src TEXT, ts INTEGER, PRIMARY KEY (day, pk));
CREATE TABLE IF NOT EXISTS snap_pay (day TEXT NOT NULL, id TEXT NOT NULL, pk TEXT, gr TEXT, name TEXT, method TEXT, amount INTEGER, days INTEGER, status TEXT, ext TEXT, note TEXT, ts INTEGER, done INTEGER, PRIMARY KEY (day, id));
CREATE TABLE IF NOT EXISTS snap_tgu (day TEXT NOT NULL, tg INTEGER NOT NULL, r TEXT, lang TEXT, phone TEXT, gr TEXT, name TEXT, pk TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER, PRIMARY KEY (day, tg));
