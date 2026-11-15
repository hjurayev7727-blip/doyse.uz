-- A+ SINOV bazasi (Supabase aplus-sinov) uchun namuna ma'lumot — admin.doyse.uz v2 ekranlarini sinash uchun.
-- TAKLIF: hech bir skript buni avtomatik yurgizmaydi. FAQAT aplus-sinov bazasida, egasi tasdig'i bilan:
--   Supabase panel → aplus-sinov → SQL Editor → shu faylni qo'yib Run.
-- Ismlar o'ylab topilgan; Telegram ID lar 9 000 000 0xx — haqiqiy odamlarga tegishli emas. Botga hech narsa ketmaydi (bot_enabled = false).
-- Qayta yurgizish xavfsiz (on conflict do nothing). Hammasi id lari 00000000-5170-… bilan — o'chirish pastda.

begin;

-- 1) Odamlar: auth.users ga yozilganda trigger (handle_new_user) profiles qatorini o'zi ochadi
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
select ('00000000-5170-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'namuna' || n || '@sinov.doyse.uz', jsonb_build_object('full_name', nm, 'telegram_id', (9000000000 + n)::text, 'telegram_username', un), now() - (n || ' days')::interval, now()
from (values (1, 'Jasur Tursunov', 'jasur_t'), (2, 'Dilnoza Karimova', 'dilnoza_k'), (3, 'Sardor Aliyev', null), (4, 'Madina Rahimova', 'madina_r'),
             (5, 'Zarina Yusupova', 'zarina_y'), (6, 'Bekzod Nazarov', null), (7, 'Laylo Qodirova', 'laylo_q'), (8, 'Fayzbek Ustoz', 'fayzbek_u')) v(n, nm, un)
on conflict (id) do nothing;

update public.profiles set role = 'teacher' where id = '00000000-5170-4000-8000-000000000008';
update public.profiles set last_active_on = current_date where id in ('00000000-5170-4000-8000-000000000001', '00000000-5170-4000-8000-000000000004');
update public.profiles set fake_receipts = 1 where id = '00000000-5170-4000-8000-000000000003';   -- «Soxta chek tarixi» belgisi

-- 2) Guruhlar (ustoz — 8-odam)
insert into public.groups (id, teacher_id, name) values
  (517001, '00000000-5170-4000-8000-000000000008', 'LEADER (sinov)'), (517002, '00000000-5170-4000-8000-000000000008', 'MAGIC (sinov)')
on conflict (id) do nothing;
insert into public.group_members (group_id, user_id) values
  (517001, '00000000-5170-4000-8000-000000000004'), (517001, '00000000-5170-4000-8000-000000000001'), (517002, '00000000-5170-4000-8000-000000000002')
on conflict do nothing;

-- 3) Premium: 4-odam — 39 kun qoldi
insert into public.subscriptions (user_id, starts_at, ends_at, source)
select '00000000-5170-4000-8000-000000000004', now() - interval '20 days', now() + interval '39 days', 'payment'
where not exists (select 1 from public.subscriptions where user_id = '00000000-5170-4000-8000-000000000004');

-- 4) To'lovlar: 3 ta kutilayotgan chek (biri narxi mos emas, biri soxta chek tarixli), tasdiqlangan va rad etilganlar, 14 kunlik grafik uchun
insert into public.payments (id, user_id, provider, amount_uzs, months, status, plan_code, receipt_path, created_at, paid_at, reject_reason) values
  (5170001, '00000000-5170-4000-8000-000000000001', 'manual', (select price_uzs from public.plans order by sort limit 1), 1, 'pending', (select code from public.plans order by sort limit 1), null, now() - interval '14 minutes', null, null),
  (5170002, '00000000-5170-4000-8000-000000000002', 'manual', 1000, 1, 'pending', (select code from public.plans order by sort limit 1), null, now() - interval '40 minutes', null, null),
  (5170003, '00000000-5170-4000-8000-000000000003', 'manual', (select price_uzs from public.plans order by sort limit 1), 1, 'pending', (select code from public.plans order by sort limit 1), null, now() - interval '1 hour', null, null),
  (5170004, '00000000-5170-4000-8000-000000000004', 'payme', 99000, 1, 'paid', null, null, now() - interval '12 days', now() - interval '12 days', null),
  (5170005, '00000000-5170-4000-8000-000000000004', 'manual', 49000, 1, 'paid', null, null, now() - interval '5 days', now() - interval '5 days', null),
  (5170006, '00000000-5170-4000-8000-000000000006', 'manual', 49000, 1, 'rejected', null, null, now() - interval '3 days', null, 'Chek boshqa to''lovga tegishli'),
  (5170007, '00000000-5170-4000-8000-000000000005', 'payme', 249000, 3, 'paid', null, null, now() - interval '1 day', now() - interval '1 day', null),
  (5170008, '00000000-5170-4000-8000-000000000007', 'click', 99000, 1, 'paid', null, null, now() - interval '2 hours', now() - interval '2 hours', null)
on conflict (id) do nothing;

-- 5) Shikoyat (savollar bazada bo'lsa — birinchi savolga)
insert into public.reports (id, question_id, user_id, message)
select 5170001, (select id from public.questions order by id limit 1), '00000000-5170-4000-8000-000000000007', 'Javob kaliti noto''g''ri ko''rinadi (namuna)'
where exists (select 1 from public.questions)
on conflict (id) do nothing;

-- 6) Bugungi faollik (bosh sahifadagi «Bugun faol»)
insert into public.daily_usage (user_id, day, questions) values
  ('00000000-5170-4000-8000-000000000001', current_date, 38), ('00000000-5170-4000-8000-000000000004', current_date, 41)
on conflict (user_id, day) do nothing;

commit;

-- O'CHIRISH (namunani olib tashlash): profiles/payments/... auth.users dan cascade bilan o'chadi
-- begin;
-- delete from public.groups where id in (517001, 517002);
-- delete from auth.users where id::text like '00000000-5170-4000-8000-%';
-- commit;
