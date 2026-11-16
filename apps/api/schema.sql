-- DOYSE v10 — Cloudflare D1 sxemasi (v9 ustiga qo‘shimchalar: migrate_v9.sql, migrate_v10.sql)
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL, kind TEXT NOT NULL, room TEXT NOT NULL, sid TEXT NOT NULL,
  name TEXT, team TEXT, q TEXT NOT NULL DEFAULT '', a TEXT, ms INTEGER, ok INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS log_join ON log(room, sid) WHERE kind = 'join';
CREATE UNIQUE INDEX IF NOT EXISTS log_ans ON log(room, sid, q) WHERE kind = 'ans';
CREATE INDEX IF NOT EXISTS log_room ON log(room, id);
CREATE INDEX IF NOT EXISTS log_rks ON log(room, kind, sid);
CREATE TABLE IF NOT EXISTS arch (id TEXT PRIMARY KEY, gr TEXT, ts INTEGER, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS prog (k TEXT PRIMARY KEY, ts INTEGER, json TEXT NOT NULL, ph TEXT);
-- v9: kunlik snapshotlar va taxminiy statistika
CREATE TABLE IF NOT EXISTS snap_kv (day TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (day, k));
CREATE TABLE IF NOT EXISTS snap_arch (day TEXT NOT NULL, id TEXT NOT NULL, gr TEXT, ts INTEGER, json TEXT NOT NULL, PRIMARY KEY (day, id));
CREATE TABLE IF NOT EXISTS snap_prog (day TEXT NOT NULL, k TEXT NOT NULL, ts INTEGER, json TEXT NOT NULL, ph TEXT, PRIMARY KEY (day, k));
CREATE TABLE IF NOT EXISTS stat (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k));
CREATE TABLE IF NOT EXISTS tg_user (
  tg INTEGER PRIMARY KEY, r TEXT NOT NULL DEFAULT 's', lang TEXT NOT NULL DEFAULT 'uz',
  phone TEXT, gr TEXT, name TEXT, pk TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS tg_user_gr ON tg_user(gr);
CREATE UNIQUE INDEX IF NOT EXISTS tg_user_pk ON tg_user(pk) WHERE pk IS NOT NULL;
CREATE TABLE IF NOT EXISTS tg_chat (gr TEXT PRIMARY KEY, chat INTEGER NOT NULL, title TEXT, ts INTEGER);
CREATE TABLE IF NOT EXISTS sub (pk TEXT PRIMARY KEY, until INTEGER NOT NULL DEFAULT 0, trial INTEGER NOT NULL DEFAULT 0, src TEXT, ts INTEGER);
CREATE TABLE IF NOT EXISTS pay (id TEXT PRIMARY KEY, pk TEXT NOT NULL, gr TEXT, name TEXT, method TEXT NOT NULL, amount INTEGER NOT NULL, days INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', ext TEXT, note TEXT, ts INTEGER NOT NULL, done INTEGER);
CREATE INDEX IF NOT EXISTS pay_pk ON pay(pk);
CREATE INDEX IF NOT EXISTS pay_st ON pay(status, ts);
CREATE TABLE IF NOT EXISTS ptx (id TEXT PRIMARY KEY, oid TEXT NOT NULL, amount INTEGER NOT NULL, state INTEGER NOT NULL, time INTEGER, ctime INTEGER, ptime INTEGER, xtime INTEGER, reason INTEGER);
CREATE INDEX IF NOT EXISTS ptx_oid ON ptx(oid);
CREATE TABLE IF NOT EXISTS act (pk TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, ok INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (pk, day));
CREATE INDEX IF NOT EXISTS act_day ON act(day);
CREATE TABLE IF NOT EXISTS qpoll (id TEXT PRIMARY KEY, chat INTEGER NOT NULL, tg INTEGER, qid TEXT NOT NULL, c INTEGER NOT NULL, grp INTEGER NOT NULL DEFAULT 0, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS qpoll_tg ON qpoll(tg, ts);
CREATE TABLE IF NOT EXISTS qans (poll TEXT NOT NULL, tg INTEGER NOT NULL, ok INTEGER NOT NULL, ts INTEGER NOT NULL, nm TEXT, PRIMARY KEY (poll, tg));
CREATE TABLE IF NOT EXISTS badge (pk TEXT NOT NULL, b TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (pk, b));
CREATE TABLE IF NOT EXISTS ref (pk TEXT PRIMARY KEY, by_tg INTEGER NOT NULL, ts INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS cap (tg INTEGER NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (tg, day));
CREATE TABLE IF NOT EXISTS cres (cid TEXT NOT NULL, pk TEXT NOT NULL, name TEXT, gr TEXT, score INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL DEFAULT 0, ans TEXT, ts INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cid, pk));
CREATE TABLE IF NOT EXISTS duel (id TEXT PRIMARY KEY, a TEXT NOT NULL, an TEXT, b TEXT, bn TEXT, qids TEXT NOT NULL, st TEXT NOT NULL DEFAULT 'wait', t0 INTEGER, ap TEXT, bp TEXT, ts INTEGER NOT NULL);
-- v13: indekslar — «Xatolarim» (qans WHERE tg = ?) va guruh turniri yakuni (qpoll WHERE chat = ? AND ts >= ?) to'liq jadvalni o'qimasin
CREATE INDEX IF NOT EXISTS qans_tg ON qans(tg, ts);
CREATE INDEX IF NOT EXISTS qpoll_chat ON qpoll(chat, ts);
CREATE TABLE IF NOT EXISTS mem (pk TEXT PRIMARY KEY, tg INTEGER, fan TEXT NOT NULL, gr TEXT, name TEXT NOT NULL, team TEXT, nch INTEGER NOT NULL DEFAULT 0, ts INTEGER);
CREATE UNIQUE INDEX IF NOT EXISTS mem_tf ON mem (tg, fan);
CREATE INDEX IF NOT EXISTS mem_gr ON mem (gr);
CREATE VIEW IF NOT EXISTS tgu AS SELECT m.pk pk, u.tg tg, u.r r, u.lang lang, m.name name, u.phone phone, COALESCE(m.gr, CASE m.fan WHEN 'jh' THEN 'MEHMON' ELSE upper(m.fan) END) gr,
    m.gr sgr, m.fan fan, m.team team, u.st st, u.tmp tmp, u.opt opt, u.ts ts, u.seen seen, u.blocked blocked FROM mem m JOIN tg_user u ON u.tg = m.tg;
CREATE TABLE IF NOT EXISTS ustpul (oid TEXT PRIMARY KEY, ust INTEGER NOT NULL, tg INTEGER, sum INTEGER NOT NULL, ts INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0);
-- v35 (16.11 audit): indekslar va to'lov/obuna/foydalanuvchi snapshotlari — to'liq matn: migrate_v35_audit.sql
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
