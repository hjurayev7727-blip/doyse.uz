-- Guruh avtomatikasi va TG ↔ platforma sinxron (docs/KURS-REJA.md «Guruh avtomatikasi va sinxron»).
-- Faqat service_role (server) ishlatadi.

-- Bot Telegram guruhida ko'rgan odamlar (Bot API to'liq a'zolar ro'yxatini bermaydi)
create table if not exists public.tg_group_members (
  chat_id bigint not null,
  tg_user_id bigint not null,
  name text not null default '',
  username text,
  status text not null default 'member' check (status in ('member', 'admin', 'left', 'kicked')),
  source text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  left_at timestamptz,
  invited_at timestamptz,
  primary key (chat_id, tg_user_id)
);
create index if not exists tg_group_members_user on public.tg_group_members (tg_user_id);

-- Guruhga avtomatik postlar (takror yuborilmasin; kechagi pin olinadi)
create table if not exists public.group_posts (
  group_id bigint not null references public.groups (id) on delete cascade,
  day date not null,
  kind text not null,
  message_id bigint,
  created_at timestamptz not null default now(),
  primary key (group_id, day, kind)
);

-- Bir martalik ogohlantirishlar (qarz eslatmasi, ustozga xabar, shaxsiy natija) — takrorlanmasin
create table if not exists public.bot_notices (
  key text primary key,
  created_at timestamptz not null default now()
);

-- Keyinroq o'chiriladigan bot xabarlari (yangi a'zoga salom — 1 daqiqa)
create table if not exists public.bot_deletions (
  chat_id bigint not null,
  message_id bigint not null,
  delete_at timestamptz not null,
  primary key (chat_id, message_id)
);

-- Jonli quiz savollari (kun bo'yicha; 09_DARS_MATERIALLARI dagi QUIZ fayllaridan import)
create table if not exists public.day_quiz_items (
  day date not null,
  idx int not null,
  question text not null,
  options text[] not null,
  correct int not null,
  explanation text,
  primary key (day, idx)
);

alter table public.group_quizzes
  add column if not exists group_id bigint references public.groups (id) on delete set null,
  add column if not exists day date,
  add column if not exists next_idx int not null default 0,
  add column if not exists next_at timestamptz,
  add column if not exists lock_until timestamptz;
create unique index if not exists group_quizzes_group_day on public.group_quizzes (group_id, day) where group_id is not null and day is not null;

alter table public.tg_group_members enable row level security;
alter table public.group_posts enable row level security;
alter table public.bot_notices enable row level security;
alter table public.bot_deletions enable row level security;
alter table public.day_quiz_items enable row level security;
revoke all on public.tg_group_members, public.group_posts, public.bot_notices, public.bot_deletions, public.day_quiz_items from anon, authenticated;

insert into public.badges (code, title, description, icon) values
  ('week_star', 'Hafta yulduzi', 'Guruhning haftalik reytingida top-3 ga kirdingiz', '⭐')
on conflict (code) do nothing;

-- Kun bo'yicha a'zolar holati (20:00 ro'yxati, nazorat sahifasi)
create or replace function public.group_day_status(p_group bigint, p_day date)
returns table (user_id uuid, full_name text, telegram_id bigint, total int, done int, answered int)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.full_name, p.telegram_id,
         count(s.id)::int,
         count(a.finished_at)::int,
         coalesce(sum((select count(*) from attempt_answers aa where aa.attempt_id = a.id)), 0)::int
  from group_members m
  join profiles p on p.id = m.user_id
  left join (assignments s
             join course_items i on i.id = s.course_item_id
             join group_courses gc on gc.group_id = s.group_id)
    on s.group_id = m.group_id and (i.day + gc.shift_days) = p_day
  left join lateral (select * from attempts x where x.user_id = m.user_id and x.assignment_id = s.id order by started_at limit 1) a on true
  where m.group_id = p_group
  group by m.user_id, p.full_name, p.telegram_id;
$$;

-- Guruhning tugatilmagan, muddati o'tgan kurs topshiriqlari (qarzlar)
create or replace function public.group_debts(p_group bigint)
returns table (user_id uuid, full_name text, telegram_id bigint, assignment_id bigint, title text, due_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.full_name, p.telegram_id, s.id, s.title, s.due_at
  from group_members m
  join profiles p on p.id = m.user_id
  join assignments s on s.group_id = m.group_id and s.course_item_id is not null and s.due_at < now() and s.due_at > now() - interval '21 days'
  where m.group_id = p_group
    and not exists (select 1 from attempts a where a.user_id = m.user_id and a.assignment_id = s.id and a.finished_at is not null);
$$;

-- Quizni bitta ishlovchi egallaydi (har daqiqalik tick bir-birini bosmasin)
create or replace function public.claim_group_quiz(p_id bigint, p_secs int) returns boolean
language sql volatile security definer set search_path = public as $$
  update group_quizzes set lock_until = now() + make_interval(secs => p_secs)
  where id = p_id and (lock_until is null or lock_until < now())
  returning true;
$$;

revoke all on function public.group_day_status(bigint, date), public.group_debts(bigint), public.claim_group_quiz(bigint, int) from public, anon, authenticated;
grant execute on function public.group_day_status(bigint, date), public.group_debts(bigint), public.claim_group_quiz(bigint, int) to service_role;
