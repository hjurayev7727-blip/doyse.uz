-- Mijoz tomonidagi xatolar va Mini App diagnostikasi (Telegram ichidagi muammolarni ko'rish uchun)
create table if not exists public.client_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid,
  kind text not null,
  url text,
  ua text,
  message text,
  extra jsonb
);
create index if not exists client_logs_created_idx on public.client_logs (created_at desc);
alter table public.client_logs enable row level security;
-- Faqat server (service role) yozadi va o'qiydi
