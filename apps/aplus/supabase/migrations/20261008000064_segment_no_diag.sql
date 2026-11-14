-- Ommaviy xabar: «diagnostikani umuman boshlamaganlar» segmenti
alter table public.broadcasts drop constraint if exists broadcasts_segment_check;
alter table public.broadcasts add constraint broadcasts_segment_check check (segment in ('all', 'free', 'premium', 'inactive3', 'not_onboarded', 'no_diagnostic'));

create or replace function public.broadcast_targets(p_segment text, p_broadcast bigint, p_limit int default 1000000)
returns table (id uuid, telegram_id bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.telegram_id
  from profiles p
  where p.telegram_id is not null and p.bot_enabled
    and (p_broadcast is null or not exists (select 1 from broadcast_recipients r where r.broadcast_id = p_broadcast and r.user_id = p.id))
    and case p_segment
      when 'all' then true
      when 'premium' then exists (select 1 from subscriptions s where s.user_id = p.id and s.starts_at <= now() and s.ends_at > now())
      when 'free' then not exists (select 1 from subscriptions s where s.user_id = p.id and s.starts_at <= now() and s.ends_at > now())
      when 'inactive3' then not exists (select 1 from daily_usage u where u.user_id = p.id and u.day >= public.uz_today() - 3)
      when 'not_onboarded' then p.onboarded_at is null
      when 'no_diagnostic' then p.diagnostic_at is null and p.role = 'student'
        and not exists (select 1 from attempts a where a.user_id = p.id and a.label = 'diagnostic')
      else false end
  order by p.created_at
  limit greatest(p_limit, 0);
$$;
