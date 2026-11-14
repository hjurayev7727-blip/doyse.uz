-- Tezlik 3 (10.10): javob yuborish yo'li va reytinglar — bitta chaqiruvda.

-- 1) Javobni tekshirishdan oldingi hamma narsa bitta RPC'da: urinish (egasi, rejimi), Premium, savol va bepul limit.
--    Avval 5–6 ta ketma-ket so'rov edi (is_premium, attempts ×2, questions, kunlik test, javoblar soni).
--    To'g'ri javob faqat server (service_role) ga qaytadi; mijozga record_answer muvaffaqiyatli bo'lgandan keyingina beriladi.
--    Sinov/musobaqa (mock/contest) — not_found: ular save_mock_answer orqali ishlaydi va javobni oshkor qilmaydi.
create or replace function public.answer_prep(p_user uuid, p_attempt uuid, p_question bigint, p_free_limit int)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  a record;
  q record;
  v_premium boolean;
  v_daily uuid;
  v_done int := 0;
begin
  select mode, label into a from attempts where id = p_attempt and user_id = p_user;
  if not found or a.mode not in ('practice', 'review', 'daily', 'assignment') then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  select type, payload, answer, explanation, source_note into q from questions where id = p_question and status = 'published';
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;

  -- is_premium() bilan bir xil, faqat auth.uid() o'rniga p_user
  v_premium := exists (select 1 from subscriptions s where s.user_id = p_user and now() between s.starts_at and s.ends_at)
            or exists (select 1 from group_members gm join groups g on g.id = gm.group_id where gm.user_id = p_user and g.grants_premium);

  -- Diagnostika, blits, ustoz vazifasi va kunlik test bepul limitga kirmaydi; mashq/takrorlash — limit + bugun kunlik testda yechilganlar
  if v_premium or a.label in ('diagnostic', 'blitz') or a.mode in ('assignment', 'daily') then
    return jsonb_build_object('ok', true, 'mode', a.mode, 'limit', null,
      'type', q.type, 'payload', q.payload, 'answer', q.answer, 'explanation', q.explanation, 'source_note', q.source_note);
  end if;
  select id into v_daily from attempts
   where user_id = p_user and mode = 'daily' and started_at >= (public.uz_today()::timestamp at time zone 'Asia/Tashkent')
   limit 1;
  if v_daily is not null then select count(*) into v_done from attempt_answers where attempt_id = v_daily; end if;
  return jsonb_build_object('ok', true, 'mode', a.mode, 'limit', p_free_limit + v_done,
    'type', q.type, 'payload', q.payload, 'answer', q.answer, 'explanation', q.explanation, 'source_note', q.source_note);
end $$;
revoke all on function public.answer_prep(uuid, uuid, bigint, int) from public, anon, authenticated;
grant execute on function public.answer_prep(uuid, uuid, bigint, int) to service_role;

-- 2) Guruh quizi reytingi SQL'da yig'iladi (avval 10 000 tagacha qator JS ga tortilardi)
create or replace function public.quiz_ranking(p_quiz bigint)
returns table (tg_user_id bigint, name text, ok int, n int)
language sql stable security definer set search_path = public as $$
  select a.tg_user_id,
         coalesce(nullif(max(a.name), ''), '@' || max(a.username), '—'),
         (count(*) filter (where a.is_correct))::int,
         count(*)::int
  from group_quiz_answers a join group_quiz_polls p on p.poll_id = a.poll_id
  where p.quiz_id = p_quiz
  group by a.tg_user_id
  order by 3 desc, 4 desc;
$$;
revoke all on function public.quiz_ranking(bigint) from public, anon, authenticated;
grant execute on function public.quiz_ranking(bigint) to service_role;

-- 3) Haftalik reytingning umumiy qismi (hamma uchun bir xil) — ilova 60 s keshlaydi, foydalanuvchi o'z o'rnini undan topadi.
--    Hisob public.leaderboard bilan aynan bir xil (o'zgartirilsa — ikkalasi birga).
create or replace function public.leaderboard_ranks(p_period text)
returns table (user_id uuid, rank int, score numeric)
language sql stable security definer set search_path = public as $$
  with params as (
    select case when p_period = 'week' then date_trunc('week', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'
                else '-infinity'::timestamptz end as since,
           case when p_period = 'week' then 150 else 1500 end as target,
           case when p_period = 'week' then 20 else 100 end as min_answers
  ),
  stats as (
    select a.user_id, count(*) as answered, count(*) filter (where aa.is_correct) as correct
    from attempt_answers aa join attempts a on a.id = aa.attempt_id
    where aa.is_correct is not null and aa.answered_at >= (select since from params)
    group by a.user_id
  ),
  scored as (
    select p.id, s.answered,
      round(0.7 * (100.0 * s.correct / s.answered) + 0.3 * least(100.0, 100.0 * s.answered / params.target), 1) as score
    from stats s join profiles p on p.id = s.user_id, params
    where s.answered >= params.min_answers and p.leaderboard_visible
  )
  select id, (rank() over (order by score desc, answered desc))::int, score from scored;
$$;
revoke all on function public.leaderboard_ranks(text) from public, anon, authenticated;
grant execute on function public.leaderboard_ranks(text) to service_role;
