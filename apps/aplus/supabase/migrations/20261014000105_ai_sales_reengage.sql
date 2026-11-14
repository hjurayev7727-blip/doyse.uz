-- v7 AI sotuvchi (44-poll: 7, 19, 31): sovigan talabalarga 1/3/7-kun qaytarish xabari.
-- 1-kun — shablon, avtomatik (bot_notices bilan bir marta). 3/7-kun — AI qoralama support_leads ga (kind), operator tasdiqlaydi.

alter table public.support_leads add column if not exists kind text not null default 'support';
alter table public.support_leads drop constraint if exists support_leads_kind_check;
alter table public.support_leads add constraint support_leads_kind_check check (kind in ('support', 'reengage3', 'reengage7'));
create index if not exists support_leads_kind_idx on public.support_leads (kind, status, created_at desc);

-- Nomzodlar: aynan p_days kun oldin oxirgi faol, Telegram ulangan, bot yoqilgan, bloklanmagan, Premium emas
create or replace function public.reengage_candidates(p_days int, p_limit int default 30)
returns table (user_id uuid, telegram_id bigint, full_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.telegram_id, p.full_name
  from profiles p
  where p.last_active_on = (now() at time zone 'Asia/Tashkent')::date - p_days
    and p.telegram_id is not null and p.bot_enabled and p.blocked_at is null
    and p.diagnostic_at is not null
    and not public.user_is_premium(p.id)
  order by p.id
  limit greatest(1, least(p_limit, 200));
$$;
revoke all on function public.reengage_candidates(int, int) from public, anon, authenticated;
grant execute on function public.reengage_candidates(int, int) to service_role;
