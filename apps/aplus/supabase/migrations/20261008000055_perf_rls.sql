-- Tezlik: auth.uid() har qator uchun emas, so'rovda bir marta (initplan) — indeks ishlaydi.
-- my_skills 135 ms → bir necha ms (topic_skill'ni to'liq o'qimaydi).

create or replace function public.my_skills()
returns table (unit text, title text, level smallint, answered int, correct int)
language sql stable set search_path = public as $$
  select s.unit,
         coalesce(d.short_title, d.title, t.title, s.unit) as title,
         s.level, s.answered, s.correct
  from topic_skill s
  left join documents d on s.unit like 'd%' and d.number = nullif(substring(s.unit from 2), '')::int
  left join topics t on s.unit like 't%' and t.id = nullif(substring(s.unit from 2), '')::int
  where s.user_id = (select auth.uid())
  order by (s.correct::numeric / greatest(s.answered, 1)), s.answered desc;
$$;

create or replace function public.my_topic_progress()
returns table (topic_id int, answered bigint, correct bigint)
language sql stable set search_path = public as $$
  select q.topic_id, count(*), count(*) filter (where aa.is_correct)
  from attempts a
  join attempt_answers aa on aa.attempt_id = a.id
  join questions q on q.id = aa.question_id
  where a.user_id = (select auth.uid())
  group by q.topic_id;
$$;

-- RLS siyosatlari: auth.uid() → (select auth.uid()) (Supabase tavsiyasi: auth_rls_initplan)
do $$
declare
  p record;
  q text;
  c text;
  stmt text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (qual ~ 'auth\.uid\(\)' or with_check ~ 'auth\.uid\(\)')
  loop
    q := regexp_replace(p.qual, '(?<!SELECT )(?<!select )auth\.uid\(\)', '(select auth.uid())', 'g');
    c := regexp_replace(p.with_check, '(?<!SELECT )(?<!select )auth\.uid\(\)', '(select auth.uid())', 'g');
    stmt := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if q is not null then stmt := stmt || format(' using (%s)', q); end if;
    if c is not null then stmt := stmt || format(' with check (%s)', c); end if;
    execute stmt;
  end loop;
end $$;

-- Ustoz jurnali va vazifa holati uchun (my_assignments)
create index if not exists attempts_assignment_idx on public.attempts (assignment_id) where assignment_id is not null;
