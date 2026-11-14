-- Kanalga bot nomidan rejalashtirilgan postlar (Vercel cron yuboradi; kompyuter yoqiq bo'lishi shart emas).
create table public.channel_posts (
  id         bigserial primary key,
  chat       text not null,                -- '@huquq_klubi'
  send_at    timestamptz not null,
  photo_file_id text,                      -- Telegram file_id (bot avval yuklagan)
  text       text not null,                -- HTML; rasm bo'lsa — izoh (1024 belgigacha)
  buttons    jsonb not null default '[]',  -- [[{text,url}]]
  sent_at    timestamptz,
  error      text,
  created_at timestamptz not null default now()
);
alter table public.channel_posts enable row level security;
revoke all on public.channel_posts from anon, authenticated;
grant all on public.channel_posts to service_role;
grant usage, select on sequence public.channel_posts_id_seq to service_role;
