-- Musobaqa: har bir ishtirokchiga alohida vaqt (masalan, 20:00–22:00 oynasida 90 daqiqa).
-- duration_min bo'lmasa — avvalgidek, urinish musobaqa tugaguncha davom etadi.
alter table public.contests add column duration_min int check (duration_min between 1 and 600);

create or replace function public.start_contest(p_user uuid, p_contest bigint, p_premium boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  c contests%rowtype;
  existing uuid;
  new_id uuid;
begin
  select * into c from contests where id = p_contest;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if now() < c.starts_at then return jsonb_build_object('ok', false, 'reason', 'not_started'); end if;
  if now() >= c.ends_at then return jsonb_build_object('ok', false, 'reason', 'ended'); end if;
  if c.is_premium and not p_premium then return jsonb_build_object('ok', false, 'reason', 'premium'); end if;
  perform pg_advisory_xact_lock(hashtext('contest:' || p_user::text || ':' || p_contest::text));
  select attempt_id into existing from contest_entries where contest_id = p_contest and user_id = p_user;
  if existing is not null then return jsonb_build_object('ok', true, 'id', existing); end if;
  insert into attempts (user_id, mode, question_ids, deadline_at)
  values (p_user, 'contest', c.question_ids,
          case when c.duration_min is null then c.ends_at else least(now() + make_interval(mins => c.duration_min), c.ends_at) end)
  returning id into new_id;
  insert into contest_entries (contest_id, user_id, attempt_id) values (p_contest, p_user, new_id);
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;
grant select (duration_min) on public.contests to anon, authenticated;
