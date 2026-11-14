-- 10.10 (12-poll): SUPER guruh — «ustoz shaxsiy e'tibori». Yozma javob va haftalik hisobot: AI/avtomatik qoralama → ustoz panelda tasdiq → o'quvchiga botda.
-- Ovozli xabar uchun guruhdagi savollar (juma postiga reply) yig'iladi.
alter table public.groups add column if not exists personal_care boolean not null default false;

create table if not exists public.care_reviews (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('yozma', 'hafta')),
  ref text not null, -- yozma: attempt id; hafta: hafta boshi (YYYY-MM-DD)
  title text not null,
  draft text not null,
  final text,
  status text not null default 'draft' check (status in ('draft', 'sent', 'skipped')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (kind, user_id, ref)
);
create index if not exists care_reviews_group_status on public.care_reviews (group_id, status);
alter table public.care_reviews enable row level security; -- faqat service role (ustoz paneli server amallari)

create table if not exists public.care_questions (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups(id) on delete cascade,
  tg_user_id bigint not null,
  name text not null,
  body text not null,
  message_id bigint,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index if not exists care_questions_group on public.care_questions (group_id, answered_at);
create unique index if not exists care_questions_msg on public.care_questions (group_id, message_id);
alter table public.care_questions enable row level security;
