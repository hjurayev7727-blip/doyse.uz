CREATE TABLE IF NOT EXISTS mem (pk TEXT PRIMARY KEY, tg INTEGER, fan TEXT NOT NULL, gr TEXT, name TEXT NOT NULL, team TEXT, nch INTEGER NOT NULL DEFAULT 0, ts INTEGER);
CREATE UNIQUE INDEX IF NOT EXISTS mem_tf ON mem (tg, fan);
CREATE INDEX IF NOT EXISTS mem_gr ON mem (gr);
CREATE VIEW IF NOT EXISTS tgu AS SELECT m.pk pk, u.tg tg, u.r r, u.lang lang, m.name name, u.phone phone, COALESCE(m.gr, CASE m.fan WHEN 'jh' THEN 'MEHMON' ELSE upper(m.fan) END) gr,
    m.gr sgr, m.fan fan, m.team team, u.st st, u.tmp tmp, u.opt opt, u.ts ts, u.seen seen, u.blocked blocked FROM mem m JOIN tg_user u ON u.tg = m.tg;
