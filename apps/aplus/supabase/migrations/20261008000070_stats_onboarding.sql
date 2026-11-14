-- «Bugun» raqamlari: tanishtiruvda qolganlar — faqat hech narsa qilmaganlar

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
    -- Tanishtiruvdan o'tmagan VA hech qanday test boshlamagan (kanal havolasi bilan to'g'ridan testga kirganlar sanalmaydi)
    'new_not_onboarded',(select count(*) from profiles p, t where p.created_at >= t.day0 and p.onboarded_at is null
                          and not exists (select 1 from attempts a where a.user_id = p.id)),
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
