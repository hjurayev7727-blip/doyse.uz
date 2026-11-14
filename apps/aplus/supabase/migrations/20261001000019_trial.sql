-- 3 kunlik bepul Premium sinovi: t.me/<bot>?start=sinov → /api/sinov. Har bir hisobga bir marta,
-- faqat hozir Premium'i yo'q foydalanuvchiga. Tugashidan 1 kun oldin va tugaganda bot eslatadi.
alter table public.profiles
  add column trial_used_at timestamptz,
  add column trial_notice text;  -- null | '1d' | 'end' — qaysi eslatma yuborilgani

create or replace function public.start_trial(p_user uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p profiles%rowtype;
  ends timestamptz;
begin
  select * into p from profiles where id = p_user for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.trial_used_at is not null then return jsonb_build_object('ok', false, 'reason', 'used'); end if;
  if exists (select 1 from subscriptions s where s.user_id = p_user and now() between s.starts_at and s.ends_at)
     or exists (select 1 from group_members gm join groups g on g.id = gm.group_id where gm.user_id = p_user and g.grants_premium) then
    return jsonb_build_object('ok', false, 'reason', 'premium');
  end if;
  ends := now() + interval '3 days';
  insert into subscriptions (user_id, plan, starts_at, ends_at, source) values (p_user, 'trial', now(), ends, 'trial');
  update profiles set trial_used_at = now(), trial_notice = null where id = p_user;
  return jsonb_build_object('ok', true, 'ends_at', ends);
end $$;

-- Eslatma kerak bo'lgan sinovchilar: '1d' — tugashiga 24 soatdan kam qolgan; 'end' — tugagan va boshqa Premium yo'q
create or replace function public.trial_notices() returns table (user_id uuid, telegram_id bigint, full_name text, kind text, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  with t as (
    select p.id, p.telegram_id, p.full_name, p.trial_notice, s.ends_at
    from profiles p join subscriptions s on s.user_id = p.id and s.source = 'trial'
    where p.trial_used_at is not null and p.telegram_id is not null and p.bot_enabled
  )
  select id, telegram_id, full_name,
    case when ends_at <= now() then 'end' else '1d' end, ends_at
  from t
  where (ends_at > now() and ends_at - now() < interval '24 hours' and trial_notice is null)
     or (ends_at <= now() and ends_at > now() - interval '3 days' and coalesce(trial_notice, '') <> 'end'
         and not exists (select 1 from subscriptions s2 where s2.user_id = t.id and now() between s2.starts_at and s2.ends_at));
$$;

revoke all on function public.start_trial(uuid), public.trial_notices() from public, anon, authenticated;
grant execute on function public.start_trial(uuid), public.trial_notices() to service_role;
