-- Blits: 10 savol, har biriga 30 soniya. Bepul tarifda kuniga 1 marta, Premium'da cheksiz.
create or replace function public.start_blitz(p_user uuid, p_premium boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  existing uuid;
  day_start timestamptz := (public.uz_today())::timestamp at time zone 'Asia/Tashkent';
  ids bigint[];
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('blitz:' || p_user::text));
  -- Ketma-ket bosilsa (sekin internet) — yangi urinish emas, o'shanisi
  select id into existing from attempts
   where user_id = p_user and label = 'blitz' and finished_at is null and started_at > now() - interval '90 seconds'
   order by started_at desc limit 1;
  if existing is not null then return jsonb_build_object('ok', true, 'id', existing); end if;
  if not p_premium and exists (select 1 from attempts where user_id = p_user and label = 'blitz' and started_at >= day_start) then
    return jsonb_build_object('ok', false, 'reason', 'limit');
  end if;
  select coalesce(array_agg(id), '{}') into ids from (
    select q.id from questions q
    where q.status = 'published' and q.pool = 'practice' and q.type = 'single'
    order by random() limit 10
  ) s;
  if coalesce(array_length(ids, 1), 0) = 0 then return jsonb_build_object('ok', false, 'reason', 'no_questions'); end if;
  insert into attempts (user_id, mode, label, question_ids) values (p_user, 'practice', 'blitz', ids) returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;
revoke all on function public.start_blitz(uuid, boolean) from public, anon, authenticated;
grant execute on function public.start_blitz(uuid, boolean) to service_role;
