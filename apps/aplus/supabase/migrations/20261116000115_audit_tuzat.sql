-- 16.11 audit tuzatishlari: ochiq yozish yo'llariga tezlik chegarasi va jurnal tozalash, duel bepul limitdan tashqari,
-- jokerlar atomar va savolga bog'langan, tanga kunlik chegarasi, duel va to'lov indekslari.

-- 1) Tezlik chegarasi (api/klog, bot orqali kirish «start»): kalit + daqiqalik oyna, atomar hisoblagich
create table if not exists public.rate_buckets (
  key text not null,
  bucket timestamptz not null,
  n int not null default 1,
  primary key (key, bucket)
);
alter table public.rate_buckets enable row level security;

-- true — ruxsat (shu oynada p_max dan oshmagan)
create or replace function public.rate_take(p_key text, p_max int, p_window_sec int default 60) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare
  v_n int;
begin
  insert into rate_buckets (key, bucket)
  values (left(p_key, 120), to_timestamp(floor(extract(epoch from now()) / greatest(p_window_sec, 1)) * greatest(p_window_sec, 1)))
  on conflict (key, bucket) do update set n = rate_buckets.n + 1
  returning n into v_n;
  return v_n <= p_max;
end $$;
revoke all on function public.rate_take(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_take(text, int, int) to service_role;

-- Jurnal tozalash (kunlik cron): mijoz xatolari va bot kirish kodlari 14 kun, chegaralar 1 kun, xabar hisoblagichi 3 kun
create or replace function public.cleanup_logs() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a int; b int; c int; d int;
begin
  delete from client_logs where created_at < now() - interval '14 days'; get diagnostics a = row_count;
  delete from bot_logins where created_at < now() - interval '14 days'; get diagnostics b = row_count;
  delete from rate_buckets where bucket < now() - interval '1 day'; get diagnostics c = row_count;
  delete from bot_notices where key like 'cap:%' and created_at < now() - interval '3 days'; get diagnostics d = row_count;
  return jsonb_build_object('client_logs', a, 'bot_logins', b, 'rate', c, 'cap', d);
end $$;
revoke all on function public.cleanup_logs() from public, anon, authenticated;
grant execute on function public.cleanup_logs() to service_role;
create index if not exists bot_logins_created_idx on public.bot_logins (created_at);

-- 2a) attempts.label 'duel' ni qabul qilmasdi (051 cheklovi: diagnostic|smart|blitz) — start_duel_attempt (114) har doim yiqilardi
alter table public.attempts drop constraint if exists attempts_label_check;
alter table public.attempts add constraint attempts_label_check check (label in ('diagnostic', 'smart', 'blitz', 'duel'));

-- 2) answer_prep: duel ham bepul limitga kirmaydi (kuniga DUEL_FREE_DAY ta — server amali sanaydi). Qolgani 098 bilan bir xil.
create or replace function public.answer_prep(p_user uuid, p_attempt uuid, p_question bigint, p_free_limit int)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  a record;
  q record;
  v_premium boolean;
  v_daily uuid;
  v_done int := 0;
begin
  select mode, label into a from attempts where id = p_attempt and user_id = p_user;
  if not found or a.mode not in ('practice', 'review', 'daily', 'assignment') then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  select type, payload, answer, explanation, source_note into q from questions where id = p_question and status = 'published';
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;

  v_premium := exists (select 1 from subscriptions s where s.user_id = p_user and now() between s.starts_at and s.ends_at)
            or exists (select 1 from group_members gm join groups g on g.id = gm.group_id where gm.user_id = p_user and g.grants_premium);

  if v_premium or a.label in ('diagnostic', 'blitz', 'duel') or a.mode in ('assignment', 'daily') then
    return jsonb_build_object('ok', true, 'mode', a.mode, 'limit', null,
      'type', q.type, 'payload', q.payload, 'answer', q.answer, 'explanation', q.explanation, 'source_note', q.source_note);
  end if;
  select id into v_daily from attempts
   where user_id = p_user and mode = 'daily' and started_at >= (public.uz_today()::timestamp at time zone 'Asia/Tashkent')
   limit 1;
  if v_daily is not null then select count(*) into v_done from attempt_answers where attempt_id = v_daily; end if;
  return jsonb_build_object('ok', true, 'mode', a.mode, 'limit', p_free_limit + v_done,
    'type', q.type, 'payload', q.payload, 'answer', q.answer, 'explanation', q.explanation, 'source_note', q.source_note);
end $$;
revoke all on function public.answer_prep(uuid, uuid, bigint, int) from public, anon, authenticated;
grant execute on function public.answer_prep(uuid, uuid, bigint, int) to service_role;

