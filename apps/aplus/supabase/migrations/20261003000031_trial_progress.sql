-- Sinov tugashi eslatmasi uchun shaxsiy natija: sinov davomida yechilgan savollar, sinov imtihonlari va eng yaxshi natija.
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
                   order by scaled_score desc nulls last limit 1)
  )
  from profiles p where p.id = p_user and p.trial_used_at is not null;
$$;
revoke all on function public.trial_progress(uuid) from public, anon, authenticated;
grant execute on function public.trial_progress(uuid) to service_role;
