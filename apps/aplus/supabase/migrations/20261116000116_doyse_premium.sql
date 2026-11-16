-- 16.11 (egasi: «ko'prik»): DOYSE da berilgan Premium / VIP / sinov — A+ da ham (ilova, bot, Mini App user_is_premium orqali taniydi).
-- DOYSE Worker /api/doyse ga imzoli «premium.sync» yuboradi (apps/api/src/apsync.mjs) → doyse_premium_set.
-- Har foydalanuvchiga bitta source = 'doyse' qatori. Muddat — kattasi (kechikkan yoki takror so'rov qisqartirmaydi);
-- p_cut (Payme qaytarish, admin ayirishi) — aniq qiymat. Profil (telegram_id) hali yo'q — doyse_premium_pending ga;
-- telegram_id profilga bog'langanda trigger qo'llaydi. user_is_premium o'zgarmaydi (subscriptions orqali).

create table if not exists public.doyse_premium_pending (
  telegram_id bigint primary key,
  plan text not null,
  ends_at timestamptz not null,
  ref text,
  updated_at timestamptz not null default now()
);
alter table public.doyse_premium_pending enable row level security;
revoke all on public.doyse_premium_pending from public, anon, authenticated;

create unique index if not exists subscriptions_doyse_user on public.subscriptions (user_id) where source = 'doyse';

create or replace function public.doyse_premium_set(p_tg bigint, p_until timestamptz, p_plan text, p_ref text default null, p_cut boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid;
  e timestamptz;
begin
  if p_tg is null or p_tg <= 0 or p_until is null or p_plan not in ('premium', 'vip', 'trial') then raise exception 'doyse_premium_set: arg'; end if;
  select id into uid from profiles where telegram_id = p_tg;
  if uid is null then
    if not p_cut and p_until <= now() then return jsonb_build_object('ok', true, 'noop', true); end if;
    insert into doyse_premium_pending as d (telegram_id, plan, ends_at, ref) values (p_tg, p_plan, p_until, p_ref)
    on conflict (telegram_id) do update set
      ends_at = case when p_cut then excluded.ends_at else greatest(d.ends_at, excluded.ends_at) end,
      plan = case when p_cut or excluded.ends_at >= d.ends_at then excluded.plan else d.plan end,
      ref = coalesce(excluded.ref, d.ref), updated_at = now()
    returning ends_at into e;
    return jsonb_build_object('ok', true, 'pending', true, 'ends_at', e);
  end if;
  if p_cut then
    update subscriptions set ends_at = greatest(p_until, starts_at), plan = p_plan where user_id = uid and source = 'doyse' returning ends_at into e;
  elsif p_until > now() then
    insert into subscriptions as s (user_id, plan, starts_at, ends_at, source) values (uid, p_plan, now(), p_until, 'doyse')
    on conflict (user_id) where source = 'doyse' do update set
      ends_at = greatest(s.ends_at, excluded.ends_at),
      plan = case when excluded.ends_at >= s.ends_at then excluded.plan else s.plan end
    returning ends_at into e;
    -- sinov — bitta (A+ diagnostika sinovi qayta berilmaydi)
    if p_plan = 'trial' then update profiles set trial_used_at = coalesce(trial_used_at, now()) where id = uid; end if;
  end if;
  return jsonb_build_object('ok', true, 'ends_at', e);
end $$;
revoke all on function public.doyse_premium_set(bigint, timestamptz, text, text, boolean) from public, anon, authenticated;
grant execute on function public.doyse_premium_set(bigint, timestamptz, text, text, boolean) to service_role;

-- Telegram profilga bog'langanda (bot, Mini App, link_telegram_profile — hammasi shu ustun orqali) kutayotgan DOYSE Premium'i qo'llanadi
create or replace function public.doyse_premium_claim() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d doyse_premium_pending%rowtype;
begin
  if new.telegram_id is null or (tg_op = 'UPDATE' and old.telegram_id is not distinct from new.telegram_id) then return null; end if;
  delete from doyse_premium_pending where telegram_id = new.telegram_id returning * into d;
  if found and d.ends_at > now() then perform doyse_premium_set(d.telegram_id, d.ends_at, d.plan, d.ref, false); end if;
  return null;
end $$;
drop trigger if exists doyse_premium_claim on public.profiles;
create trigger doyse_premium_claim after insert or update of telegram_id on public.profiles
  for each row execute function public.doyse_premium_claim();

-- A+ ning O'Z Premium'i (DOYSE dan kelgani hisobsiz): /api/doyse «exists» va «home» own_premium uchun —
-- aks holda DOYSE huquqi apr_<tg> ga qaytib yozilib, DOYSE da qaytarishdan keyin ham ochiq qolardi
create or replace function public.aplus_own_premium(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscriptions s where s.user_id = p_user and s.source <> 'doyse' and now() between s.starts_at and s.ends_at)
      or exists (select 1 from group_members gm join groups g on g.id = gm.group_id where gm.user_id = p_user and g.grants_premium);
$$;
revoke all on function public.aplus_own_premium(uuid) from public, anon, authenticated;
grant execute on function public.aplus_own_premium(uuid) to service_role;