-- 3) Jokerlar: har savolda har turdan bitta ishlatish (natija saqlanadi — qayta chaqiruv o'sha variantlarni qaytaradi),
--    tartib raqami atomar (urinish bo'yicha qulf). paid — tangasi yechilgan (yoki bepul birinchisi).
create table if not exists public.attempt_joker_uses (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id bigint not null,
  kind text not null check (kind in ('50', 'mod')),
  seq int not null,
  gone int[],
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (attempt_id, question_id, kind)
);
alter table public.attempt_joker_uses enable row level security;

create or replace function public.joker_take(p_attempt uuid, p_question bigint, p_kind text, p_gone int[]) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  u attempt_joker_uses;
  v_n int;
begin
  perform pg_advisory_xact_lock(hashtext('jk:' || p_attempt::text));
  select * into u from attempt_joker_uses where attempt_id = p_attempt and question_id = p_question and kind = p_kind;
  if found then
    return jsonb_build_object('again', true, 'seq', u.seq, 'gone', u.gone, 'paid', u.paid);
  end if;
  insert into attempt_jokers (attempt_id, kind, n) values (p_attempt, p_kind, 1)
  on conflict (attempt_id, kind) do update set n = attempt_jokers.n + 1
  returning n into v_n;
  insert into attempt_joker_uses (attempt_id, question_id, kind, seq, gone, paid) values (p_attempt, p_question, p_kind, v_n, p_gone, v_n = 1);
  return jsonb_build_object('again', false, 'seq', v_n, 'gone', p_gone, 'paid', v_n = 1);
end $$;
revoke all on function public.joker_take(uuid, bigint, text, int[]) from public, anon, authenticated;
grant execute on function public.joker_take(uuid, bigint, text, int[]) to service_role;

-- 4) Tanga ishlab olishning kunlik chegarasi (Toshkent kuni). Qaytaradi: berish mumkin bo'lgan miqdor (0..p_n).
--    Manfiy p_n — qaytarish (tanga berilmay qolsa).
create table if not exists public.coin_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default public.uz_today(),
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.coin_days enable row level security;

create or replace function public.coin_quota(p_user uuid, p_n int, p_max int) returns int
language plpgsql volatile security definer set search_path = public as $$
declare
  v_had int;
  v_take int;
begin
  insert into coin_days (user_id, day, n) values (p_user, public.uz_today(), 0) on conflict do nothing;
  select n into v_had from coin_days where user_id = p_user and day = public.uz_today() for update;
  v_take := case when p_n < 0 then greatest(p_n, -v_had) else greatest(0, least(p_n, p_max - v_had)) end;
  update coin_days set n = n + v_take where user_id = p_user and day = public.uz_today();
  return v_take;
end $$;
revoke all on function public.coin_quota(uuid, int, int) from public, anon, authenticated;
grant execute on function public.coin_quota(uuid, int, int) to service_role;

-- Duel g'olibiga tanga haqiqatan berildimi (sahifa «+10 tanga» ni faqat shunda ko'rsatadi)
alter table public.duels add column if not exists coin_paid boolean not null default false;

-- 5) Indekslar: settleDuel urinish bo'yicha duelni qidiradi; Bosh/Premium so'nggi to'lovlarni foydalanuvchi bo'yicha
create index if not exists duels_c_attempt on public.duels (c_attempt) where c_attempt is not null;
create index if not exists duels_o_attempt on public.duels (o_attempt) where o_attempt is not null;
create index if not exists payments_user_created on public.payments (user_id, created_at desc);

-- 6) 08:00/20:00 eslatmalari faqat A+ foydalanuvchisiga (A+ tanishtiruvidan o'tgan): DOYSE orqali yaratilgan profil
--    DOYSE botining o'z eslatmasini oladi — ikki bot bir xil eslatmani takrorlamasin. Qolgani 005 bilan bir xil.
create or replace function public.bot_recipients(p_slot text)
returns table (telegram_id bigint, full_name text, streak_days int, questions_today int, review_due int)
language sql stable security definer set search_path = public as $$
  select p.telegram_id, p.full_name, p.streak_days,
         coalesce(u.questions, 0),
         (select count(*)::int from review_queue r where r.user_id = p.id and r.due_on <= public.uz_today())
  from profiles p
  left join daily_usage u on u.user_id = p.id and u.day = public.uz_today()
  where p.telegram_id is not null and p.bot_enabled and p.onboarded_at is not null
    and case p_slot
      when 'morning' then p.notify_morning
      when 'evening' then p.notify_evening and coalesce(u.questions, 0) < 10
        and p.last_active_on >= public.uz_today() - 7
      else false
    end
  order by p.telegram_id;
$$;
