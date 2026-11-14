-- Admin panel v2: faollik jurnali, ommaviy xabar (kimga yuborilgani saqlanadi), «Bugun» raqamlari.
-- Barcha jadvallar faqat server (service_role) orqali — RLS yoqilgan, siyosat yo'q.

create table if not exists public.admin_log (
  id         bigserial primary key,
  actor      uuid references public.profiles (id) on delete set null,
  action     text not null,
  target     text,
  detail     jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists admin_log_created_idx on public.admin_log (created_at desc);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from anon, authenticated;

create table if not exists public.broadcasts (
  id          bigserial primary key,
  created_by  uuid references public.profiles (id) on delete set null,
  segment     text not null check (segment in ('all', 'free', 'premium', 'inactive3', 'not_onboarded')),
  body        text not null check (char_length(body) between 1 and 4000),
  button_text text,
  button_path text,
  status      text not null default 'draft' check (status in ('draft', 'tested', 'sending', 'done')),
  total       int not null default 0,
  sent        int not null default 0,
  failed      int not null default 0,
  created_at  timestamptz not null default now(),
  tested_at   timestamptz,
  started_at  timestamptz,
  finished_at timestamptz
);
create index if not exists broadcasts_created_idx on public.broadcasts (created_at desc);
alter table public.broadcasts enable row level security;
revoke all on public.broadcasts from anon, authenticated;

create table if not exists public.broadcast_recipients (
  broadcast_id bigint not null references public.broadcasts (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  ok           boolean not null,
  sent_at      timestamptz not null default now(),
  primary key (broadcast_id, user_id)
);
create index if not exists broadcast_recipients_user_idx on public.broadcast_recipients (user_id);
alter table public.broadcast_recipients enable row level security;
revoke all on public.broadcast_recipients from anon, authenticated;

-- Segment bo'yicha botga yozish mumkin bo'lgan foydalanuvchilar (shu xabarni hali olmaganlar)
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
      else false end
  order by p.created_at
  limit greatest(p_limit, 0);
$$;
revoke all on function public.broadcast_targets(text, bigint, int) from public, anon, authenticated;
grant execute on function public.broadcast_targets(text, bigint, int) to service_role;

-- «Bugun» sahifasi raqamlari (Toshkent vaqti bilan)
create or replace function public.admin_stats()
returns jsonb
language sql stable security definer set search_path = public as $$
  with t as (
    select public.uz_today() as d,
           (public.uz_today()::timestamp at time zone 'Asia/Tashkent') as day0,
           (date_trunc('month', public.uz_today())::timestamp at time zone 'Asia/Tashkent') as month0,
           now() - interval '30 days' as d30
  )
  select jsonb_build_object(
    'active_today',    (select count(*) from daily_usage, t where day = t.d and questions > 0),
    'active_yesterday',(select count(*) from daily_usage, t where day = t.d - 1 and questions > 0),
    'new_today',       (select count(*) from profiles, t where created_at >= t.day0),
    'new_not_onboarded',(select count(*) from profiles, t where created_at >= t.day0 and onboarded_at is null),
    'users_total',     (select count(*) from profiles),
    'premium_active',  (select count(distinct user_id) from subscriptions where starts_at <= now() and ends_at > now()),
    'rev_today',       (select coalesce(sum(amount_uzs), 0) from payments, t where status = 'paid' and paid_at >= t.day0),
    'rev_today_n',     (select count(*) from payments, t where status = 'paid' and paid_at >= t.day0),
    'rev_month',       (select coalesce(sum(amount_uzs), 0) from payments, t where status = 'paid' and paid_at >= t.month0),
    'rev_month_n',     (select count(*) from payments, t where status = 'paid' and paid_at >= t.month0),
    'stars_month_n',   (select count(*) from payments, t where status = 'paid' and provider = 'stars' and paid_at >= t.month0),
    'group_month',     (select coalesce(sum(amount_uzs), 0) from payments, t where status = 'paid' and group_request_id is not null and paid_at >= t.month0),
    'group_month_n',   (select count(*) from payments, t where status = 'paid' and group_request_id is not null and paid_at >= t.month0),
    'answers_today',   (select count(*) from attempt_answers, t where answered_at >= t.day0),
    'attempts_today',  (select count(*) from attempts, t where started_at >= t.day0),
    'finished_today',  (select count(*) from attempts, t where finished_at >= t.day0),
    'daily_today',     (select count(*) from attempts, t where mode = 'daily' and started_at >= t.day0),
    'blitz_today',     (select count(*) from attempts, t where label = 'blitz' and started_at >= t.day0),
    'payers_total',    (select count(distinct user_id) from payments where status = 'paid'),
    'new_30',          (select count(*) from profiles, t where created_at >= t.d30),
    'new_30_onboarded',(select count(*) from profiles, t where created_at >= t.d30 and onboarded_at is not null),
    'new_30_diag',     (select count(*) from profiles, t where created_at >= t.d30 and diagnostic_at is not null),
    'req_30',          (select count(*) from group_requests, t where created_at >= t.d30),
    'req_30_joined',   (select count(*) from group_requests, t where created_at >= t.d30 and status = 'joined')
  ) from t;
$$;
revoke all on function public.admin_stats() from public, anon, authenticated;
grant execute on function public.admin_stats() to service_role;
