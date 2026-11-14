-- Dars tabi v2 (docs/KURS-REJA.md «Dars tabi v2»): kun materiali sanaga bog'lanadi, kalit raqamlar, «o'qidim» belgisi,
-- jonli quiz savollari matni (natija sahifasida ko'rib chiqish), kurs topshiriqlari progressi va guruhning haftalik bali.
alter table public.group_homeworks
  add column if not exists day date,
  add column if not exists key_numbers jsonb not null default '[]';
create index if not exists group_homeworks_day on public.group_homeworks (group_id, day);

create table if not exists public.dars_reads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  homework_id bigint not null references public.group_homeworks (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, homework_id)
);
alter table public.dars_reads enable row level security;
revoke all on public.dars_reads from anon, authenticated;

alter table public.group_quiz_polls
  add column if not exists question text,
  add column if not exists options text[],
  add column if not exists explanation text;

-- O'quvchining kurs topshiriqlari (kun bo'yicha): javoblar soni, to'g'ri, tugatilgan vaqt
create or replace function public.dars_progress(p_user uuid, p_from date, p_to date)
returns table (assignment_id bigint, group_id bigint, day date, kind text, title text, question_count int, written_count int,
               due_at timestamptz, attempt_id uuid, total int, answered int, correct int, finished_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.id, s.group_id, (i.day + gc.shift_days)::date, s.kind, s.title, s.question_count, s.written_count, s.due_at,
         a.id, coalesce(array_length(a.question_ids, 1), 0),
         coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id), 0),
         coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id and aa.is_correct), 0),
         a.finished_at
  from group_members m
  join assignments s on s.group_id = m.group_id and s.course_item_id is not null
  join course_items i on i.id = s.course_item_id
  join group_courses gc on gc.group_id = s.group_id
  left join lateral (select * from attempts x where x.user_id = p_user and x.assignment_id = s.id order by started_at limit 1) a on true
  where m.user_id = p_user and (i.day + gc.shift_days) between p_from and p_to;
$$;

-- Guruhning haftalik bali: kurs topshiriqlaridagi to'g'ri javoblar (muddatdan keyin — yarmi) + jonli quiz to'g'ri javoblari
create or replace function public.group_week_points(p_group bigint, p_from date)
returns table (user_id uuid, full_name text, course_pts numeric, quiz_pts int, total numeric)
language sql stable security definer set search_path = public as $$
  with mem as (
    select m.user_id, p.full_name, p.telegram_id from group_members m join profiles p on p.id = m.user_id where m.group_id = p_group
  ), course as (
    select a.user_id,
           sum((select count(*) from attempt_answers aa where aa.attempt_id = a.id and aa.is_correct)
               * case when coalesce(a.finished_at, now()) > s.due_at then 0.5 else 1 end) as pts
    from assignments s
    join course_items i on i.id = s.course_item_id
    join group_courses gc on gc.group_id = s.group_id
    join attempts a on a.assignment_id = s.id
    where s.group_id = p_group and (i.day + gc.shift_days) between p_from and p_from + 6
    group by a.user_id
  ), quiz as (
    select ans.tg_user_id, count(*) filter (where ans.is_correct)::int as pts
    from group_quizzes q
    join groups g on g.tg_chat_id = q.chat_id and g.id = p_group
    join group_quiz_polls pl on pl.quiz_id = q.id
    join group_quiz_answers ans on ans.poll_id = pl.poll_id
    where (q.started_at at time zone 'Asia/Tashkent')::date between p_from and p_from + 6
    group by ans.tg_user_id
  )
  select mem.user_id, mem.full_name, coalesce(c.pts, 0)::numeric, coalesce(qz.pts, 0),
         (coalesce(c.pts, 0) + coalesce(qz.pts, 0))::numeric
  from mem
  left join course c on c.user_id = mem.user_id
  left join quiz qz on qz.tg_user_id = mem.telegram_id;
$$;

revoke all on function public.dars_progress(uuid, date, date), public.group_week_points(bigint, date) from public, anon, authenticated;
grant execute on function public.dars_progress(uuid, date, date), public.group_week_points(bigint, date) to service_role;
