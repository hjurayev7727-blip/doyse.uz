-- 28.11 (egasi): yangi tanga qoidasi (hamyon.mjs COIN_RULE) — eski qoldiqlar va bonuslar hisoblanmaydi, 28.11 dan qayta.
-- Hamyon: tanga = cok − o0 + b − s → o0 = b = s = 0 (bugungi javoblar yangi qoida bo'yicha qoladi). Bezaklar (own), joker/muzlatish zaxirasi o'zgarmaydi.
-- Bir marta: scripts/tanga-qayta-2811.sh (avval wallet zaxirasi). Qayta yurgizilsa ham zararsiz emas — bugungi xaridlarni ham nolga tushiradi.
UPDATE kv SET v = json_set(v, '$.o0', 0, '$.b', 0, '$.s', 0) WHERE substr(k, 1, 4) = 'w3t_' OR substr(k, 1, 3) = 'w3_';
-- mavsum poygasi: «qo'shilgandagi» topilgan/aylanma tanga — nol (aks holda hamma minusda)
UPDATE kv SET v = json_set(v, '$.rows', (SELECT json_group_object(j.key, json_set(j.value, '$.e0', 0, '$.a0', 0)) FROM json_each(kv.v, '$.rows') j))
  WHERE k = 'y9season' AND json_type(v, '$.rows') = 'object' AND (SELECT COUNT(*) FROM json_each(kv.v, '$.rows')) > 0;
-- reyting keshi (5 daqiqa) — darhol yangilansin
DELETE FROM kv WHERE k = 'y9tops';
