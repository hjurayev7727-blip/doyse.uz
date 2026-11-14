-- Telegram guruhida jonli quiz (ism-ism natija) va bot orqali yozma vazifa javoblari. Faqat service_role.
create table if not exists public.group_quizzes (
  id bigserial primary key,
  chat_id bigint not null,
  title text not null,
  total int not null default 0,
  status text not null default 'running' check (status in ('running', 'done')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists group_quizzes_chat_running on public.group_quizzes (chat_id) where status = 'running';

create table if not exists public.group_quiz_polls (
  poll_id text primary key,
  quiz_id bigint not null references public.group_quizzes (id) on delete cascade,
  idx int not null,
  correct int not null,
  message_id bigint
);
create index if not exists group_quiz_polls_quiz on public.group_quiz_polls (quiz_id);

create table if not exists public.group_quiz_answers (
  poll_id text not null references public.group_quiz_polls (poll_id) on delete cascade,
  tg_user_id bigint not null,
  name text not null default '',
  username text,
  option int not null,
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key (poll_id, tg_user_id)
);

create table if not exists public.group_homeworks (
  id bigserial primary key,
  chat_id bigint not null,
  title text not null,
  body text not null,
  due_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.homework_answers (
  id bigserial primary key,
  homework_id bigint not null references public.group_homeworks (id) on delete cascade,
  tg_user_id bigint not null,
  name text not null default '',
  username text,
  body text not null check (char_length(body) between 1 and 4096),
  late boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists homework_answers_hw on public.homework_answers (homework_id, tg_user_id);

-- /vazifa bosgan foydalanuvchining keyingi xabarlari shu vazifaga javob sifatida yoziladi (/tayyor gacha)
create table if not exists public.bot_hw_state (
  tg_user_id bigint primary key,
  homework_id bigint not null references public.group_homeworks (id) on delete cascade,
  updated_at timestamptz not null default now()
);

alter table public.group_quizzes enable row level security;
alter table public.group_quiz_polls enable row level security;
alter table public.group_quiz_answers enable row level security;
alter table public.group_homeworks enable row level security;
alter table public.homework_answers enable row level security;
alter table public.bot_hw_state enable row level security;
revoke all on public.group_quizzes, public.group_quiz_polls, public.group_quiz_answers, public.group_homeworks, public.homework_answers, public.bot_hw_state from anon, authenticated;
