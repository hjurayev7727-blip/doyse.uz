-- Huquq milliy sertifikati: testlar va o'yinlar (APL-0010, 24.11.2026).
-- Qonunlar ro'yxati va mavzu kodlari — rasmiy «Huquqshunoslik fanidan milliy test tizimi uchun test varianti tafsiloti» (V bo'lim va ilova).
-- Yurgizish: npx wrangler d1 execute doyse --remote --file=migrate_sert.sql (lokal: --local). Qayta yurgizish xavfsiz.

-- 40 ta qonunchilik hujjati. mavzu — tafsilotdagi kodlar (vergul bilan), birinchisi asosiy; bolim — 1 DHN, 2 Konstitutsiyaviy, 3 Sohalar.
-- hajm — savol miqdori uchun mo'ljal: k (kodeks, ko'p), o (o'rta), y (kichik qonun, 15–20 savol).
CREATE TABLE IF NOT EXISTS sert_qonun (
  id TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  nom TEXT NOT NULL,
  bolim INTEGER NOT NULL CHECK (bolim IN (1, 2, 3)),
  mavzu TEXT NOT NULL,
  hajm TEXT NOT NULL CHECK (hajm IN ('k', 'o', 'y')),
  lex TEXT
);

-- Savollar. tur: y1 — bitta to'g'ri javobli, y2 — vaziyatli (kazus), o — qisqa ochiq javob.
-- y1/y2: o — variantlar JSON massivi, c — to'g'ri variant indeksi. o-tur: javob — qabul qilinadigan javoblar JSON massivi.
-- holat: ok — ishlatiladi, yashirin — tekshiruvdan o'tmagan yoki eskirgan.
CREATE TABLE IF NOT EXISTS sert_savol (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qonun TEXT NOT NULL REFERENCES sert_qonun(id),
  mavzu TEXT NOT NULL,
  tur TEXT NOT NULL CHECK (tur IN ('y1', 'y2', 'o')),
  q TEXT NOT NULL,
  o TEXT,
  c INTEGER,
  javob TEXT,
  e TEXT NOT NULL DEFAULT '',
  modda TEXT NOT NULL DEFAULT '',
  qiyin INTEGER NOT NULL DEFAULT 2 CHECK (qiyin IN (1, 2, 3)),
  holat TEXT NOT NULL DEFAULT 'ok' CHECK (holat IN ('ok', 'yashirin')),
  manba TEXT NOT NULL DEFAULT '',
  ts INTEGER NOT NULL,
  UNIQUE (qonun, q)
);
CREATE INDEX IF NOT EXISTS sert_savol_qt ON sert_savol (qonun, tur, holat);
CREATE INDEX IF NOT EXISTS sert_savol_th ON sert_savol (tur, holat);

-- O'yin ma'lumotlari: juftlar (Juftlash, Xotira), tasnif to'plamlari, atamalar (Anagramma, So'z top).
CREATE TABLE IF NOT EXISTS sert_juft (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qonun TEXT NOT NULL REFERENCES sert_qonun(id),
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  UNIQUE (qonun, a)
);
CREATE TABLE IF NOT EXISTS sert_tasnif (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qonun TEXT NOT NULL REFERENCES sert_qonun(id),
  title TEXT NOT NULL,
  cats TEXT NOT NULL,  -- JSON: ["Toifa 1", "Toifa 2", ...]
  items TEXT NOT NULL, -- JSON: [{"t": "karta", "c": toifa_indeksi, "e": "izoh"}]
  UNIQUE (qonun, title)
);
CREATE TABLE IF NOT EXISTS sert_soz (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qonun TEXT NOT NULL REFERENCES sert_qonun(id),
  w TEXT NOT NULL,
  h TEXT NOT NULL,
  UNIQUE (qonun, w)
);

-- Test urinishlari. tur: mavzu (bitta qonun) yoki rasmiy (45 talik). tg — kirgan foydalanuvchi, mehmonda NULL.
-- savollar — JSON [[savol_id, [variantlar tartibi]]]; javoblar va natija — yakunlangach.
CREATE TABLE IF NOT EXISTS sert_urinish (
  id TEXT PRIMARY KEY,
  tg INTEGER,
  tur TEXT NOT NULL CHECK (tur IN ('mavzu', 'rasmiy')),
  qonun TEXT,
  savollar TEXT NOT NULL,
  javoblar TEXT,
  natija TEXT,
  togri INTEGER,
  jami INTEGER NOT NULL,
  vaqt INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  tugadi INTEGER
);
CREATE INDEX IF NOT EXISTS sert_urinish_tg ON sert_urinish (tg, ts);

