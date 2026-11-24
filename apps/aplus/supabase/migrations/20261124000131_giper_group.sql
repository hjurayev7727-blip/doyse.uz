-- GIPER (24.11.2026, APL-0008, egasi tasdiqladi): A+ platformasida guruh — Payme/Stars/karta to'lovi mavjud
-- 'group' oqimi orqali, to'lagan talaba Premium + GIPER Telegram guruhiga shaxsiy havola oladi.
-- Narx: 25.11 12:00 gacha 149 000, keyin 300 000 (rejalashtirilgan vazifa options.price_uzs ni yangilaydi).
-- Reja: rasmiy test varianti tafsiloti (16 mavzu, 40 hujjat), har kuni kunlik test + 21:00 MS formati (35 test + 10 yozma).
do $$
declare
  owner uuid := (select id from profiles where telegram_id = 1912830573);
  g bigint;
  p bigint;
  abc constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  fc text := '';
begin
  if owner is null then raise notice 'Egasi profili yo''q (bo''sh/test baza) — GIPER guruhi qo''shilmaydi'; return; end if;
  if exists (select 1 from groups where tg_chat_id = -1003934488605) then
    raise notice 'GIPER guruhi allaqachon bor'; return;
  end if;
  for i in 1..10 loop fc := fc || substr(abc, 1 + floor(random() * length(abc))::int, 1); end loop;

  insert into groups (teacher_id, name, grants_premium, accepts_requests, seats, options, tg_chat_id, tg_title, free_code, quiz_days, personal_care)
  values (owner, 'GIPER | Milliy sertifikat', true, true, null,
    '[{"code":"giper","title":"GIPER · 28 kun (22-dekabrgacha)","until":"2026-12-22","months":1,"price_uzs":149000,"list_price_uzs":300000}]'::jsonb,
    -1003934488605, 'GIPER | Milliy sertifikat · Huquq', fc, '{0,1,2,3,4,5,6}', false)
  returning id into g;

  insert into course_plans (title, owner_id) values ('GIPER 25.11–22.12 (har kuni, rasmiy tafsilot)', owner) returning id into p;
  insert into group_courses (group_id, plan_id) values (g, p);

  insert into course_items (plan_id, day, kind, title, doc_numbers, test_count, written_count)
  select p, d.day::date, k.kind,
         case k.kind when 'quiz' then 'Kunlik test: ' else '21:00 MS testi: ' end || d.title,
         d.docs, k.tc, k.wc
  from (values
    ('2026-11-25', '1.1 Shaxs, jamiyat va davlat', '{1}'::int[]),
    ('2026-11-26', '1.1 Davlat shakllari va shaxs maqomi', '{1}'),
    ('2026-11-27', '1.2 Huquq manbalari va normasi', '{19,29}'),
    ('2026-11-28', '1.2 Huquq tarmoqlari, huquqiy munosabatlar', '{19}'),
    ('2026-11-29', '1.3 Huquqbuzarlik va yuridik javobgarlik', '{13,15,16}'),
    ('2026-11-30', '1.3 Huquqni muhofaza qiluvchi organlar', '{23,53,28,20,8,50}'),
    ('2026-12-01', '1.4 Voyaga yetmaganlarning huquq va burchlari', '{10,13,14,21,16,56}'),
    ('2026-12-02', '2.1 Konstitutsiya — asosiy Qonun', '{1}'),
    ('2026-12-03', '2.1 Suverenitet, davlat ramzlari, tashqi siyosat', '{2,3,4,35,50,29}'),
    ('2026-12-04', '2.2 Fuqarolik', '{11,54}'),
    ('2026-12-05', '2.3 Inson huquqlari va ularni himoya qiluvchi organlar', '{22,17,32,23,8}'),
    ('2026-12-06', '2.4 Fuqarolik jamiyati va Oliy Majlis', '{6,33,38,37}'),
    ('2026-12-07', '2.4 Prezident, Vazirlar Mahkamasi, mahalliy hokimiyat', '{25,24,7,35}'),
    ('2026-12-08', '2.4 Sud hokimiyati', '{27,36,51}'),
    ('2026-12-09', '2.5 O‘zbekiston va xalqaro hamjamiyat', '{29,11,54}'),
    ('2026-12-10', '3.1 Oilaviy-huquqiy munosabatlar', '{21}'),
    ('2026-12-11', '3.2 Fuqarolik huquqi asoslari', '{10}'),
    ('2026-12-12', '3.2 Majburiyatlar, iste’molchi, intellektual mulk', '{10,12,18}'),
    ('2026-12-13', '3.3 Mehnatga oid munosabatlar', '{16,55}'),
    ('2026-12-14', '3.4 Ma’muriy huquq va javobgarlik', '{15,43,57}'),
    ('2026-12-15', '3.5 Jinoyat huquqi, jazo', '{13}'),
    ('2026-12-16', '3.5 Jinoyatlar turlari, AT jinoyatlari', '{13}'),
    ('2026-12-17', '3.5 Jinoyat protsessi', '{14}'),
    ('2026-12-18', '3.6 Atrof tabiiy muhit muhofazasi', '{30}'),
    ('2026-12-19', '4.1 Jazo turlari, atamalar, diagramma', '{13,15}'),
    ('2026-12-20', 'Umumiy takror: 40 hujjat', '{1,2,3,4,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,27,28,29,30,32,33,35,36,37,38,43,50,51,53,54,55,56}'),
    ('2026-12-21', 'Yakuniy mock: 40 hujjat', '{1,2,3,4,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,27,28,29,30,32,33,35,36,37,38,43,50,51,53,54,55,56}'),
    ('2026-12-22', 'Xatolar tahlili: 40 hujjat', '{1,2,3,4,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,27,28,29,30,32,33,35,36,37,38,43,50,51,53,54,55,56}')
  ) as d(day, title, docs)
  cross join (values ('quiz', 20, 0), ('haftalik', 35, 10)) as k(kind, tc, wc);
end $$;
