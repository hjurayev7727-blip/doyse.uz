-- Dars v3 (docs/KURS-REJA-TG-DARS-v3.md): ustoz ↔ talaba rollari va kechikish qoidasi.
-- • Ustoz o'z guruhi topshiriqlarini «Talaba ko'zi bilan» ochib yecha oladi — lekin a'zo emas, shuning uchun
--   reyting, davomat, 20:00 hisobot va qarzlarga kirmaydi (ular group_members bo'yicha hisoblanadi).
-- • Kechikkan topshiriq: muddatdan keyin 24 soat ichida — 80%, keyin — 50%.

create or replace function public.late_factor(p_finished timestamptz, p_due timestamptz) returns numeric
language sql immutable as $$
  select case when p_due is null or coalesce(p_finished, now()) <= p_due then 1
              when coalesce(p_finished, now()) <= p_due + interval '24 hours' then 0.8
              else 0.5 end::numeric;
$$;

-- Talaba: a'zo bo'lgan guruhlar; ustoz: o'zi boshqaradigan guruhlar
create or replace function public.dars_progress(p_user uuid, p_from date, p_to date)
returns table (assignment_id bigint, group_id bigint, day date, kind text, title text, question_count int, written_count int,
               due_at timestamptz, attempt_id uuid, total int, answered int, correct int, finished_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.id, s.group_id, (i.day + gc.shift_days)::date, s.kind, s.title, s.question_count, s.written_count, s.due_at,
         a.id, coalesce(array_length(a.question_ids, 1), 0),
         coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id), 0),
         coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id and aa.is_correct), 0),
         a.finished_at
  from (select m.group_id from group_members m where m.user_id = p_user
        union select g.id from groups g where g.teacher_id = p_user) m
  join assignments s on s.group_id = m.group_id and s.course_item_id is not null
  join course_items i on i.id = s.course_item_id
  join group_courses gc on gc.group_id = s.group_id
  left join lateral (select * from attempts x where x.user_id = p_user and x.assignment_id = s.id order by started_at limit 1) a on true
  where (i.day + gc.shift_days) between p_from and p_to;
$$;

create or replace function public.group_week_points(p_group bigint, p_from date)
returns table (user_id uuid, full_name text, course_pts numeric, quiz_pts int, total numeric)
language sql stable security definer set search_path = public as $$
  with mem as (
    select m.user_id, p.full_name, p.telegram_id from group_members m join profiles p on p.id = m.user_id where m.group_id = p_group
  ), course as (
    select a.user_id,
           sum((select count(*) from attempt_answers aa where aa.attempt_id = a.id and aa.is_correct)
               * public.late_factor(a.finished_at, s.due_at)) as pts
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

-- Ustoz ham o'z guruhi topshirig'ini boshlay oladi (hisobga kirmaydi)
create or replace function public.start_assignment(p_user uuid, p_assignment bigint)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  asg assignments%rowtype;
  existing uuid;
  ids bigint[];
  new_id uuid;
begin
  select * into asg from assignments where id = p_assignment;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if not exists (select 1 from group_members where group_id = asg.group_id and user_id = p_user)
     and not exists (select 1 from groups where id = asg.group_id and teacher_id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'not_member');
  end if;
  perform pg_advisory_xact_lock(hashtext('asg:' || p_user::text || ':' || p_assignment::text));
  select id into existing from attempts where user_id = p_user and assignment_id = p_assignment order by started_at limit 1;
  if existing is not null then return jsonb_build_object('ok', true, 'id', existing); end if;
  -- Kurs topshirig'i muddatdan keyin ham ochiladi ("qarzlar", 80% / 50%); oddiy vazifa — yo'q
  if asg.due_at is not null and now() > asg.due_at and asg.course_item_id is null then
    return jsonb_build_object('ok', false, 'reason', 'overdue');
  end if;

  if asg.doc_numbers is not null and array_length(asg.doc_numbers, 1) > 0 then
    ids := public.pick_doc_questions(p_user, asg.doc_numbers, coalesce(asg.question_count, 10), false)
        || public.pick_doc_questions(p_user, asg.doc_numbers, asg.written_count, true);
  else
    if asg.topic_id is null then return jsonb_build_object('ok', false, 'reason', 'no_topic'); end if;
    ids := public.pick_practice_questions(p_user, asg.topic_id, coalesce(asg.question_count, 10));
  end if;
  if coalesce(array_length(ids, 1), 0) = 0 then return jsonb_build_object('ok', false, 'reason', 'no_questions'); end if;
  insert into attempts (user_id, mode, topic_id, assignment_id, question_ids)
  values (p_user, 'assignment', asg.topic_id, p_assignment, ids)
  returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;

-- Ustoz paneli: kun bo'yicha har bir talabaning topshiriqlari (tur bo'yicha holat)
create or replace function public.group_day_tasks(p_group bigint, p_day date)
returns table (user_id uuid, full_name text, telegram_id bigint, kind text, total int, answered int, correct int, finished_at timestamptz, due_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.full_name, p.telegram_id, s.kind,
         coalesce(array_length(a.question_ids, 1), 0),
         coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id), 0),
         coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id and aa.is_correct), 0),
         a.finished_at, s.due_at
  from group_members m
  join profiles p on p.id = m.user_id
  join assignments s on s.group_id = m.group_id and s.course_item_id is not null
  join course_items i on i.id = s.course_item_id
  join group_courses gc on gc.group_id = s.group_id
  left join lateral (select * from attempts x where x.user_id = m.user_id and x.assignment_id = s.id order by started_at limit 1) a on true
  where m.group_id = p_group and (i.day + gc.shift_days) = p_day;
$$;

-- Ustoz paneli: kun topshiriqlarida eng ko'p xato qilingan savollar (faqat a'zolar)
create or replace function public.group_day_hard_questions(p_group bigint, p_day date, p_limit int default 5)
returns table (question_id bigint, wrong int, answered int)
language sql stable security definer set search_path = public as $$
  select aa.question_id, count(*) filter (where not aa.is_correct)::int, count(*)::int
  from assignments s
  join course_items i on i.id = s.course_item_id
  join group_courses gc on gc.group_id = s.group_id
  join attempts a on a.assignment_id = s.id
  join group_members m on m.group_id = s.group_id and m.user_id = a.user_id
  join attempt_answers aa on aa.attempt_id = a.id
  where s.group_id = p_group and (i.day + gc.shift_days) = p_day
  group by aa.question_id
  having count(*) filter (where not aa.is_correct) > 0
  order by 2 desc, 3 desc
  limit p_limit;
$$;

revoke all on function public.dars_progress(uuid, date, date), public.group_week_points(bigint, date),
  public.group_day_tasks(bigint, date), public.group_day_hard_questions(bigint, date, int) from public, anon, authenticated;
grant execute on function public.dars_progress(uuid, date, date), public.group_week_points(bigint, date),
  public.group_day_tasks(bigint, date), public.group_day_hard_questions(bigint, date, int) to service_role;
