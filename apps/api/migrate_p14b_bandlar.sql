-- P14b (18.12, Sultan skrinshoti: «1, 2, 4» variantlari bor, lekin 1–5 fikrlar ko'rinmaydi).
-- Sabab: migrate_p14_qonun_test.sql A+ bankidan faqat q.stem ni ko'chirgan; payload.statements (raqamlangan fikrlar)
-- va context (kazus matni) tushib qolgan. Bu fayl ularni sert_savol.q ga qo'shadi: kazus + savol + fikrlar + oxirida manba qavsi
-- (manba qavsi oxirida qolsa, sayt uni savol ostiga kichik qatorga ajratadi). Raqamsiz fikrga tartib raqami qo'shiladi.
-- Prodda 18.12 da yurgizildi: 983 savol (889 fikrli, 94 kazusli). Qayta yurgizish xavfsiz (faqat q = stem bo'lganlar o'zgaradi).
-- Zaxira: sert_savol_bak_1812 (id, q). Qaytarish: UPDATE sert_savol SET q = (SELECT q FROM sert_savol_bak_1812 b WHERE b.id = sert_savol.id) WHERE id IN (SELECT id FROM sert_savol_bak_1812);
-- MUHIM: p14 qayta yurgizilsa, darhol shu faylni ham yurgizing.
WITH src AS (
  SELECT s.id, s.q,
    (SELECT group_concat(CASE WHEN je.value GLOB '[0-9])*' OR je.value GLOB '[0-9][0-9])*' OR je.value GLOB '[a-z])*' THEN je.value ELSE (je.key+1)||') '||je.value END, char(10))
       FROM json_each(json_extract(qq.payload,'$.statements')) je) AS st,
    CASE WHEN length(coalesce(qq.context,''))>0 AND substr(qq.context,1,30)<>substr(qq.stem,1,30) THEN qq.context END AS ctx
  FROM sert_savol s JOIN questions qq ON qq.id = CAST(substr(s.manba,12) AS INTEGER)
  WHERE s.manba LIKE 'aplus-bank:%' AND s.q = qq.stem
), p AS (
  SELECT *, length(rtrim(q, replace(q,'(',''))) AS lp FROM src WHERE st IS NOT NULL OR ctx IS NOT NULL
), t AS (
  SELECT *, CASE WHEN q LIKE '%)' AND lp>10 AND instr(substr(q,lp+1),'(')=0 AND instr(substr(q,lp),')')=length(q)-lp+1 THEN substr(q,lp) END AS tail FROM p
), y AS (
SELECT id,
  coalesce(ctx||char(10)||char(10),'') ||
  CASE WHEN st IS NULL THEN q
       WHEN tail IS NOT NULL THEN rtrim(substr(q,1,lp-1))||char(10)||st||char(10)||tail
       ELSE q||char(10)||st END AS yangi
FROM t
)
UPDATE sert_savol SET q = (SELECT yangi FROM y WHERE y.id = sert_savol.id) WHERE id IN (SELECT id FROM y);
