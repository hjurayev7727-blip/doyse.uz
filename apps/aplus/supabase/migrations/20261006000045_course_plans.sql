-- Kurs rejasi (2026-10-06, 20-poll — docs/KURS-REJA.md): kunlar bo'yicha shablon guruhga ulanadi,
-- har kuni 06:00 da o'sha kunning topshiriqlari avtomatik vazifa bo'lib ochiladi.
--   quiz   — kun hujjatlari bo'yicha test, muddat — shu kun 23:59
--   vazifa — test + yozma, muddat — ertasi kun 23:59
--   haftalik / modul — hafta/modul hujjatlari bo'yicha katta test (sertifikat hajmi)

create table public.course_plans (
  id         bigserial primary key,
  title      text not null,
  owner_id   uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.course_items (
  id            bigserial primary key,
  plan_id       bigint not null references public.course_plans (id) on delete cascade,
  day           date not null,
  kind          text not null check (kind in ('quiz', 'vazifa', 'haftalik', 'modul')),
  title         text not null,
  doc_numbers   int[] not null default '{}',
  test_count    int not null check (test_count between 1 and 60),
  written_count int not null default 0 check (written_count between 0 and 30),
  unique (plan_id, day, kind)
);
create index course_items_plan_day on public.course_items (plan_id, day);

create table public.group_courses (
  group_id   bigint primary key references public.groups (id) on delete cascade,
  plan_id    bigint not null references public.course_plans (id) on delete cascade,
  shift_days int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.assignments
  add column course_item_id bigint references public.course_items (id) on delete set null,
  add column kind text not null default 'custom',
  add column doc_numbers int[],
  add column written_count int not null default 0;
create unique index assignments_course_item on public.assignments (group_id, course_item_id) where course_item_id is not null;

alter table public.course_plans enable row level security;
alter table public.course_items enable row level security;
alter table public.group_courses enable row level security;
grant select on public.course_plans, public.course_items to authenticated;
create policy course_plans_read on public.course_plans for select to authenticated using (true);
create policy course_items_read on public.course_items for select to authenticated using (true);
grant select on public.group_courses to authenticated;
create policy group_courses_read on public.group_courses for select to authenticated
  using (public.can_manage_group(group_id));

-- Hujjatlar bo'yicha savol tanlash: avval ko'rilmagan, keyin xato qilingan, keyin qolganlari
create or replace function public.pick_doc_questions(p_user uuid, p_docs int[], p_n int, p_open boolean)
returns bigint[]
language sql volatile security definer set search_path = public as $$
  with pool as (
    select q.id,
           exists (select 1 from attempt_answers aa join attempts a on a.id = aa.attempt_id
                   where a.user_id = p_user and aa.question_id = q.id) as seen,
           exists (select 1 from review_queue r where r.user_id = p_user and r.question_id = q.id) as weak
    from questions q join documents d on d.id = q.document_id
    where q.status = 'published' and q.pool = 'practice' and d.number = any (p_docs)
      and (q.type = 'open') = p_open
  )
  select coalesce(array_agg(id), '{}') from (
    select id from pool
    order by (case when not seen then 0 when weak then 1 else 2 end), random()
    limit greatest(0, least(p_n, 60))
  ) s;
$$;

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
  if not exists (select 1 from group_members where group_id = asg.group_id and user_id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'not_member');
  end if;
  perform pg_advisory_xact_lock(hashtext('asg:' || p_user::text || ':' || p_assignment::text));
  select id into existing from attempts where user_id = p_user and assignment_id = p_assignment order by started_at limit 1;
  if existing is not null then return jsonb_build_object('ok', true, 'id', existing); end if;
  -- Kurs topshirig'i muddatdan keyin ham ochiladi ("qarzlar", ball yarim); oddiy vazifa — yo'q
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

-- Bugungi kurs topshiriqlarini ochadi (cron, 06:00). Qaytaradi: ochilgan vazifalar (guruh, id, sarlavha)
create or replace function public.open_course_items(p_day date default public.uz_today())
returns table (group_id bigint, assignment_id bigint, kind text, title text)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with due as (
    select gc.group_id, i.*
    from group_courses gc
    join course_items i on i.plan_id = gc.plan_id and i.day + gc.shift_days = p_day
  ), ins as (
    insert into assignments (group_id, title, mode, kind, course_item_id, doc_numbers, question_count, written_count, due_at)
    select d.group_id, d.title, 'assignment', d.kind, d.id, d.doc_numbers, d.test_count, d.written_count,
           ((p_day + case when d.kind = 'vazifa' then 1 else 0 end)::timestamp + interval '23 hours 59 minutes 59 seconds') at time zone 'Asia/Tashkent'
    from due d
    on conflict (group_id, course_item_id) where course_item_id is not null do nothing
    returning assignments.group_id, assignments.id, assignments.kind, assignments.title
  )
  select ins.group_id, ins.id, ins.kind, ins.title from ins;
end $$;

-- 20:00 eslatma: bugun yoki ertaga muddati tugaydigan, hali tugatilmagan kurs topshiriqlari bo'yicha a'zolar
create or replace function public.course_pending()
returns table (user_id uuid, titles text[])
language sql stable security definer set search_path = public as $$
  select m.user_id, array_agg(s.title order by s.due_at)
  from assignments s
  join group_members m on m.group_id = s.group_id
  where s.course_item_id is not null and s.due_at > now() and s.due_at < now() + interval '28 hours'
    and not exists (select 1 from attempts a where a.user_id = m.user_id and a.assignment_id = s.id and a.finished_at is not null)
  group by m.user_id;
$$;

-- Jurnal: o'quvchi × vazifa (javoblar soni, to'g'ri, tugatilgan, kechikkan)
create or replace function public.group_journal(p_group bigint)
returns table (user_id uuid, full_name text, assignment_id bigint, answered int, correct int, total int, finished boolean, late boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.can_manage_group(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  select m.user_id, p.full_name, s.id,
    coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id), 0),
    coalesce((select count(*)::int from attempt_answers aa where aa.attempt_id = a.id and aa.is_correct), 0),
    coalesce(array_length(a.question_ids, 1), 0),
    a.finished_at is not null,
    a.finished_at is not null and s.due_at is not null and a.finished_at > s.due_at
  from group_members m
  join profiles p on p.id = m.user_id
  join assignments s on s.group_id = m.group_id
  left join lateral (select * from attempts x where x.user_id = m.user_id and x.assignment_id = s.id order by started_at limit 1) a on true
  where m.group_id = p_group;
end $$;

revoke all on function public.pick_doc_questions(uuid, int[], int, boolean), public.open_course_items(date), public.course_pending()
  from public, anon, authenticated;
grant execute on function public.pick_doc_questions(uuid, int[], int, boolean), public.open_course_items(date), public.course_pending() to service_role;
grant execute on function public.group_journal(bigint) to authenticated;
