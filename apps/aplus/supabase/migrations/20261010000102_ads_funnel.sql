-- 10.10 (16-poll, Ads voronka): reklamadan kelganlarga 10 kunlik isitish (bot) va reklama xarajati hisobi.
-- Kogorta: birinchi /start manbasi ads<N> yoki h_<kanal> (hamkor) — kun 0 = birinchi /start;
-- eski ads1/ads1t kogortasi (retarget) — kun 0 = 2026-10-11 (poll: «eski baza birinchi bo'lib»).
-- To'laganlar va Dars guruhi a'zolari chiqariladi. Har bosqich bir marta (nurture_sends).

create table if not exists public.nurture_sends (
  user_id uuid not null references public.profiles(id) on delete cascade,
  step text not null,
  status text not null default 'sent' check (status in ('sent', 'skipped')),
  sent_at timestamptz not null default now(),
  primary key (user_id, step)
);
alter table public.nurture_sends enable row level security; -- faqat service role

create table if not exists public.ads_spend (
  id bigint generated always as identity primary key,
  source text not null check (source ~ '^[a-z0-9_]{1,40}$'),
  day date not null default public.uz_today(),
  amount_uzs bigint not null check (amount_uzs > 0),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists ads_spend_source on public.ads_spend (source);
alter table public.ads_spend enable row level security; -- faqat service role (admin server amallari)

/** Isitishga navbatdagilar: kogorta kuni, yuborilgan bosqichlar va holat (TS tomonda navbatdagi bosqich tanlanadi). */
create or replace function public.ads_nurture_due(p_limit int default 50) returns table (
  user_id uuid, telegram_id bigint, full_name text, day int, sent text[],
  diag_done boolean, premium_active boolean, has_discount boolean
)
language sql stable security definer set search_path = public as $$
  with first_start as (
    select distinct on (bs.telegram_id) bs.telegram_id, bs.source, bs.created_at
    from bot_starts bs order by bs.telegram_id, bs.created_at
  ), cohort as (
    select p.id, p.telegram_id, p.full_name,
      case when f.source in ('ads1', 'ads1t') then timestamptz '2026-10-11 05:00+05' else f.created_at end as t0,
      p.diagnostic_at is not null as diag_done,
      exists (select 1 from subscriptions u where u.user_id = p.id and u.starts_at <= now() and u.ends_at > now()) as premium_active, -- sinov ham
      coalesce(p.discount_until > now(), false) as has_discount
    from first_start f
    join profiles p on p.telegram_id = f.telegram_id
    where (f.source ~ '^(ads[0-9]+[a-z]?|h_[a-z0-9_]+)$')
      and p.bot_enabled and p.blocked_at is null
      and not exists (select 1 from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false))
      and not exists (select 1 from group_members m where m.user_id = p.id)
      -- kuniga ko'pi bilan bitta sotuv xabari: boshqa eslatma 20 soat ichida ketgan bo'lsa — kutamiz
      and coalesce(greatest(p.diag_reminded_at, p.limit_offer_at, p.pay_nudge_1h_at, p.pay_nudge_24h_at), 'epoch') < now() - interval '20 hours'
      and not exists (select 1 from nurture_sends s where s.user_id = p.id and s.status = 'sent' and s.sent_at > now() - interval '20 hours')
  )
  select c.id, c.telegram_id, c.full_name, floor(extract(epoch from now() - c.t0) / 86400)::int,
    coalesce((select array_agg(s.step) from nurture_sends s where s.user_id = c.id), '{}'),
    c.diag_done, c.premium_active, c.has_discount
  from cohort c
  where now() >= c.t0 + interval '1 day' and now() < c.t0 + interval '12 days'
  order by c.t0
  limit greatest(1, least(p_limit, 200));
$$;

/** Bosqichni bir marta band qilish: true — shu chaqiruv yutdi (yuborish mumkin) */
create or replace function public.claim_nurture(p_user uuid, p_step text, p_status text default 'sent') returns boolean
language sql security definer set search_path = public as $$
  with ins as (insert into nurture_sends (user_id, step, status) values (p_user, p_step, p_status) on conflict do nothing returning 1)
  select exists (select 1 from ins);
$$;

/** Dars guruhlarida haqiqiy bo'sh joylar (so'rov qabul qilayotgan, arxivlanmagan) */
create or replace function public.dars_free_seats() returns table (name text, free int, month_uzs int, exam_uzs int)
language sql stable security definer set search_path = public as $$
  select g.name, greatest(0, g.seats - (select count(*) from group_members m where m.group_id = g.id))::int,
    (select (o->>'price_uzs')::int from jsonb_array_elements(g.options) o where o->>'code' = 'oy' limit 1),
    (select (o->>'price_uzs')::int from jsonb_array_elements(g.options) o where o->>'code' = 'imtihon' limit 1)
  from groups g where g.accepts_requests and g.archived_at is null and g.seats is not null order by g.id;
$$;

revoke execute on function public.ads_nurture_due(int), public.claim_nurture(uuid, text, text), public.dars_free_seats() from public, anon, authenticated;
grant execute on function public.ads_nurture_due(int), public.claim_nurture(uuid, text, text), public.dars_free_seats() to service_role;
