-- Marketing avtomatikasi: musobaqa natijalari kanalga, egasiga kunlik hisobot.

-- Musobaqa natijalari kanalga bir marta chiqadi
alter table public.contests add column results_posted_at timestamptz;

-- Tugagan, lekin natijasi kanalga chiqmagan musobaqalar (3 kun ichida)
create or replace function public.contests_to_announce() returns table (id bigint, title text)
language sql stable security definer set search_path = public as $$
  select c.id, c.title from contests c
  where c.ends_at < now() and c.ends_at > now() - interval '3 days' and c.results_posted_at is null
  order by c.ends_at;
$$;

-- Natija: ishtirokchilar soni, o'rtacha va top-10 ("Ali V."; reytingdan chiqqanlar — "Ishtirokchi")
create or replace function public.contest_summary(p_contest bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', c.title,
    'questions', coalesce(array_length(c.question_ids, 1), 0),
    'participants', (select count(*) from contest_entries e where e.contest_id = c.id and e.correct is not null),
    'avg', (select round(avg(e.correct), 1) from contest_entries e where e.contest_id = c.id and e.correct is not null),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('rank', t.rank, 'name', t.name, 'correct', t.correct) order by t.rank, t.name)
      from (
        select e.rank, e.correct,
          case when p.leaderboard_visible then
            trim(split_part(p.full_name, ' ', 1) || ' ' || coalesce(nullif(left(split_part(p.full_name, ' ', 2), 1), '') || '.', ''))
          else 'Ishtirokchi' end as name
        from contest_entries e join profiles p on p.id = e.user_id
        where e.contest_id = c.id and e.rank between 1 and 10
      ) t), '[]'::jsonb)
  )
  from contests c where c.id = p_contest;
$$;

-- Egasi uchun kunlik hisobot (oxirgi 24 soat)
create or replace function public.admin_daily_report() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'users_total', (select count(*) from profiles),
    'users_new', (select count(*) from profiles where created_at > now() - interval '24 hours'),
    'starts', (select count(*) from bot_starts where created_at > now() - interval '24 hours'),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'n', n) order by n desc) from (
        select source, count(*) n from bot_starts where created_at > now() - interval '24 hours' group by 1 order by 2 desc limit 6) s), '[]'::jsonb),
    'trials', (select count(*) from profiles where trial_used_at > now() - interval '24 hours'),
    'mocks', (select count(*) from attempts where mode = 'mock' and finished_at > now() - interval '24 hours'),
    'active', (select count(distinct a.user_id) from attempts a where a.started_at > now() - interval '24 hours'),
    'paid_n', (select count(*) from payments where status = 'paid' and paid_at > now() - interval '24 hours'),
    'paid_sum', (select coalesce(sum(amount_uzs), 0) from payments where status = 'paid' and paid_at > now() - interval '24 hours'),
    'pending', (select count(*) from payments where status = 'pending'),
    'premium_now', (select count(distinct user_id) from subscriptions where now() between starts_at and ends_at),
    'posts_sent', (select count(*) from channel_posts where sent_at > now() - interval '24 hours'),
    'posts_failed', (select count(*) from channel_posts where sent_at is null and error is not null),
    'posts_left', (select count(*) from channel_posts where sent_at is null),
    'referrals', (select count(*) from bot_starts where referrer is not null and created_at > now() - interval '24 hours')
  );
$$;

revoke all on function public.contests_to_announce(), public.contest_summary(bigint), public.admin_daily_report() from public, anon, authenticated;
grant execute on function public.contests_to_announce(), public.contest_summary(bigint), public.admin_daily_report() to service_role;
