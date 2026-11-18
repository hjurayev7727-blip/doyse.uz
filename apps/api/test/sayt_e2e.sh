#!/bin/sh
# doyse.uz platformasi e2e: sinov foydalanuvchilarini lokal D1 ga yozadi va test/sayt.e2e.mjs ni yurgizadi.
# Talab: launch «doyse-sayt-worker» (8827) va «doyse-aplus-mock» (8829) ishlab turgan bo'lsin. Sandbox 127.0.0.1 ni bloklaydi — ilova terminalida yurgiziladi.
cd "$(dirname "$0")/.."
DB=${DB:-$(ls .wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite | head -1)}   # DB — boshqa (alohida) bazani ko'rsatish uchun
sqlite3 "$DB" <<'SQL'
-- avvalgi e2e izlari
DELETE FROM kv WHERE k LIKE 'rl\_%' ESCAPE '\' OR k LIKE 'adc\_%' ESCAPE '\';   -- cheklov hisoblagichlari (ketma-ket yurgizishlar uchun, faqat lokal)
DELETE FROM kv WHERE k IN ('ugl_9101','ugl_9102','ugl_9104') OR k LIKE 'aiq_910%' OR k LIKE 'tq_9105%';
DELETE FROM kv WHERE k LIKE 'ug\_%' ESCAPE '\' AND json_extract(v,'$.tg') IN (9101,9102,9104);
DELETE FROM kv WHERE k LIKE 'lg\_%' ESCAPE '\' AND json_type(v) <> 'object';   -- v162–v165 xatosi lokal bazada qoldirgan iz: liga o'rnida jonli xona kodi
DELETE FROM kv WHERE k LIKE 'simw\_%' ESCAPE '\' OR k LIKE 'simr\_pk91%' ESCAPE '\';   -- Fan imtihoni: haftada 1 urinish — oldingi yurgizish izi
DELETE FROM kv WHERE k LIKE 'zp\_%' ESCAPE '\';   -- O'yinlar v3: kuniga 3 bepul zanjir — oldingi yurgizish izi
DELETE FROM act WHERE pk LIKE 'pk91%' AND day = date('now', '+5 hours');   -- kunlik 400 faollik chegarasi: bir kunda ko'p yurgizilsa XP yozilmay, 21-qaror testlari yiqilardi
DELETE FROM tg_user WHERE tg=9106; DELETE FROM mem WHERE tg=9106; DELETE FROM kv WHERE k='w3t_9106';   -- web.join sinovi har safar yangidan
-- foydalanuvchilar
INSERT OR REPLACE INTO tg_user (tg,r,lang,phone,gr,name,pk,st,tmp,opt,ts,seen,blocked) VALUES
 (9101,'s','uz',NULL,'MEHMON','E2E Talaba','pk9101','ok',NULL,NULL,0,0,0),
 (9104,'s','uz',NULL,'MEHMON','E2E Ikkinchi','pk9104','ok',NULL,NULL,0,0,0),
 (9102,'w','uz',NULL,NULL,'E2E Creator',NULL,'ok','{}','{"tid":"tche2e"}',0,0,0),
 (9103,'t','uz',NULL,NULL,'E2E Admin',NULL,'ok',NULL,NULL,0,0,0),
 (9107,'t','uz',NULL,NULL,'E2E Yordamchi',NULL,'ok',NULL,NULL,0,0,0),
 (9108,'s','uz',NULL,NULL,'E2E Ochiq',NULL,'ok',NULL,NULL,0,0,0),
 (9109,'s','uz',NULL,'MEHMON','E2E Aplus','pk9109','ok',NULL,NULL,0,0,0),
 (9110,'s','uz',NULL,'MEHMON','E2E Vip','pk9110','ok',NULL,NULL,0,0,0);   -- r='t', lekin SAYT_ADMINS da yo'q
