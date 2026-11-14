-- A+ Huquq v3: qiyin sinov variantlari, moslashuvchan mashq, diagnostika.
--
-- 1) questions.pool: 'practice' — mashq/kunlik test/musobaqa/tasodifiy sinov savollari;
--    'variant' — faqat tayyor sinov variantlarida (SERTIFIKAT TEST uslubidagi qiyin savollar).
--    Variant savollari mashqqa aralashmaydi: bepul foydalanuvchi ularning javobini mashq orqali ko'ra olmaydi.
-- 2) mock_variants: 10 ta tayyor variant (rasmiy format: 35 yopiq + 10 yozma a/b), 1-variant bepul.
-- 3) topic_skill: har bir foydalanuvchining har bir "birlik" (hujjat yoki darslik mavzusi) bo'yicha darajasi 1–3.
--    To'g'ri javoblar ketma-ket 3 ta bo'lsa daraja oshadi, xato bo'lsa pasayadi. Aqlli mashq shunga qarab tanlaydi.
-- 4) Diagnostika (20 savol, 5 soha × 4) va aqlli mashq — attempts.label bilan belgilanadigan practice urinishlari.

-- ─── 1. Savollar hovuzi ───
alter table public.questions add column pool text not null default 'practice' check (pool in ('practice', 'variant'));
create index questions_pool_idx on public.questions (pool) where status = 'published';

-- O'quv "birligi": hujjat (bor bo'lsa) yoki darslik mavzusi
create or replace function public.unit_key(p_document int, p_topic int) returns text
language sql immutable as $$
  select case when p_document is not null then 'd' || p_document else 't' || coalesce(p_topic, 0) end;
$$;

