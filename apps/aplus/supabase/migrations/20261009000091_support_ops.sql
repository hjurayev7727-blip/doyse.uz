-- Yordam (AI + operator) va ops ogohlantirishlari (09.10):
--  1. support_messages: bot va Mini App'dagi yordam suhbatlari (admin ko'rishi uchun jurnal).
--  2. support_quota + support_quota_hit: kunlik limit (Toshkent kuni bo'yicha, barcha serverless nusxalar uchun umumiy).
--  3. support_relay: operatorga yuborilgan xabar → foydalanuvchi (javob manzili xabar id'si bo'yicha, matndan emas).
--  4. support_sessions: botdagi «Savol berish» / «Operator» rejimi (30 daqiqa).
--  5. ops_alerts + ops_alert_claim: bir xil ogohlantirish oyna ichida takrorlanmaydi.
--  6. ops_failures: cron/bot qadamlaridagi xatolar (tick ularni adminga yuboradi).
--  7. ops_pending_receipts, ops_client_errors: tekshiruvlar uchun bitta so'rovli yordamchilar.
-- Hammasi faqat server (service role) uchun. Takror ishga tushirilsa ham xato bermaydi.

-- ─────────────────────── 1. Yordam suhbatlari ───────────────────────
create table if not exists public.support_messages (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid references public.profiles (id) on delete set null,
  telegram_id bigint,
  channel     text not null check (channel in ('bot', 'app')),
  role        text not null check (role in ('user', 'ai', 'operator', 'system')),
  body        text not null check (length(body) between 1 and 4000),
  handoff     boolean not null default false,       -- operatorga yuborildi
  operator_id uuid references public.profiles (id) on delete set null
);
create index if not exists support_messages_created_idx on public.support_messages (created_at desc);
create index if not exists support_messages_user_idx on public.support_messages (user_id, created_at desc) where user_id is not null;
create index if not exists support_messages_tg_idx on public.support_messages (telegram_id, created_at desc) where telegram_id is not null;

-- ─────────────────────── 2. Kunlik limit ───────────────────────
create table if not exists public.support_quota (
  key   text not null check (length(key) between 1 and 200),
  day   date not null,
  count int not null default 0,
  primary key (key, day)
);

-- true — ruxsat (hisoblandi), false — bugungi limit tugagan
create or replace function public.support_quota_hit(p_key text, p_limit int) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare
  v int;
  v_day date := (now() at time zone 'Asia/Tashkent')::date;
begin
  if coalesce(p_limit, 0) <= 0 or coalesce(p_key, '') = '' then return false; end if;
  insert into support_quota (key, day, count) values (left(p_key, 200), v_day, 1)
  on conflict (key, day) do update set count = support_quota.count + 1
  where support_quota.count < p_limit
  returning count into v;
  -- eski kunlarni vaqti-vaqti bilan tozalash
  if random() < 0.02 then delete from support_quota where day < v_day - 7; end if;
  return v is not null;
end $$;

-- ─────────────────────── 3. Operator javoblari xaritasi ───────────────────────
create table if not exists public.support_relay (
  admin_chat_id    bigint not null,
  admin_message_id bigint not null,
  telegram_id      bigint,
  user_id          uuid references public.profiles (id) on delete cascade,
  created_at       timestamptz not null default now(),
  primary key (admin_chat_id, admin_message_id),
  check (telegram_id is not null or user_id is not null)
);
create index if not exists support_relay_created_idx on public.support_relay (created_at);

-- ─────────────────────── 4. Botdagi yordam rejimi ───────────────────────
create table if not exists public.support_sessions (
  telegram_id bigint primary key,
  mode        text not null check (mode in ('ai', 'op')),
  until       timestamptz not null
);

-- ─────────────────────── 5. Ogohlantirishlar (takrorlanmasin) ───────────────────────
create table if not exists public.ops_alerts (
  key          text primary key check (length(key) between 1 and 200),
  last_sent_at timestamptz not null default now(),
  suppressed   int not null default 0,          -- oxirgi yuborilgandan beri takrorlar (yuborilmagan)
  detail       text
);

-- send=true — yuborish kerak (oyna o'tgan yoki birinchi marta); false — takror, faqat hisoblanadi
create or replace function public.ops_alert_claim(p_key text, p_window_sec int, p_detail text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_key text := left(coalesce(p_key, ''), 200);
  v_prev int;
begin
  if v_key = '' then return jsonb_build_object('send', false, 'suppressed', 0); end if;
  select a.suppressed into v_prev from ops_alerts a
   where a.key = v_key and a.last_sent_at <= now() - make_interval(secs => greatest(coalesce(p_window_sec, 0), 0))
   for update;
  if found then
    update ops_alerts set last_sent_at = now(), suppressed = 0, detail = left(p_detail, 500) where key = v_key;
    return jsonb_build_object('send', true, 'suppressed', coalesce(v_prev, 0));
  end if;
  insert into ops_alerts (key, detail) values (v_key, left(p_detail, 500)) on conflict (key) do nothing;
  if found then return jsonb_build_object('send', true, 'suppressed', 0); end if;
  update ops_alerts set suppressed = suppressed + 1 where key = v_key;
  return jsonb_build_object('send', false, 'suppressed', 0);
end $$;

-- ─────────────────────── 6. Cron/bot qadamlaridagi xatolar ───────────────────────
create table if not exists public.ops_failures (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  job        text not null check (length(job) between 1 and 80),
  error      text
);
create index if not exists ops_failures_created_idx on public.ops_failures (created_at desc);

-- So'nggi oynadagi xatolar: ish bo'yicha soni va namuna
create or replace function public.ops_recent_failures(p_since timestamptz) returns table (job text, n int, sample text)
language sql stable security definer set search_path = public as $$
  select f.job, count(*)::int, left(max(coalesce(f.error, '?')), 300)
  from ops_failures f where f.created_at >= p_since
  group by f.job order by count(*) desc limit 20;
$$;

-- ─────────────────────── 7. Tekshiruvlar ───────────────────────
-- Qo'lda to'lov cheklari: p_hours soatdan ortiq kutayotganlar
create or replace function public.ops_pending_receipts(p_hours int default 2) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'count', count(*)::int,
    'oldest', min(created_at),
    'dars', count(*) filter (where group_request_id is not null)::int)
  from payments
  where status = 'pending' and provider = 'manual' and created_at < now() - make_interval(hours => greatest(coalesce(p_hours, 2), 0));
$$;

-- Mini App xatolari: so'nggi 1 soat va oldingi 24 soatdagi soatlik o'rtacha
create or replace function public.ops_client_errors(p_now timestamptz default now()) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'last_hour', count(*) filter (where created_at >= p_now - interval '1 hour')::int,
    'prev_24h', count(*) filter (where created_at < p_now - interval '1 hour')::int,
    'top', (select left(string_agg(x.m, ' | '), 400) from (
              select left(coalesce(c.message, c.kind), 100) || ' ×' || count(*) as m
              from client_logs c
              where c.created_at >= p_now - interval '1 hour' and c.created_at < p_now and c.kind in ('error', 'rejection')
              group by left(coalesce(c.message, c.kind), 100) order by count(*) desc limit 3) x))
  from client_logs
  where created_at >= p_now - interval '25 hours' and created_at < p_now and kind in ('error', 'rejection');
$$;
create index if not exists client_logs_kind_created_idx on public.client_logs (kind, created_at desc);

-- ─────────────────────── Ruxsatlar ───────────────────────
alter table public.support_messages enable row level security;
alter table public.support_quota enable row level security;
alter table public.support_relay enable row level security;
alter table public.support_sessions enable row level security;
alter table public.ops_alerts enable row level security;
alter table public.ops_failures enable row level security;
revoke all on public.support_messages, public.support_quota, public.support_relay, public.support_sessions,
  public.ops_alerts, public.ops_failures from anon, authenticated;
revoke all on function public.support_quota_hit(text, int), public.ops_alert_claim(text, int, text),
  public.ops_recent_failures(timestamptz), public.ops_pending_receipts(int), public.ops_client_errors(timestamptz)
  from public, anon, authenticated;
grant all on public.support_messages, public.support_quota, public.support_relay, public.support_sessions,
  public.ops_alerts, public.ops_failures to service_role;
grant execute on function public.support_quota_hit(text, int), public.ops_alert_claim(text, int, text),
  public.ops_recent_failures(timestamptz), public.ops_pending_receipts(int), public.ops_client_errors(timestamptz)
  to service_role;
