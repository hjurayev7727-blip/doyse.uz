-- Guruh vazifasi Dars tabida: A+ guruhiga bog'lanadi, materiallar (PDF, maxfiy bucket), yozma savollar ro'yxati,
-- javob ilovada (user_id, savol raqami bilan) yoki botda (tg_user_id) yoziladi.
alter table public.group_homeworks
  add column if not exists group_id bigint references public.groups (id) on delete cascade,
  add column if not exists topic text,
  add column if not exists questions text[] not null default '{}',
  add column if not exists materials jsonb not null default '[]';
create index if not exists group_homeworks_group on public.group_homeworks (group_id, created_at desc);

alter table public.homework_answers
  add column if not exists user_id uuid references public.profiles (id) on delete cascade,
  add column if not exists question_no int;
alter table public.homework_answers alter column tg_user_id drop not null;
create unique index if not exists homework_answers_app on public.homework_answers (homework_id, user_id, question_no) where user_id is not null and question_no is not null;

do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('materials', 'materials', false) on conflict (id) do nothing;
  end if;
end $$;
