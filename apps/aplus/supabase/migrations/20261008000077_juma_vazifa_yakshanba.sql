-- 08.10 qaror: jumadagi uy vazifasi — yakshanba 23:59 gacha; qolgan kunlar — o'sha kuni 23:59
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
           ((p_day + case when d.kind = 'vazifa' and extract(isodow from p_day) = 5 then 2 else 0 end)::timestamp + interval '23 hours 59 minutes 59 seconds') at time zone 'Asia/Tashkent'
    from due d
    on conflict (group_id, course_item_id) where course_item_id is not null do nothing
    returning assignments.group_id, assignments.id, assignments.kind, assignments.title
  )
  select ins.group_id, ins.id, ins.kind, ins.title from ins;
end $$;
