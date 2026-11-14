-- Kanal postlari: quiz (Telegram so'rovnoma-viktorina). poll bo'lsa — text savol bo'ladi (≤ 300 belgi),
-- poll = {"options": [...≤100 belgi], "correct": n, "explanation": "≤200 belgi"}.
alter table public.channel_posts add column poll jsonb;
alter table public.channel_posts add constraint channel_posts_poll_check check (
  poll is null or (
    jsonb_typeof(poll -> 'options') = 'array'
    and jsonb_array_length(poll -> 'options') between 2 and 10
    and (poll ->> 'correct')::int between 0 and jsonb_array_length(poll -> 'options') - 1
    and length(text) <= 300
  )
);
