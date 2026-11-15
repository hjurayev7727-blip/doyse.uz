-- v8 2-bosqich (16.11, egasi): do'stlar va juft seriya, asinxron duel, jokerlar hisobi, tanga bilan ochilgan sinov variantlari,
-- ilovadan «Ustozga savol» ovozlari. Tanga — DOYSE hamyonida (apps/api/src/apbridge.mjs), bu yerda saqlanmaydi.
-- Hamma yozish — server amallari orqali (service_role); talaba faqat o'z qatorlarini o'qiydi.

-- Do'st taklif kodi (havola: /app/dost/<kod>)
create table if not exists public.friend_codes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  created_at timestamptz not null default now()
);

-- Do'stlik — juftlik bitta qator (a < b); juft seriya shu juftlikdan, daily_usage bo'yicha hisoblanadi
create table if not exists public.friendships (
  a uuid not null references public.profiles (id) on delete cascade,
  b uuid not null references public.profiles (id) on delete cascade,
  pair boolean not null default false,                 -- juft seriya yoqilgan
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists friendships_b on public.friendships (b);

-- Asinxron duel: yaratuvchi 10 savolni ishlaydi, raqib (do'st havola orqali yoki tasodifiy) aynan shu savollarni
create table if not exists public.duels (
  id uuid primary key default gen_random_uuid(),
  creator uuid not null references public.profiles (id) on delete cascade,
  opponent uuid references public.profiles (id) on delete set null,
  question_ids bigint[] not null,
  kind text not null default 'friend' check (kind in ('friend', 'rand')),   -- 'rand' — tasodifiy raqib uchun ochiq; 'friend' — faqat havola orqali
  c_attempt uuid references public.attempts (id) on delete set null,
  o_attempt uuid references public.attempts (id) on delete set null,
  c_correct int, c_ms int,
  o_correct int, o_ms int,
  created_at timestamptz not null default now(),
  check (opponent is null or opponent <> creator)
);
create index if not exists duels_creator on public.duels (creator, created_at desc);
create index if not exists duels_opponent on public.duels (opponent, created_at desc);
create index if not exists duels_open_rand on public.duels (created_at) where kind = 'rand' and opponent is null;

-- Jokerlar: urinishda har turdan birinchisi bepul, keyingisi tangaga (server sanaydi)
create table if not exists public.attempt_jokers (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  kind text not null check (kind in ('50', 'mod')),
  n int not null default 0,
  primary key (attempt_id, kind)
);

-- Tanga bilan ochilgan sinov variantlari (bepul tarif)
create table if not exists public.variant_unlocks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  number int not null,
  created_at timestamptz not null default now(),
  primary key (user_id, number)
);

-- «Ustozga savol» — ilovadan ham (care_questions — guruhdagi postga reply bilan ham to'ladi), «menda ham» ovozlari
alter table public.care_questions add column if not exists user_id uuid references public.profiles (id) on delete set null;
create table if not exists public.care_question_votes (
  question_id bigint not null references public.care_questions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (question_id, user_id)
);

alter table public.friend_codes enable row level security;
alter table public.friendships enable row level security;
alter table public.duels enable row level security;
alter table public.attempt_jokers enable row level security;
alter table public.variant_unlocks enable row level security;
alter table public.care_question_votes enable row level security;

create policy friend_codes_own on public.friend_codes for select using (user_id = auth.uid());
create policy friendships_own on public.friendships for select using (a = auth.uid() or b = auth.uid());
create policy duels_own on public.duels for select using (creator = auth.uid() or opponent = auth.uid());
create policy variant_unlocks_own on public.variant_unlocks for select using (user_id = auth.uid());
create policy care_votes_own on public.care_question_votes for select using (user_id = auth.uid());
-- attempt_jokers — faqat server (service_role), o'qish ham
grant select on public.friend_codes, public.friendships, public.duels, public.variant_unlocks, public.care_question_votes to authenticated;

-- Duel urinishi: berilgan savollar bilan mashq urinishi (javob darhol ochiladi — mashq rejimi), bir duelga bir urinish
create or replace function public.start_duel_attempt(p_user uuid, p_duel uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  d public.duels;
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('duel:' || p_duel::text));
  select * into d from duels where id = p_duel;
  if d.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if d.creator = p_user then
    if d.c_attempt is not null then return jsonb_build_object('ok', true, 'id', d.c_attempt); end if;
    insert into attempts (user_id, mode, label, question_ids) values (p_user, 'practice', 'duel', d.question_ids) returning id into new_id;
    update duels set c_attempt = new_id where id = p_duel;
  elsif d.opponent is null or d.opponent = p_user then
    if d.o_attempt is not null then return jsonb_build_object('ok', true, 'id', d.o_attempt); end if;
    insert into attempts (user_id, mode, label, question_ids) values (p_user, 'practice', 'duel', d.question_ids) returning id into new_id;
    update duels set opponent = p_user, o_attempt = new_id where id = p_duel;
  else
    return jsonb_build_object('ok', false, 'reason', 'taken');
  end if;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;
revoke all on function public.start_duel_attempt(uuid, uuid) from public, anon, authenticated;
grant execute on function public.start_duel_attempt(uuid, uuid) to service_role;

-- Duel savollari — butun mashq bankidan tasodifiy (single), faqat server
create or replace function public.duel_question_ids(p_n int) returns bigint[]
language sql volatile security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from (
    select id from questions where status = 'published' and pool = 'practice' and type = 'single' order by random() limit greatest(1, least(p_n, 20))
  ) s;
$$;
revoke all on function public.duel_question_ids(int) from public, anon, authenticated;
grant execute on function public.duel_question_ids(int) to service_role;
