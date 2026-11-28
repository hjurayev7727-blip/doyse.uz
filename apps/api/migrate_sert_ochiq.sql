-- 29.11 (DOY-0035): rasmiy sinovga ochiq savollar — A+ «practice» to'plamidan (umumiy baza). «variant» to'plami olinmaydi
-- (pullik A+ variantlari oshkor bo'lmasin). Qayta yurgizish xavfsiz. Qaytarish: DELETE FROM sert_savol WHERE manba = 'aplus-practice';
INSERT OR IGNORE INTO sert_savol (qonun, mavzu, tur, q, o, c, javob, e, modda, qiyin, holat, manba, ts)
WITH m(num, sid) AS (VALUES (1, 'konst'), (10, 'fk'), (19, 'nhh'), (21, 'ok'), (35, 'mahalliy'))
SELECT sq.id, substr(sq.mavzu, 1, 3), 'o', q.stem, NULL, NULL,
  (SELECT json_group_array(v) FROM (SELECT json_extract(q.answer, '$.show') AS v UNION ALL SELECT value FROM json_each(q.answer, '$.accepted'))),
  coalesce(q.explanation, ''), substr(q.source_note, 1, instr(q.source_note || ' · ', ' · ') - 1),
  q.difficulty, 'ok', 'aplus-practice', CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM questions q
JOIN documents d ON d.id = q.document_id
JOIN m ON m.num = d.number
JOIN sert_qonun sq ON sq.id = m.sid
WHERE q.type = 'open' AND q.status = 'published' AND q.pool = 'practice';
