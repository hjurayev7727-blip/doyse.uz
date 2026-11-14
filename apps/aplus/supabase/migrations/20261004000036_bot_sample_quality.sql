-- Botdagi namuna quiz: faqat oddiy A–D savol (raqamlangan fikrlarsiz — Telegram quizda fikrlar ko'rinmaydi),
-- oson/o'rta, qayta yozilgan (version > 1). Manba qavsi savoldan olinib, izoh boshiga qo'yiladi.
create or replace function public.bot_sample_question() returns jsonb
language sql volatile security definer set search_path = public as $$
  with c as (
    select q.*,
      btrim(regexp_replace(q.stem, '\s*\(([^()]*)\)\s*$', '')) as bare,
      substring(q.stem from '\(([^()]*)\)\s*$') as cite
    from questions q
    where q.status = 'published' and q.type = 'single' and q.context is null
      and not (q.payload ? 'statements')
      and coalesce(q.difficulty, 2) <= 2
      and q.version > 1
      and jsonb_array_length(q.payload -> 'options') = 4
      and (q.answer ->> 'index') is not null
      and not exists (select 1 from jsonb_array_elements_text(q.payload -> 'options') o where length(o) > 100)
  )
  select jsonb_build_object('stem', c.bare, 'options', c.payload -> 'options', 'correct', (c.answer ->> 'index')::int,
    'explanation', left(coalesce('Manba: ' || c.cite || '. ', '') || coalesce(c.explanation, ''), 200))
  from c
  where length(c.bare) between 20 and 250
  order by random()
  limit 1;
$$;
