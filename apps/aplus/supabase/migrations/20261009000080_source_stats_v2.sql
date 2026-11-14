-- 09.10 (o'sish v2): «Manbalar» hisoboti — davr filtri (p_days: 7, 30 yoki null = hammasi) va voronka ustunlari:
-- botga kirdi → ro'yxat → sinov olgan → sinov imtihoni → 7 kunda faol → to'lagan → tushum. Natija turi o'zgargani uchun drop + create.
drop function if exists public.admin_source_stats(uuid);

create or replace function public.admin_source_stats(p_admin uuid, p_days int default null) returns table (
  source text, starts bigint, users bigint, trial_users bigint, mock_users bigint, active7 bigint, paid_users bigint, revenue_uzs bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  select bs.source, count(*)::bigint, count(p.id)::bigint,
    count(p.id) filter (where p.trial_used_at is not null)::bigint,
    count(p.id) filter (where exists (select 1 from attempts a where a.user_id = p.id and a.mode = 'mock' and a.finished_at is not null))::bigint,
    count(p.id) filter (where p.last_active_on >= public.uz_today() - 6)::bigint,
    count(p.id) filter (where exists (select 1 from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false)))::bigint,
    coalesce(sum((select sum(y.amount_uzs) from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false))), 0)::bigint
  from bot_starts bs left join profiles p on p.telegram_id = bs.telegram_id
  where p_days is null or bs.created_at >= now() - make_interval(days => p_days)
  group by bs.source
  order by count(*) desc;
end $$;

revoke execute on function public.admin_source_stats(uuid, int) from public, anon, authenticated;
grant execute on function public.admin_source_stats(uuid, int) to service_role;

-- Haftalik «eng ko'p taklif qilgan» (poll #3: 1-o'ringa 1 oy Premium): oxirgi p_days kunda taklif havolasi orqali kelganlar.
-- Hisob — ro'yxatdan o'tgan do'stlar (faqat /start emas), teng bo'lsa — faol qolganlar, keyin to'laganlar.
create or replace function public.admin_ref_week(p_admin uuid, p_days int default 7) returns table (
  user_id uuid, full_name text, telegram_username text, starts bigint, registered bigint, active bigint, paid bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  select r.id, r.full_name, r.telegram_username,
    count(*)::bigint,
    count(f.id)::bigint,
    count(f.id) filter (where f.last_active_on >= public.uz_today() - 6)::bigint,
    count(f.id) filter (where exists (select 1 from payments y where y.user_id = f.id and y.status = 'paid' and not coalesce(y.fake, false)))::bigint
  from bot_starts s
  join profiles r on r.id = s.referrer
  left join profiles f on f.telegram_id = s.telegram_id and f.id <> r.id
  where s.created_at >= now() - make_interval(days => greatest(1, least(p_days, 60)))
  group by r.id, r.full_name, r.telegram_username
  having count(f.id) > 0
  order by 5 desc, 6 desc, 7 desc
  limit 20;
end $$;

revoke execute on function public.admin_ref_week(uuid, int) from public, anon, authenticated;
grant execute on function public.admin_ref_week(uuid, int) to service_role;