INSERT OR IGNORE INTO sert_qonun (id, n, nom, bolim, mavzu, hajm) VALUES
  ('konst', 1, 'O‘zbekiston Respublikasi Konstitutsiyasi', 2, '2.1,2.3,2.4', 'k'),
  ('bayroq', 2, '«O‘zbekiston Respublikasining Davlat bayrog‘i to‘g‘risida»gi qonun', 2, '2.1', 'y'),
  ('gerb', 3, '«O‘zbekiston Respublikasining Davlat gerbi to‘g‘risida»gi qonun', 2, '2.1', 'y'),
  ('madhiya', 4, '«O‘zbekiston Respublikasining Davlat madhiyasi to‘g‘risida»gi qonun', 2, '2.1', 'y'),
  ('partiya', 5, '«Siyosiy partiyalar to‘g‘risida»gi qonun', 2, '2.4', 'y'),
  ('vm', 6, '«O‘zbekiston Respublikasi Vazirlar Mahkamasi to‘g‘risida»gi qonun', 2, '2.4', 'o'),
  ('advokat', 7, '«Advokatura to‘g‘risida»gi qonun', 1, '1.3,2.3', 'o'),
  ('fk', 8, 'O‘zbekiston Respublikasining Fuqarolik kodeksi', 3, '3.2,1.4', 'k'),
  ('fuqarolik', 9, '«O‘zbekiston Respublikasining Fuqaroligi to‘g‘risida»gi qonun', 2, '2.2,2.5', 'o'),
  ('istemol', 10, '«Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi qonun', 3, '3.2', 'o'),
  ('jk', 11, 'O‘zbekiston Respublikasining Jinoyat kodeksi', 3, '3.5,1.3,1.4,4.1', 'k'),
  ('jpk', 12, 'O‘zbekiston Respublikasining Jinoyat-protsessual kodeksi', 3, '3.5,1.4', 'k'),
  ('mjtk', 13, 'O‘zbekiston Respublikasining Ma’muriy javobgarlik to‘g‘risidagi kodeksi', 3, '3.4,1.3', 'k'),
  ('mk', 14, 'O‘zbekiston Respublikasining Mehnat kodeksi', 3, '3.3,1.3,1.4', 'k'),
  ('milliymarkaz', 15, '«Inson huquqlari bo‘yicha O‘zbekiston Respublikasi Milliy markazi to‘g‘risida»gi nizom', 2, '2.3', 'y'),
  ('muallif', 16, '«Mualliflik huquqi va turdosh huquqlar to‘g‘risida»gi qonun', 3, '3.2', 'o'),
  ('nhh', 17, '«Normativ-huquqiy hujjatlar to‘g‘risida»gi qonun', 1, '1.2', 'o'),
  ('notariat', 18, '«Notariat to‘g‘risida»gi qonun', 1, '1.3', 'o'),
  ('ok', 19, 'O‘zbekiston Respublikasining Oila kodeksi', 3, '3.1,1.4', 'k'),
  ('ombudsman', 20, '«O‘zbekiston Respublikasi Oliy Majlisining inson huquqlari bo‘yicha vakili (Ombudsman) to‘g‘risida»gi qonun', 2, '2.3', 'y'),
  ('prokuratura', 21, '«Prokuratura to‘g‘risida»gi qonun', 1, '1.3,2.3', 'o'),
  ('referendum', 22, '«O‘zbekiston Respublikasining referendumi to‘g‘risida»gi qonun', 2, '2.4', 'y'),
  ('saylov', 23, 'O‘zbekiston Respublikasining Saylov kodeksi', 2, '2.4', 'k'),
  ('sudlar', 24, '«Sudlar to‘g‘risida»gi qonun', 2, '2.4', 'o'),
  ('adliya', 25, '«O‘zbekiston Respublikasi Adliya vazirligi to‘g‘risida»gi nizom', 1, '1.3', 'y'),
  ('xalqaro', 26, '«O‘zbekiston Respublikasining Xalqaro shartnomalari to‘g‘risida»gi qonun', 2, '2.5,1.2,2.1', 'o'),
  ('tabiat', 27, '«Tabiatni muhofaza qilish to‘g‘risida»gi qonun', 3, '3.6', 'o'),
  ('murojaat', 28, '«Jismoniy va yuridik shaxslarning murojaatlari to‘g‘risida»gi qonun', 2, '2.3', 'o'),
  ('jamoat', 29, '«O‘zbekiston Respublikasida jamoat birlashmalari to‘g‘risida»gi qonun', 2, '2.4', 'y'),
  ('mahalliy', 30, '«Mahalliy davlat hokimiyati to‘g‘risida»gi qonun', 2, '2.4,2.1', 'o'),
  ('dxx', 31, '«O‘zbekiston Respublikasi Davlat xavfsizlik xizmati to‘g‘risida»gi qonun', 1, '1.3', 'y'),
  ('mudofaa', 32, '«Mudofaa to‘g‘risida»gi qonun', 2, '2.1', 'y'),
  ('chetel', 33, '«O‘zbekiston Respublikasida chet el fuqarolarining va fuqaroligi bo‘lmagan shaxslarning huquqiy holati to‘g‘risida»gi qonun', 2, '2.2,2.5', 'o'),
  ('senat', 34, '«O‘zbekiston Respublikasi Oliy Majlisining Senati to‘g‘risida»gi Konstitutsiyaviy qonun', 2, '2.4', 'y'),
  ('qp', 35, '«O‘zbekiston Respublikasi Oliy Majlisining Qonunchilik palatasi to‘g‘risida»gi Konstitutsiyaviy qonun', 2, '2.4', 'y'),
  ('ksud', 36, '«O‘zbekiston Respublikasining Konstitutsiyaviy sudi to‘g‘risida»gi qonun', 2, '2.4', 'y'),
  ('sok', 37, '«O‘zbekiston Respublikasi Sudyalar oliy kengashi to‘g‘risida»gi qonun', 2, '2.4', 'y'),
  ('bandlik', 38, '«Aholi bandligi to‘g‘risida»gi qonun', 3, '3.3', 'o'),
  ('msiyk', 39, 'O‘zbekiston Respublikasining Ma’muriy sud ishlarini yuritish to‘g‘risidagi kodeksi', 3, '3.4', 'k'),
  ('bolaaxborot', 40, '«Bolalarni ularning sog‘lig‘iga zarar yetkazuvchi axborotdan himoya qilish to‘g‘risida»gi qonun', 1, '1.4', 'y');
