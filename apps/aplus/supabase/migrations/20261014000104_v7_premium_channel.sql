-- v7 (14.10): Premium maqomi (reyting/liga'da toj), kanal a'zoligi keshi, haftalik shaxsiy tahlil.
-- docs/QARORLAR-SOTUV-AI-v7.md — v7b/v7c + kanal 5-poll.

-- 1) Kanal (@huquq_jurayev) a'zoligi: 6 soatlik kesh va bir martalik +1 kun Premium
alter table public.profiles
  add column if not exists channel_member boolean,
  add column if not exists channel_checked_at timestamptz,
  add column if not exists channel_bonus_at timestamptz;

-- 2) Ixtiyoriy foydalanuvchi Premiummi (obuna yoki Premium beradigan guruh) — reyting va liga uchun
create or replace function public.user_is_premium(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from subscriptions s where s.user_id = p_user and now() between s.starts_at and s.ends_at)
      or exists (select 1 from group_members gm join groups g on g.id = gm.group_id where gm.user_id = p_user and g.grants_premium);
$$;
revoke all on function public.user_is_premium(uuid) from public, anon, authenticated;
grant execute on function public.user_is_premium(uuid) to service_role;

-- 3) Reyting: har qatorda is_premium (barcha Premium a'zolar qatori oltin). Qaytish turi o'zgargani uchun avval drop.
drop function if exists public.leaderboard(text, text, integer);
create function public.leaderboard(p_period text, p_region text default null, p_limit integer default 50)
returns table(rank integer, name text, region text, answered integer, accuracy numeric, score numeric, is_me boolean, is_premium boolean)
language sql stable security definer set search_path to 'public' as $$
  with params as (
    select case when p_period = 'week' then date_trunc('week', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'
                else '-infinity'::timestamptz end as since,
           case when p_period = 'week' then 150 else 1500 end as target,
           case when p_period = 'week' then 20 else 100 end as min_answers,
           (select auth.uid()) as me
  ),
  stats as (
    select a.user_id, count(*) as answered, count(*) filter (where aa.is_correct) as correct
    from attempt_answers aa join attempts a on a.id = aa.attempt_id
    where aa.is_correct is not null and aa.answered_at >= (select since from params)
    group by a.user_id
  ),
  scored as (
    select p.id, p.full_name, p.region, s.answered, s.correct,
      round(100.0 * s.correct / s.answered, 1) as accuracy,
      round(0.7 * (100.0 * s.correct / s.answered) + 0.3 * least(100.0, 100.0 * s.answered / params.target), 1) as score
    from stats s join profiles p on p.id = s.user_id, params
    where s.answered >= params.min_answers and p.leaderboard_visible
      and (p_region is null or p.region = p_region)
  ),
  ranked as (
    select *, rank() over (order by score desc, answered desc)::int as rnk from scored
  )
  select rnk, public.public_name(full_name), region, answered::int, accuracy, score, id = (select me from params), public.user_is_premium(id)
  from ranked
  where rnk <= least(greatest(p_limit, 1), 100) or id = (select me from params)
  order by rnk, answered desc;
$$;
revoke all on function public.leaderboard(text, text, integer) from public, anon;
grant execute on function public.leaderboard(text, text, integer) to authenticated, service_role;

-- 4) Liga: qatorlarga 'prm'
create or replace function public.my_league()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  w date := public.league_week();
  t smallint;
  gid bigint;
  v_rows jsonb;
  myr int;
  v_last jsonb;
begin
  if me is null then return jsonb_build_object('joined', false); end if;
  perform public.league_rollover(w - 7);
  select coalesce((select tier from league_players where user_id = me), 0) into t;
  select jsonb_build_object('rank', final_rank, 'moved', moved, 'tier', tier) into v_last
    from league_members where user_id = me and week_start = w - 7;
  select group_id into gid from league_members where week_start = w and user_id = me;
  if gid is null then
    if not exists (select 1 from attempt_answers aa join attempts a on a.id = aa.attempt_id
                   where a.user_id = me and aa.answered_at >= (w::timestamp at time zone 'Asia/Tashkent')) then
      return jsonb_build_object('joined', false, 'tier', t, 'week_start', w, 'last', v_last);
    end if;
    perform pg_advisory_xact_lock(hashtext('league:' || w || ':' || t));
    select id into gid from league_groups where week_start = w and tier = t and size < 10 order by id limit 1 for update;
    if gid is null then
      insert into league_groups (week_start, tier) values (w, t) returning id into gid;
    end if;
    insert into league_members (week_start, user_id, group_id, tier) values (w, me, gid, t) on conflict do nothing;
    if found then update league_groups set size = size + 1 where id = gid; end if;
    select group_id into gid from league_members where week_start = w and user_id = me;
  end if;
  select jsonb_agg(jsonb_build_object('rank', s.rnk, 'name', case when p.id = me then 'Siz' when p.leaderboard_visible then public.public_name(p.full_name) else 'Talaba' end,
           'score', s.score, 'is_me', p.id = me, 'prm', public.user_is_premium(p.id)) order by s.rnk),
         max(s.rnk) filter (where p.id = me)
    into v_rows, myr
    from league_scores(gid) s join profiles p on p.id = s.user_id;
  return jsonb_build_object('joined', true, 'tier', (select tier from league_groups where id = gid), 'week_start', w,
    'rows', coalesce(v_rows, '[]'::jsonb), 'my_rank', myr, 'last', v_last);
end $$;
revoke all on function public.my_league() from public, anon;
grant execute on function public.my_league() to authenticated, service_role;

-- 5) Haftalik shaxsiy tahlil (yakshanba 20:00, Sonnet). data: {score, toGrade, weak:[{title,pct,why}], strong:[{title,pct}], plan:[{day,topic}]}
create table if not exists public.weekly_reports (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  data       jsonb not null,
  sent_at    timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, week_start)
);
alter table public.weekly_reports enable row level security;
drop policy if exists weekly_reports_own on public.weekly_reports;
create policy weekly_reports_own on public.weekly_reports for select to authenticated using (user_id = (select auth.uid()));

-- Haftalik tahlil nomzodlari: shu hafta ≥ 20 javob, Telegram ulangan, bot yoqilgan, hali hisobot yo'q
create or replace function public.weekly_candidates(p_week date, p_limit int default 6)
returns table (user_id uuid, telegram_id bigint, full_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.telegram_id, p.full_name
  from profiles p
  join lateral (
    select count(*) as n from attempt_answers aa join attempts a on a.id = aa.attempt_id
    where a.user_id = p.id and aa.answered_at >= (p_week::timestamp at time zone 'Asia/Tashkent')
  ) s on s.n >= 20
  where p.telegram_id is not null and p.bot_enabled and p.blocked_at is null
    and not exists (select 1 from weekly_reports w where w.user_id = p.id and w.week_start = p_week)
  limit greatest(1, least(p_limit, 50));
$$;
revoke all on function public.weekly_candidates(date, int) from public, anon, authenticated;
grant execute on function public.weekly_candidates(date, int) to service_role;

-- Payme Premium to'lovi bajarilganda talabaga bir martalik «👑 tabriklaymiz» xabari
alter table public.payme_orders add column if not exists welcomed_at timestamptz;