INSERT OR REPLACE INTO mem (pk,tg,fan,gr,name,team,nch,ts) VALUES ('pk9101',9101,'jh','MEHMON','E2E Talaba',NULL,0,1),('pk9104',9104,'jh','MEHMON','E2E Ikkinchi',NULL,0,1),('pk9109',9109,'jh','MEHMON','E2E Aplus',NULL,0,1),('pk9110',9110,'jh','MEHMON','E2E Vip',NULL,0,1);
-- 12.11 28-poll: bitta Premium — 9109 da faqat A+ obunasi, 9110 da faqat VIP (DOYSE obunasi yo'q)
DELETE FROM sub WHERE pk IN ('pk9109','pk9110');
INSERT OR REPLACE INTO kv (k,v) VALUES ('apr_9109','{"until":4102444800000}'),('vip_9110','{"until":4102444800000,"oid":"Ve2e"}');
INSERT OR IGNORE INTO kv (k,v) VALUES ('tch','[]');
-- 12.11 28-poll: ochiq ustoz (ariza tasdiqlangan), bu oy AI dan 19 marta foydalangan
DELETE FROM kv WHERE k = 'ugl_9108' OR (k LIKE 'ug\_%' ESCAPE '\' AND json_extract(v,'$.tg') = 9108) OR k LIKE 'rl\_ai%9108%' ESCAPE '\';
INSERT OR REPLACE INTO kv (k,v) VALUES ('ust_9108','{"tg":9108,"ism":"E2E Ochiq","holat":"ok","vip_until":0,"kod":"e2eoch"}'),('aiu_' || strftime('%Y-%m','now') || '_9108','19');
UPDATE kv SET v=json_insert(v,'$[#]',json('{"id":"tche2e","name":"E2E Creator","groups":["MEHMON"],"on":1,"tg":9102,"at":0}')) WHERE k='tch' AND v NOT LIKE '%tche2e%';
INSERT OR REPLACE INTO kv (k,v) VALUES ('tq_9105','{"tg":9105,"name":"E2E Ariza","groups":["MEHMON"],"ts":1794100000000}');
-- 12.11 (qaror 26): Akademiya e2e — 9150 «E2E kurs» ni Optimal darajada sotib olgan; avvalgi izlar tozalanadi
DELETE FROM kv WHERE k LIKE 'akrv\_e2ekurs\_%' ESCAPE '\' OR k LIKE 'akt\_e2ekurs\_%' ESCAPE '\' OR k LIKE 'akw%9150%';   -- 13.11: baho, TOP, kutish
INSERT OR IGNORE INTO kv (k,v) VALUES ('ak_list','[{"kod":"e2ekurs","nom":"E2E kurs","tayyor":1},{"kod":"e2ekutish","nom":"E2E kutish","tayyor":0}]');
UPDATE kv SET v=json_insert(v,'$[#]',json('{"kod":"e2ekutish","nom":"E2E kutish","tayyor":0}')) WHERE k='ak_list' AND v NOT LIKE '%e2ekutish%';
DELETE FROM kv WHERE k LIKE 'akg\_9150\_%' ESCAPE '\' OR k LIKE 'akf\_9150\_%' ESCAPE '\' OR k LIKE 'akcu\_9150\_%' ESCAPE '\' OR k LIKE 'akr\_9150\_%' ESCAPE '\' OR (k LIKE 'akc\_%' ESCAPE '\' AND json_extract(v,'$.tg') = 9150);
INSERT OR REPLACE INTO kv (k,v) VALUES ('ak_c_e2ekurs','{"kod":"e2ekurs","nom":"E2E kurs","modullar":[{"tartib":1,"darslar":[{"id":"e2d1"}]},{"tartib":2,"darslar":[{"id":"e2d2"}]}],"yakuniy_test":[{"q":"S0","o":["t","x"],"e":""},{"q":"S1","o":["t","x"],"e":""},{"q":"S2","o":["t","x"],"e":""},{"q":"S3","o":["t","x"],"e":""},{"q":"S4","o":["t","x"],"e":""},{"q":"S5","o":["t","x"],"e":""},{"q":"S6","o":["t","x"],"e":""},{"q":"S7","o":["t","x"],"e":""},{"q":"S8","o":["t","x"],"e":""},{"q":"S9","o":["t","x"],"e":""}]}'),
 ('ak_l_e2ekurs_e2d1','{"id":"e2d1","modul":1,"test":[{"q":"S0","o":["t","x"],"e":""},{"q":"S1","o":["t","x"],"e":""},{"q":"S2","o":["t","x"],"e":""},{"q":"S3","o":["t","x"],"e":""}]}'),('ak_l_e2ekurs_e2d2','{"id":"e2d2","modul":2,"test":[{"q":"S0","o":["t","x"],"e":""},{"q":"S1","o":["t","x"],"e":""},{"q":"S2","o":["t","x"],"e":""},{"q":"S3","o":["t","x"],"e":""}]}'),('akp_9150_e2ekurs','{"d":"optimal","t":1}');
-- 13.11 8-poll: 9151 — VIP (kurslar ochiq), 9152 — oddiy (faqat 1-modul)
DELETE FROM kv WHERE k IN ('vip_9152','ust_9151','ust_9152') OR k LIKE 'akp\_915_\_%' ESCAPE '\' AND k <> 'akp_9150_e2ekurs';
INSERT OR REPLACE INTO kv (k,v) VALUES ('vip_9151','{"until":4102444800000}');
-- 12.11 (11- va 19-qaror): 9140 — saytdan kirgan talaba (laqab, ism tasdiqlanmagan), ikki fan profilida eski hamyonlar 50 + 70 coin; 9142 — Mini App talabasi (ism tasdiqlanmagan)
DELETE FROM kv WHERE k IN ('fio_9140','fio_9142','w3t_9140','w3t_9142','clsj_9140','clsm_e2ecls40','clsk_e2ek40','cls_e2ecls40') OR k LIKE 'gjp\_pk914%' ESCAPE '\' OR (k LIKE 'gj\_%' ESCAPE '\' AND json_extract(v,'$.tg') = 9142) OR k LIKE 'jd\_9142\_%' ESCAPE '\';
DELETE FROM act WHERE pk LIKE 'pk914%';
INSERT OR REPLACE INTO tg_user (tg,r,lang,phone,gr,name,pk,st,tmp,opt,ts,seen,blocked) VALUES
 (9140,'s','uz',NULL,'MEHMON','Laqab','pk9140a','ok',NULL,NULL,0,0,0),
 (9142,'s','uz',NULL,'MEHMON','Mini Laqab','pk9142','ok',NULL,NULL,0,0,0);
INSERT OR REPLACE INTO mem (pk,tg,fan,gr,name,team,nch,ts) VALUES ('pk9140a',9140,'jh','MEHMON','Laqab',NULL,0,1),('pk9140b',9140,'dhn',NULL,'Laqab',NULL,0,1),('pk9142',9142,'jh',NULL,'Mini Laqab',NULL,0,1);
INSERT OR REPLACE INTO kv (k,v) VALUES ('w3_pk9140a','{"o0":0,"b":50,"s":0,"fz":1}'),('w3_pk9140b','{"o0":0,"b":70,"s":0,"h5":2}'),
 ('cls_e2ecls40','{"id":"e2ecls40","tg":9108,"nom":"E2E sinf","fan":"jh","ochiq":0,"kod":"e2ek40","on":1,"ts":0}'),('clsk_e2ek40','"e2ecls40"');
SQL
[ -n "$FAQAT_URUG" ] || node test/sayt.e2e.mjs   # 18.11: FAQAT_URUG=1 — faqat sinov foydalanuvchilari (vizual darvoza e2e izlarisiz toza bazada yuradi)
