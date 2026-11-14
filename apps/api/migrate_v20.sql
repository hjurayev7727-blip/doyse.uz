-- 06.10: D1 o'qish limiti tugadi — log jadvalidagi chiqish/javob so'rovlari xonaning barcha qatorlarini o'qirdi.
CREATE INDEX IF NOT EXISTS log_rks ON log(room, kind, sid);
