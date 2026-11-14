-- 09.10: mashq ikki marta yaratilmasin. Ma'lumot (7 kun): javobsiz 735 practice urinishidan 473 tasidan keyin 10 s ichida
-- shu foydalanuvchiga yangi urinish ochilgan (Aqlli mashq 348, mavzu bo'yicha 103; oraliq ~1,2 s) — telefonda ikki marta tegish /
-- sekin internetda qayta bosish. Serverdagi «90 s ichidagi ochiq urinish» tekshiruvi bir vaqtdagi ikki so'rovni ushlay olmasdi.
-- Yechim: foydalanuvchi + tur bo'yicha tranzaksiya qulfi (pg_advisory_xact_lock); ikkinchi so'rov birinchisi tugashini kutadi
-- va 90 soniya ichidagi hali javob berilmagan urinishga qaytadi.

create or replace function public.start_smart_once(p_user uuid, p_n int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  open_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('start:' || p_user::text || ':smart', 0));
  select a.id into open_id from attempts a
   where a.user_id = p_user and a.mode = 'practice' and a.label = 'smart' and a.finished_at is null
     and a.started_at > now() - interval '90 seconds'
     and not exists (select 1 from attempt_answers aa where aa.attempt_id = a.id)
   order by a.started_at desc limit 1;
  if open_id is not null then
    return jsonb_build_object('ok', true, 'id', open_id, 'reused', true);
  end if;
  return public.start_smart(p_user, p_n);
end $$;

create or replace function public.start_practice_once(p_user uuid, p_topic int, p_n int) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  open_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('start:' || p_user::text || ':topic:' || p_topic::text, 0));
  select a.id into open_id from attempts a
   where a.user_id = p_user and a.mode = 'practice' and a.topic_id = p_topic and a.label is null and a.finished_at is null
     and a.started_at > now() - interval '90 seconds'
     and not exists (select 1 from attempt_answers aa where aa.attempt_id = a.id)
   order by a.started_at desc limit 1;
  if open_id is not null then
    return open_id;
  end if;
  return public.start_practice(p_user, p_topic, p_n);
end $$;

revoke execute on function public.start_smart_once(uuid, int), public.start_practice_once(uuid, int, int) from public, anon, authenticated;
grant execute on function public.start_smart_once(uuid, int), public.start_practice_once(uuid, int, int) to service_role;
