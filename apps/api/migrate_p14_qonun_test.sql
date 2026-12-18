-- P14 (12.12, Sultan: «hamma mavzuda testlar bor edi, shunchaki ulanmagan»): A+ savollar banki (questions, topics)
-- dagi chop etilgan bir javobli testlarni Sertifikat qonunlariga ulash. Faqat 30 tadan kam savolli qonunlar.
-- DIQQAT (18.12): bu fayl fikrlar (statements) va kazusni ko'chirmaydi — undan keyin migrate_p14b_bandlar.sql ni yurgizing.
-- Qo'shimcha (INSERT OR IGNORE, UNIQUE(qonun, q)) — mavjud savollar o'zgarmaydi. Qaytarish: DELETE FROM sert_savol WHERE manba LIKE 'aplus-bank:%';
WITH m(topic, qonun) AS (VALUES
  (7,'bayroq'),(8,'gerb'),(9,'madhiya'),(11,'partiya'),(12,'vm'),(13,'advokat'),(16,'fuqarolik'),(17,'istemol'),
  (20,'mjtk'),(21,'mk'),(22,'milliymarkaz'),(23,'muallif'),(25,'notariat'),(27,'ombudsman'),(28,'prokuratura'),
  (29,'referendum'),(30,'saylov'),(32,'sudlar'),(33,'adliya'),(34,'xalqaro'),(35,'tabiat'),(37,'murojaat'),
  (38,'jamoat'),(40,'mahalliy'),(93,'dxx'),(55,'mudofaa'),(92,'chetel'),(43,'senat'),(42,'qp'),(41,'ksud'),
  (56,'sok'),(91,'bandlik'),(48,'msiyk'),(90,'bolaaxborot'))
INSERT OR IGNORE INTO sert_savol (qonun, mavzu, tur, q, o, c, e, modda, qiyin, holat, manba, ts)
SELECT m.qonun, 'bank', 'y1', q.stem, json_extract(q.payload, '$.options'), json_extract(q.answer, '$.index'),
  COALESCE(q.explanation, ''), '', q.difficulty, 'ok', 'aplus-bank:' || q.id, CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM questions q JOIN m ON q.topic_id = m.topic
WHERE q.type = 'single' AND q.status = 'published'
  AND json_array_length(json_extract(q.payload, '$.options')) BETWEEN 3 AND 5
  AND json_extract(q.answer, '$.index') IS NOT NULL;