-- Diagnostika sohalari (hujjat raqami bo'yicha): d1 davlat qurilishi, d2 javobgarlik, d3 xususiy huquq,
-- d4 boshqa qonunlar, d5 nazariya va darsliklar (hujjatsiz savollar ham shu yerda)
create or replace function public.domain_of(p_doc_number int) returns text
language sql immutable as $$
  select case
    when p_doc_number in (1, 2, 3, 4, 6, 7, 19, 24, 25, 27, 34, 35, 36, 37, 38, 39, 40, 42, 49, 51) then 'd1'
    when p_doc_number in (8, 13, 14, 15, 20, 23, 28, 43) then 'd2'
    when p_doc_number in (9, 10, 11, 16, 21, 26, 41, 47) then 'd3'
    when p_doc_number is null then 'd5'
    else 'd4'
  end;
$$;

-- ─── Mavjud tanlovchilar: faqat mashq hovuzi ───
create or replace function public.pick_practice_questions(p_user uuid, p_topic int, p_n int)
returns bigint[]
language sql volatile security definer set search_path = public as $$
  with pool as (
    select q.id,
           exists (select 1 from attempt_answers aa join attempts a on a.id = aa.attempt_id
                   where a.user_id = p_user and aa.question_id = q.id) as seen,
           exists (select 1 from review_queue r where r.user_id = p_user and r.question_id = q.id) as weak
    from questions q
    where q.status = 'published' and q.pool = 'practice'
      and q.topic_id in (select public.topic_subtree(p_topic))
  )
  select coalesce(array_agg(id), '{}') from (
    select id from pool
    order by (case when not seen then 0 when weak then 1 else 2 end), random()
    limit greatest(1, least(p_n, 50))
  ) s;
$$;

create or replace function public.topic_question_counts()
returns table (topic_id int, total bigint)
language sql stable security definer set search_path = public as $$
  select topic_id, count(*) from questions where status = 'published' and pool = 'practice' group by topic_id;
$$;

create or replace function public.daily_question_ids(p_day date) returns bigint[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from (
    select id from questions
    where status = 'published' and pool = 'practice' and type in ('single', 'fill_blank', 'case', 'matching')
    order by md5(id::text || p_day::text)
    limit 10
  ) s;
$$;

create or replace function public.contest_pick(p_n int, p_topic int) returns bigint[]
language sql volatile security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from (
    select id from questions
    where status = 'published' and pool = 'practice' and type in ('single', 'fill_blank', 'case', 'matching')
      and (p_topic is null or topic_id in (select public.topic_subtree(p_topic)))
    order by random() limit greatest(5, least(p_n, 50))
  ) s;
$$;

-- Sinovdagi xatolar takrorlash navbatiga — faqat mashq hovuzidan (variant savollari javobi Premium'da)
create or replace function public.finish_mock(
  p_user uuid, p_attempt uuid, p_results jsonb, p_raw numeric, p_scaled numeric, p_grade text,
  p_correct int, p_breakdown jsonb
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a attempts%rowtype;
  today date := public.uz_today();
begin
  select * into a from attempts where id = p_attempt and user_id = p_user and mode = 'mock' for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if a.finished_at is not null then return jsonb_build_object('ok', true, 'already', true); end if;

  update attempt_answers aa set is_correct = (r ->> 'correct')::boolean, points = (r ->> 'points')::numeric
  from jsonb_array_elements(p_results) r
  where aa.attempt_id = p_attempt and aa.question_id = (r ->> 'q')::bigint;

  insert into review_queue (user_id, question_id, box, due_on, lapses)
  select p_user, aa.question_id, 1, today + 1, 1
  from attempt_answers aa join questions q on q.id = aa.question_id
  where aa.attempt_id = p_attempt and aa.is_correct = false and q.pool = 'practice'
  on conflict (user_id, question_id) do update set box = 1, due_on = today + 1, lapses = review_queue.lapses + 1;

  update attempts set finished_at = now(), raw_score = p_raw, scaled_score = p_scaled, grade = p_grade,
    correct_count = p_correct, breakdown = p_breakdown
  where id = p_attempt;
  return jsonb_build_object('ok', true, 'already', false);
end $$;

-- ─── 2. Tayyor variantlar ───
create table public.mock_variants (
  id         serial primary key,
  number     int not null unique check (number between 1 and 99),
  title      text not null,
  plan       jsonb not null,                        -- PlanItem[] (lib/mock.ts): [{n, part, q, points, kind}]
  is_free    boolean not null default false,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.mock_variants enable row level security;
revoke all on public.mock_variants from anon, authenticated;
grant select (id, number, title, is_free, is_active) on public.mock_variants to authenticated;
grant all on public.mock_variants to service_role;
create policy mock_variants_read on public.mock_variants for select to authenticated using (is_active);

alter table public.attempts
  add column variant_id int references public.mock_variants (id) on delete set null,
  add column label text check (label in ('diagnostic', 'smart'));

-- Variant bo'yicha sinov: bepul foydalanuvchiga faqat is_free variant; tugallanmagan sinov bo'lsa — o'sha davom etadi
create or replace function public.create_variant_mock(p_user uuid, p_variant int, p_premium boolean)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v mock_variants%rowtype;
  t exam_templates%rowtype;
  ids bigint[];
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('mock:' || p_user::text));
  select * into v from mock_variants where number = p_variant and is_active;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if not v.is_free and not p_premium then return jsonb_build_object('ok', false, 'reason', 'premium'); end if;

  select id into new_id from attempts
   where user_id = p_user and mode = 'mock' and finished_at is null and deadline_at > now()
   order by started_at desc limit 1;
  if new_id is not null then return jsonb_build_object('ok', true, 'id', new_id, 'resumed', true); end if;

  select * into t from exam_templates where slug = 'milliy-sertifikat-standart' and is_active;
  if not found then return jsonb_build_object('ok', false, 'reason', 'template'); end if;

  select array_agg((e ->> 'q')::bigint order by ord) into ids from jsonb_array_elements(v.plan) with ordinality as x(e, ord);
  insert into attempts (user_id, mode, template_id, variant_id, question_ids, plan, deadline_at)
  values (p_user, 'mock', t.id, v.id, ids, v.plan, now() + make_interval(mins => t.duration_min))
  returning id into new_id;

  update daily_usage set mocks = mocks + 1 where user_id = p_user and day = public.uz_today();
  if not found then insert into daily_usage (user_id, mocks) values (p_user, 1); end if;
  return jsonb_build_object('ok', true, 'id', new_id, 'resumed', false);
end $$;

-- ─── 3. Moslashuvchan daraja ───
create table public.topic_skill (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  unit       text not null,
  level      smallint not null default 2 check (level between 1 and 3),
  streak     smallint not null default 0,
  answered   int not null default 0,
  correct    int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, unit)
);
alter table public.topic_skill enable row level security;
revoke all on public.topic_skill from anon, authenticated;
grant select on public.topic_skill to authenticated;
grant all on public.topic_skill to service_role;
create policy topic_skill_read on public.topic_skill for select to authenticated using (user_id = auth.uid() or public.teaches(user_id));

alter table public.profiles add column diagnostic_at timestamptz;

-- record_answer (009 dagi tahrir) + daraja yangilanishi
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
  update daily_usage set questions = questions + 1
   where user_id = p_user and day = today and (p_limit is null or questions < p_limit)
  returning questions into used;
  if used is null then return jsonb_build_object('ok', false, 'reason', 'limit'); end if;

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

  if used = 10 then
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

-- ─── 4. Aqlli mashq va diagnostika ───
-- Birlik tanlash: avval zaif (aniqlik < 60%, kamida 3 javob), keyin ko'rilmagan, keyin qolganlari;
-- savollar birlik darajasiga eng yaqin qiyinlikda, ko'rilmaganlari va xatolari birinchi.
create or replace function public.pick_smart(p_user uuid, p_n int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_unit text;
  v_level int;
  ids bigint[];
begin
  with units as (
    select public.unit_key(d.number, q.topic_id) u, count(*) n
    from questions q left join documents d on d.id = q.document_id
    where q.status = 'published' and q.pool = 'practice'
    group by 1 having count(*) >= 5
  ), sk as (
    select u.u, coalesce(s.level, 2) lvl, coalesce(s.answered, 0) ans, coalesce(s.correct, 0) cor,
           coalesce(s.updated_at, 'epoch'::timestamptz) touched
    from units u left join topic_skill s on s.user_id = p_user and s.unit = u.u
  )
  select u, lvl into v_unit, v_level from sk
  order by
    case when ans >= 3 and cor::numeric / ans < 0.6 then 0 when ans = 0 then 1 else 2 end,
    case when ans >= 3 then cor::numeric / ans else 1 end,
    touched,
    random()
  limit 1;
  if v_unit is null then return jsonb_build_object('ok', false, 'reason', 'no_questions'); end if;

  select coalesce(array_agg(id), '{}') into ids from (
    select q.id from questions q left join documents d on d.id = q.document_id
    where q.status = 'published' and q.pool = 'practice' and public.unit_key(d.number, q.topic_id) = v_unit
    order by
      (exists (select 1 from attempt_answers aa join attempts a on a.id = aa.attempt_id
               where a.user_id = p_user and aa.question_id = q.id)),
      abs(q.difficulty - v_level),
      random()
    limit greatest(1, least(p_n, 30))
  ) s;
  return jsonb_build_object('ok', true, 'unit', v_unit, 'level', v_level, 'ids', to_jsonb(ids));
end $$;

create or replace function public.start_smart(p_user uuid, p_n int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r jsonb := public.pick_smart(p_user, p_n);
  ids bigint[];
  new_id uuid;
begin
  if not (r ->> 'ok')::boolean then return r; end if;
  select array_agg(x::bigint) into ids from jsonb_array_elements_text(r -> 'ids') x;
  insert into attempts (user_id, mode, label, question_ids) values (p_user, 'practice', 'smart', ids) returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id, 'unit', r ->> 'unit', 'level', (r ->> 'level')::int);
end $$;

-- Diagnostika: 5 soha × 4 savol (o'rta qiyinlik ustun), tugallanmagani bo'lsa — o'sha davom etadi
create or replace function public.start_diagnostic(p_user uuid) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  existing uuid;
  ids bigint[];
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('diag:' || p_user::text));
  select id into existing from attempts
   where user_id = p_user and mode = 'practice' and label = 'diagnostic' and finished_at is null
   order by started_at desc limit 1;
  if existing is not null then return existing; end if;

  select coalesce(array_agg(id order by dom, rn), '{}') into ids from (
    select q.id, public.domain_of(d.number) dom,
           row_number() over (partition by public.domain_of(d.number) order by abs(q.difficulty - 2), random()) rn
    from questions q left join documents d on d.id = q.document_id
    where q.status = 'published' and q.pool = 'practice' and q.type in ('single', 'case', 'fill_blank', 'multi', 'matching')
  ) s where rn <= 4;
  if coalesce(array_length(ids, 1), 0) = 0 then raise exception 'no_questions' using errcode = 'P0001'; end if;

  insert into attempts (user_id, mode, label, question_ids) values (p_user, 'practice', 'diagnostic', ids) returning id into new_id;
  return new_id;
end $$;

-- Mijoz uchun: o'z darajalari (birlik nomi bilan)
create or replace function public.my_skills()
returns table (unit text, title text, level smallint, answered int, correct int)
language sql stable security invoker set search_path = public as $$
  select s.unit,
         coalesce(d.short_title, d.title, t.title, s.unit) as title,
         s.level, s.answered, s.correct
  from topic_skill s
  left join documents d on s.unit like 'd%' and d.number = nullif(substring(s.unit from 2), '')::int
  left join topics t on s.unit like 't%' and t.id = nullif(substring(s.unit from 2), '')::int
  where s.user_id = auth.uid()
  order by (s.correct::numeric / greatest(s.answered, 1)), s.answered desc;
$$;

revoke all on function public.create_variant_mock(uuid, int, boolean), public.pick_smart(uuid, int),
  public.start_smart(uuid, int), public.start_diagnostic(uuid) from public, anon, authenticated;
grant execute on function public.create_variant_mock(uuid, int, boolean), public.pick_smart(uuid, int),
  public.start_smart(uuid, int), public.start_diagnostic(uuid) to service_role;
grant execute on function public.my_skills() to authenticated;
