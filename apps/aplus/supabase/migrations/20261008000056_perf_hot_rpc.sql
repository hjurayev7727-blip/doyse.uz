-- Tezlik 2: Bosh sahifadagi haftalik reyting, kunlik test va bog'lanish indekslari.

-- Haftalik reyting faqat shu haftaning javoblarini o'qiydi (butun jadvalni emas)
create index if not exists attempt_answers_answered_at_idx on public.attempt_answers (answered_at);
-- Savol bo'yicha (statistika, savolni o'chirish/tahrir) va boshqa issiq bog'lanishlar
create index if not exists attempt_answers_question_idx on public.attempt_answers (question_id);
create index if not exists contest_entries_user_idx on public.contest_entries (user_id);
create index if not exists reports_question_idx on public.reports (question_id);
create index if not exists payments_group_request_idx on public.payments (group_request_id) where group_request_id is not null;
create index if not exists subscriptions_payment_idx on public.subscriptions (payment_id) where payment_id is not null;

create or replace function public.leaderboard(p_period text, p_region text default null, p_limit integer default 50)
returns table(rank integer, name text, region text, answered integer, accuracy numeric, score numeric, is_me boolean)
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
  select rnk, public.public_name(full_name), region, answered::int, accuracy, score, id = (select me from params)
  from ranked
  where rnk <= least(greatest(p_limit, 1), 100) or id = (select me from params)
  order by rnk, answered desc;
$$;

-- Kunlik test: savollar faqat yangi urinish ochilganda tanlanadi (avval har chaqiruvda 3 600 savol saralanardi)
create or replace function public.start_daily(p_user uuid)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  today date := public.uz_today();
  existing uuid;
  ids bigint[];
begin
  select id into existing from attempts
   where user_id = p_user and mode = 'daily' and started_at >= (today::timestamp at time zone 'Asia/Tashkent')
   order by started_at desc limit 1;
  if existing is not null then return existing; end if;
  perform pg_advisory_xact_lock(hashtext('daily:' || p_user::text));
  select id into existing from attempts
   where user_id = p_user and mode = 'daily' and started_at >= (today::timestamp at time zone 'Asia/Tashkent')
   limit 1;
  if existing is not null then return existing; end if;
  ids := public.daily_question_ids(today);
  if coalesce(array_length(ids, 1), 0) = 0 then raise exception 'no_questions' using errcode = 'P0001'; end if;
  insert into attempts (user_id, mode, question_ids) values (p_user, 'daily', ids) returning id into existing;
  return existing;
end $$;
