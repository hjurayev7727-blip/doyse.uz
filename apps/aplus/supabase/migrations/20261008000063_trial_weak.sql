-- Sinov tugashi xabari: foydalanuvchining zaif mavzulari (≥3 javob, <60% to'g'ri) — Premium uchun aniq sabab
create or replace function public.trial_progress(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'answers', (select count(*) from attempt_answers aa join attempts a on a.id = aa.attempt_id
                where a.user_id = p.id and aa.answered_at >= p.trial_used_at),
    'accuracy', (select round(100.0 * count(*) filter (where aa.is_correct) / nullif(count(*) filter (where aa.is_correct is not null), 0))
                 from attempt_answers aa join attempts a on a.id = aa.attempt_id
                 where a.user_id = p.id and aa.answered_at >= p.trial_used_at),
    'mocks', (select count(*) from attempts a where a.user_id = p.id and a.mode = 'mock' and a.finished_at >= p.trial_used_at),
    'best_scaled', (select max(scaled_score) from attempts a where a.user_id = p.id and a.mode = 'mock' and a.finished_at is not null),
    'best_grade', (select grade from attempts a where a.user_id = p.id and a.mode = 'mock' and a.finished_at is not null
                   order by scaled_score desc nulls last limit 1),
    'weak_count', (select count(*) from topic_skill s where s.user_id = p.id and s.answered >= 3 and s.correct::numeric / s.answered < 0.6),
    'weak', (select coalesce(jsonb_agg(w.title), '[]') from (
               select coalesce(d.short_title, d.title, t.title, s.unit) as title
               from topic_skill s
               left join documents d on s.unit like 'd%' and d.number = nullif(substring(s.unit from 2), '')::int
               left join topics t on s.unit like 't%' and t.id = nullif(substring(s.unit from 2), '')::int
               where s.user_id = p.id and s.answered >= 3 and s.correct::numeric / s.answered < 0.6
               order by s.correct::numeric / s.answered, s.answered desc limit 2) w)
  )
  from profiles p where p.id = p_user and p.trial_used_at is not null;
$$;
