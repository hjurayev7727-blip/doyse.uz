-- Namuna quiz: manba qavsi 300 belgiga sig'sa savolda qoladi, aks holda izohga o'tadi.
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
  select jsonb_build_object('stem', case when length(c.stem) <= 300 then c.stem else c.bare end, 'options', c.payload -> 'options', 'correct', (c.answer ->> 'index')::int,
    'explanation', left(case when length(c.stem) <= 300 then '' else coalesce('Manba: ' || c.cite || '. ', '') end || coalesce(c.explanation, ''), 200))
  from c
  where length(c.bare) between 20 and 250
    -- manba olib tashlansa "Qonunda/Kodeksda" kabi nomsiz havola qoladigan savollar — faqat to'liq sig'sa
    and (length(c.stem) <= 300 or c.bare !~* '(qonun|kodeks|nizom|farmon)(da|ga|ning)\M')
  order by random()
  limit 1;
$$;
