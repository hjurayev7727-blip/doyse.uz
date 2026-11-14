-- Musobaqada aldashga qarshi sozlamalar:
--   shuffle_first   — boshidagi N ta savol har ishtirokchida boshqa tartibda (variant: 35 ta yopiq), qolganlari joyida;
--   shuffle_options — javob variantlari ham aralashtiriladi (ilova tomonida, deterministik);
--   require_telegram — faqat Telegram bog'langan hisoblar qatnashadi (ikkinchi hisob ochishni qiyinlashtiradi).
alter table public.contests
  add column shuffle_first int check (shuffle_first between 2 and 500),
  add column shuffle_options boolean not null default false,
  add column require_telegram boolean not null default false;
grant select (shuffle_first, shuffle_options, require_telegram) on public.contests to anon, authenticated;

create or replace function public.start_contest(p_user uuid, p_contest bigint, p_premium boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  c contests%rowtype;
  existing uuid;
  new_id uuid;
  ids bigint[];
  k int;
begin
  select * into c from contests where id = p_contest;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if now() < c.starts_at then return jsonb_build_object('ok', false, 'reason', 'not_started'); end if;
  if now() >= c.ends_at then return jsonb_build_object('ok', false, 'reason', 'ended'); end if;
  if c.is_premium and not p_premium then return jsonb_build_object('ok', false, 'reason', 'premium'); end if;
  if c.require_telegram and not exists (select 1 from profiles where id = p_user and telegram_id is not null) then
    return jsonb_build_object('ok', false, 'reason', 'telegram');
  end if;
  perform pg_advisory_xact_lock(hashtext('contest:' || p_user::text || ':' || p_contest::text));
  select attempt_id into existing from contest_entries where contest_id = p_contest and user_id = p_user;
  if existing is not null then return jsonb_build_object('ok', true, 'id', existing); end if;
  ids := c.question_ids;
  if c.shuffle_first is not null then
    k := least(c.shuffle_first, coalesce(array_length(ids, 1), 0));
    ids := coalesce((select array_agg(x order by random()) from unnest(ids[1:k]) x), '{}') || coalesce(ids[k + 1:], '{}');
  end if;
  insert into attempts (user_id, mode, question_ids, deadline_at)
  values (p_user, 'contest', ids,
          case when c.duration_min is null then c.ends_at else least(now() + make_interval(mins => c.duration_min), c.ends_at) end)
  returning id into new_id;
  insert into contest_entries (contest_id, user_id, attempt_id) values (p_contest, p_user, new_id);
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;
