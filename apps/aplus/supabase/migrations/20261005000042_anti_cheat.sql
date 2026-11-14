-- Ko'chirishga qarshi himoya (2026-10-05 so'rovnomasi): sinov variantlari va musobaqada.
--   * Ilovadan chiqish (≥ 5 soniya) sanaladi; 3-chiqishda test yakunlanadi va urinish "shubhali" (flagged) bo'ladi.
--   * Musobaqada har savolga 2 daqiqa: savol birinchi ko'rilgan vaqt q_seen da; muddat o'tgach javob qabul qilinmaydi.
--   * Reytingda shubhali natija belgisi; haftalik sovrin shubhali g'olibga avtomatik berilmaydi (admin qaror qiladi).

alter table public.attempts
  add column leaves smallint not null default 0,
  add column flagged boolean not null default false,
  add column q_seen jsonb not null default '{}'::jsonb;
alter table public.contest_entries add column prize_manual_at timestamptz;

-- Ilovadan chiqishni qayd etadi. Qaytaradi: {ok, leaves, flagged}
create or replace function public.record_leave(p_user uuid, p_attempt uuid, p_ms int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a attempts%rowtype;
begin
  select * into a from attempts where id = p_attempt and user_id = p_user and mode in ('mock', 'contest') for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if a.finished_at is not null then return jsonb_build_object('ok', false, 'reason', 'finished'); end if;
  if coalesce(p_ms, 0) < 5000 then return jsonb_build_object('ok', true, 'leaves', a.leaves, 'flagged', a.flagged); end if;
  update attempts set leaves = leaves + 1, flagged = flagged or leaves + 1 >= 3 where id = p_attempt
  returning leaves, flagged into a.leaves, a.flagged;
  return jsonb_build_object('ok', true, 'leaves', a.leaves, 'flagged', a.flagged);
end $$;

-- Savol birinchi marta ko'rilgan vaqtni yozadi (bor bo'lsa — o'zgartirmaydi). Qaytaradi: birinchi ko'rilgan vaqt
create or replace function public.mark_seen(p_user uuid, p_attempt uuid, p_question bigint) returns timestamptz
language plpgsql volatile security definer set search_path = public as $$
declare
  a attempts%rowtype;
  k text := p_question::text;
begin
  select * into a from attempts where id = p_attempt and user_id = p_user and p_question = any(question_ids) for update;
  if not found then return null; end if;
  if not (a.q_seen ? k) then
    update attempts set q_seen = q_seen || jsonb_build_object(k, now()) where id = p_attempt;
    return now();
  end if;
  return (a.q_seen ->> k)::timestamptz;
end $$;

revoke all on function public.record_leave(uuid, uuid, int), public.mark_seen(uuid, uuid, bigint) from public, anon, authenticated;
grant execute on function public.record_leave(uuid, uuid, int), public.mark_seen(uuid, uuid, bigint) to service_role;

-- Reyting: shubhali natija belgisi
drop function public.contest_results(bigint, int);
create function public.contest_results(p_contest bigint, p_limit int default 100)
returns table (rank int, name text, correct int, total int, duration_sec int, is_me boolean, flagged boolean)
language sql stable security definer set search_path = public as $$
  select e.rank, public.public_name(p.full_name), e.correct, array_length(c.question_ids, 1), e.duration_sec, e.user_id = auth.uid(),
    coalesce(a.flagged, false)
  from contest_entries e
  join contests c on c.id = e.contest_id and c.finalized
  join profiles p on p.id = e.user_id
  left join attempts a on a.id = e.attempt_id
  where e.contest_id = p_contest and (e.rank <= least(greatest(p_limit, 1), 100) or e.user_id = auth.uid())
  order by e.rank, e.duration_sec;
$$;
grant execute on function public.contest_results(bigint, int) to authenticated;

-- Haftalik sovrin: shubhali g'olibga avtomatik berilmaydi
create or replace function public.award_weekly_prize(p_contest bigint) returns uuid[]
language plpgsql volatile security definer set search_path = public as $$
declare
  winners uuid[];
  w uuid;
begin
  update contests set prize_awarded_at = now()
  where id = p_contest and kind = 'weekly' and finalized and prize_awarded_at is null;
  if not found then return '{}'; end if;
  select coalesce(array_agg(e.user_id), '{}') into winners
  from contest_entries e left join attempts a on a.id = e.attempt_id
  where e.contest_id = p_contest and e.rank = 1 and not coalesce(a.flagged, false);
  foreach w in array winners loop
    perform add_premium_days(w, 30, 'prize');
  end loop;
  return winners;
end $$;

-- Shubhali g'olibga sovrinni admin qo'lda beradi (bir marta)
create or replace function public.award_flagged_prize(p_admin uuid, p_contest bigint, p_user uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if not exists (
    select 1 from contest_entries e join contests c on c.id = e.contest_id and c.kind = 'weekly'
    join attempts a on a.id = e.attempt_id and a.flagged
    where e.contest_id = p_contest and e.user_id = p_user and e.rank = 1
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_winner');
  end if;
  update contest_entries set prize_manual_at = now()
  where contest_id = p_contest and user_id = p_user and prize_manual_at is null;
  if not found then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  perform add_premium_days(p_user, 30, 'prize');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.award_flagged_prize(uuid, bigint, uuid) from public, anon, authenticated;
grant execute on function public.award_flagged_prize(uuid, bigint, uuid) to service_role;
