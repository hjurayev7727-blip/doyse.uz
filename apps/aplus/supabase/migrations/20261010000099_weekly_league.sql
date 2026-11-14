-- v6g haftalik liga (docs/QARORLAR-TEZLIK-v6.md #27): 10 kishilik guruhlar, top 3 ko'tariladi, oxirgi 3 tushadi;
-- Bronza(0) → Kumush(1) → Oltin(2) → A+ ligasi(3); hafta dushanba 00:00 (Asia/Tashkent) da yangilanadi.
-- Ball = shu haftadagi to'g'ri javoblar soni (XP yo'q, #15). Ball saqlanmaydi — attempt_answers dan hisoblanadi.
-- Foydalanuvchi haftadagi birinchi javobidan keyin my_league() chaqirilganda guruhga qo'shiladi (bo'sh guruhlar bo'lmaydi).

create table if not exists public.league_players (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  tier smallint not null default 0 check (tier between 0 and 3),
  updated_at timestamptz not null default now()
);

create table if not exists public.league_groups (
  id bigserial primary key,
  week_start date not null,
  tier smallint not null check (tier between 0 and 3),
  size smallint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists league_groups_open_idx on public.league_groups (week_start, tier, size);

create table if not exists public.league_members (
  week_start date not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  group_id bigint not null references public.league_groups(id) on delete cascade,
  tier smallint not null,
  final_rank smallint,
  final_score int,
  moved smallint, -- yakunda: 1 ko'tarildi, -1 tushdi, 0 qoldi
  joined_at timestamptz not null default now(),
  primary key (week_start, user_id)
);
create index if not exists league_members_group_idx on public.league_members (group_id);

create table if not exists public.league_rollovers (
  week_start date primary key,
  done_at timestamptz not null default now()
);

-- Mijozga to'g'ridan yopiq: faqat quyidagi security definer funksiyalar orqali
alter table public.league_players enable row level security;
alter table public.league_groups enable row level security;
alter table public.league_members enable row level security;
alter table public.league_rollovers enable row level security;
revoke all on public.league_players, public.league_groups, public.league_members, public.league_rollovers from anon, authenticated;
grant all on public.league_players, public.league_groups, public.league_members, public.league_rollovers to service_role;
grant usage, select on sequence public.league_groups_id_seq to service_role;

create or replace function public.league_week(p_at timestamptz default now())
returns date language sql stable as $$
  select date_trunc('week', p_at at time zone 'Asia/Tashkent')::date
$$;

-- Guruh a'zolarining haftalik bali (to'g'ri javoblar)
create or replace function public.league_scores(p_group bigint)
returns table (user_id uuid, score int, rnk int)
language sql stable security definer set search_path = public as $$
  with g as (select week_start from league_groups where id = p_group),
  s as (
    select m.user_id, m.joined_at,
      (select count(*) from attempt_answers aa join attempts a on a.id = aa.attempt_id
        where a.user_id = m.user_id and aa.is_correct
          and aa.answered_at >= ((select week_start from g)::timestamp at time zone 'Asia/Tashkent')
          and aa.answered_at < (((select week_start from g) + 7)::timestamp at time zone 'Asia/Tashkent'))::int as score
    from league_members m where m.group_id = p_group
  )
  select user_id, score, (row_number() over (order by score desc, joined_at))::int from s
$$;
revoke all on function public.league_scores(bigint) from public, anon, authenticated;
grant execute on function public.league_scores(bigint) to service_role;

-- O'tgan haftani yakunlash: top 3 (ball > 0) — bir daraja yuqori, oxirgi 3 — bir daraja past (guruhda kamida 4 kishi bo'lsa).
-- Takroriy chaqiruv xavfsiz (league_rollovers). Cron va my_league() chaqiradi.
create or replace function public.league_rollover(p_week date default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  w date := coalesce(p_week, public.league_week() - 7);
  g record;
  r record;
  n int;
  moved_count int := 0;
  mv smallint;
begin
  if w >= public.league_week() then return 0; end if; -- joriy haftani yakunlab bo'lmaydi
  insert into league_rollovers (week_start) values (w) on conflict do nothing;
  if not found then return 0; end if;
  for g in select id, tier, size from league_groups where week_start = w loop
    n := g.size;
    for r in select * from league_scores(g.id) loop
      mv := case
        when r.rnk <= 3 and r.score > 0 and g.tier < 3 then 1
        when n >= 4 and r.rnk > n - 3 and r.rnk > 3 and g.tier > 0 then -1
        else 0 end;
      update league_members set final_rank = r.rnk, final_score = r.score, moved = mv where week_start = w and user_id = r.user_id;
      if mv <> 0 then
        insert into league_players (user_id, tier, updated_at) values (r.user_id, g.tier + mv, now())
          on conflict (user_id) do update set tier = excluded.tier, updated_at = now();
        moved_count := moved_count + 1;
      end if;
    end loop;
  end loop;
  return moved_count;
end $$;
revoke all on function public.league_rollover(date) from public, anon, authenticated;
grant execute on function public.league_rollover(date) to service_role;

-- Joriy foydalanuvchining ligasi: kerak bo'lsa o'tgan hafta yakunlanadi va guruhga qo'shiladi (haftada ≥ 1 javob bo'lsa).
-- Qaytaradi: {joined, tier, week_start, rows:[{rank, name, score, is_me}], my_rank, last:{rank, moved, tier}}
create or replace function public.my_league()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  w date := public.league_week();
  t smallint;
  gid bigint;
  v_rows jsonb;
  myr int;
  v_last jsonb;
begin
  if me is null then return jsonb_build_object('joined', false); end if;
  perform public.league_rollover(w - 7);
  select coalesce((select tier from league_players where user_id = me), 0) into t;
  select jsonb_build_object('rank', final_rank, 'moved', moved, 'tier', tier) into v_last
    from league_members where user_id = me and week_start = w - 7;
  select group_id into gid from league_members where week_start = w and user_id = me;
  if gid is null then
    if not exists (select 1 from attempt_answers aa join attempts a on a.id = aa.attempt_id
                   where a.user_id = me and aa.answered_at >= (w::timestamp at time zone 'Asia/Tashkent')) then
      return jsonb_build_object('joined', false, 'tier', t, 'week_start', w, 'last', v_last);
    end if;
    perform pg_advisory_xact_lock(hashtext('league:' || w || ':' || t));
    select id into gid from league_groups where week_start = w and tier = t and size < 10 order by id limit 1 for update;
    if gid is null then
      insert into league_groups (week_start, tier) values (w, t) returning id into gid;
    end if;
    insert into league_members (week_start, user_id, group_id, tier) values (w, me, gid, t) on conflict do nothing;
    if found then update league_groups set size = size + 1 where id = gid; end if;
    select group_id into gid from league_members where week_start = w and user_id = me;
  end if;
  select jsonb_agg(jsonb_build_object('rank', s.rnk, 'name', case when p.id = me then 'Siz' when p.leaderboard_visible then public.public_name(p.full_name) else 'Talaba' end,
           'score', s.score, 'is_me', p.id = me) order by s.rnk),
         max(s.rnk) filter (where p.id = me)
    into v_rows, myr
    from league_scores(gid) s join profiles p on p.id = s.user_id;
  return jsonb_build_object('joined', true, 'tier', (select tier from league_groups where id = gid), 'week_start', w,
    'rows', coalesce(v_rows, '[]'::jsonb), 'my_rank', myr, 'last', v_last);
end $$;
revoke all on function public.my_league() from public, anon;
grant execute on function public.my_league() to authenticated, service_role;
