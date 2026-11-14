-- Namuna quiz: savol "🎯 Kichik sinov: " prefiksi bilan 300 belgiga sig'ishi kerak (280 chegara).
-- Sig'masa — manbada "O‘zbekiston Respublikasi" → "O‘zR"; shunda ham sig'masa — manba izohga o'tadi.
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
  ), v as (
    select c.*,
      replace(replace(coalesce(c.cite, ''), 'O‘zbekiston Respublikasining', 'O‘zR'), 'O‘zbekiston Respublikasi', 'O‘zR') as cite_short
    from c
  ), f as (
    select v.*,
      case
        when length(v.stem) <= 280 then v.stem
        when v.cite is not null and length(v.bare) + length(v.cite_short) + 3 <= 280 then v.bare || ' (' || v.cite_short || ')'
        else v.bare
      end as q_text
    from v
  )
  select jsonb_build_object('stem', f.q_text, 'options', f.payload -> 'options', 'correct', (f.answer ->> 'index')::int,
    'explanation', left(case when f.q_text = f.bare and f.cite is not null then 'Manba: ' || f.cite_short || '. ' else '' end || coalesce(f.explanation, ''), 200))
  from f
  where length(f.bare) between 20 and 250
    and length(f.q_text) <= 280
  order by random()
  limit 1;
$$;
