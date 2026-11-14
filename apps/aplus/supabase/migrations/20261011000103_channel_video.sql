-- 11.10: kanal navbatida video post (Payme reklama videosi 07:00 da) — Telegram file_id
alter table public.channel_posts add column if not exists video_file_id text;
