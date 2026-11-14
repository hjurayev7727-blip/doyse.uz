-- Ustoz vazifalari va sinov guruhi (2026-10-05 so'rovnomasi):
--   * vazifa savollari kunlik 20 ta bepul cheklovga tushmaydi va unga qo'shilmaydi;
--   * Premium beradigan guruhga qo'shilganlar qayd etiladi (premium_granted_at) — sinov davri, keyin yopish oson;
--   * ustoz formasi uchun mavzudagi savollar soni (topic_question_counts allaqachon bor).

alter table public.group_members add column premium_granted_at timestamptz;

create or replace function public.stamp_group_premium() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from groups where id = new.group_id and grants_premium) then
    new.premium_granted_at := coalesce(new.premium_granted_at, now());
  end if;
  return new;
end $$;
create trigger group_members_premium before insert on public.group_members
  for each row execute function public.stamp_group_premium();

-- Guruhga Premium yoqilganda — mavjud a'zolar ham qayd etiladi
create or replace function public.stamp_group_members() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.grants_premium and not coalesce(old.grants_premium, false) then
    update group_members set premium_granted_at = coalesce(premium_granted_at, now()) where group_id = new.id;
  end if;
  return new;
end $$;
create trigger groups_premium_stamp after update of grants_premium on public.groups
  for each row execute function public.stamp_group_members();

create or replace function public.record_answer(
  p_user uuid, p_attempt uuid, p_question bigint, p_response jsonb,
  p_correct boolean, p_points numeric, p_time_ms int, p_limit int
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a attempts%rowtype;
  today date := public.uz_today();
  used int;
  intervals int[] := array[1, 3, 7, 14, 30];
  p profiles%rowtype;
  v_unit text;
begin
  select * into a from attempts where id = p_attempt and user_id = p_user for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if a.mode not in ('practice', 'review', 'daily', 'assignment') then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if a.finished_at is not null then return jsonb_build_object('ok', false, 'reason', 'finished'); end if;
  if not (p_question = any (a.question_ids)) then return jsonb_build_object('ok', false, 'reason', 'not_in_attempt'); end if;
  if exists (select 1 from attempt_answers where attempt_id = p_attempt and question_id = p_question) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate');
  end if;

  insert into daily_usage (user_id, day) values (p_user, today) on conflict do nothing;
  if a.mode = 'assignment' then
    -- Ustoz vazifasi: kunlik bepul cheklovga tushmaydi va unga qo'shilmaydi
    select questions into used from daily_usage where user_id = p_user and day = today;
  else
    update daily_usage set questions = questions + 1
     where user_id = p_user and day = today and (p_limit is null or questions < p_limit)
    returning questions into used;
    if used is null then return jsonb_build_object('ok', false, 'reason', 'limit'); end if;
  end if;

  insert into attempt_answers (attempt_id, question_id, response, is_correct, points, time_ms)
  values (p_attempt, p_question, p_response, p_correct, p_points, p_time_ms);

  if p_correct then
    update review_queue
       set box = box + 1, due_on = today + intervals[least(box + 1, 5)]
     where user_id = p_user and question_id = p_question and box < 5;
    delete from review_queue where user_id = p_user and question_id = p_question and box >= 5 and due_on <= today;
  else
    insert into review_queue (user_id, question_id, box, due_on, lapses)
    values (p_user, p_question, 1, today + 1, 1)
    on conflict (user_id, question_id) do update set box = 1, due_on = today + 1, lapses = review_queue.lapses + 1;
  end if;

  -- Daraja: 3 ta ketma-ket to'g'ri → +1; xato → −1 (1..3)
  select public.unit_key(d.number, q.topic_id) into v_unit
  from questions q left join documents d on d.id = q.document_id where q.id = p_question;
  insert into topic_skill (user_id, unit) values (p_user, v_unit) on conflict do nothing;
  update topic_skill s set
    answered = s.answered + 1,
    correct = s.correct + (case when p_correct then 1 else 0 end),
    level = case when p_correct and s.streak + 1 >= 3 then least(s.level + 1, 3)
                 when not p_correct then greatest(s.level - 1, 1) else s.level end,
    streak = case when p_correct and s.streak + 1 >= 3 then 0 when p_correct then s.streak + 1 else 0 end,
    updated_at = now()
  where s.user_id = p_user and s.unit = v_unit;

  if used = 10 and a.mode <> 'assignment' then
    select * into p from profiles where id = p_user for update;
    update profiles set
      streak_days = case when p.last_active_on = today - 1 then p.streak_days + 1
                         when p.last_active_on = today then p.streak_days
                         else 1 end,
      last_active_on = today
    where id = p_user;
    update profiles set streak_best = greatest(streak_best, streak_days) where id = p_user;
  end if;

  return jsonb_build_object('ok', true, 'used_today', used);
end $$;

