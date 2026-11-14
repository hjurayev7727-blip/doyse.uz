-- 25.10 «Huquq oilasi» (EKOTIZIM/docs/HUQUQ-OILASI-OSISH.md, 12-poll + 2-poll):
-- 1) «Faol do'st» — yagona qoida: istalgan rejimda (mashq, diagnostika, sinov) kamida 10 ta javob bilan yakunlangan urinish.
--    Mukofot avvalgidek +3 kun (kind = 'mock' — endi «faollashdi» ma'nosida, bir do'st uchun bir marta).
-- 2) Bosqich sovg'alari: 5 faol do'st — elektron kitoblar, 10 — sertifikat + bosma kitob. Sovg'a faqat admin tasdig'idan keyin
--    (firibgarlik belgilari admin sahifasida ko'rinadi). Premium kunlari avtomatik qoladi.
-- 3) Taklifchilar reytingi (hafta/oy) — faol do'stlar soni bo'yicha.

-- 1) Faol do'st
create or replace function public.referral_on_mock() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r uuid;
  n int;
begin
  if new.finished_at is null or old.finished_at is not null then return new; end if;
  if (select count(*) from attempt_answers where attempt_id = new.id) < 10 then return new; end if;
  r := referrer_of(new.user_id);
  if r is null then return new; end if;
  insert into referral_rewards (referrer, referee, kind, days) values (r, new.user_id, 'mock', 3)
  on conflict do nothing;
  if not found then return new; end if;
  perform add_premium_days(r, 3, 'referral');
  select count(*) into n from referral_rewards where referrer = r and kind = 'mock';
  if n >= 5 then insert into referral_milestones (user_id, level) values (r, 5) on conflict do nothing; end if;
  if n >= 10 then insert into referral_milestones (user_id, level) values (r, 10) on conflict do nothing; end if;
  return new;
end $$;

-- 2) Bosqich sovg'alari
create table if not exists public.referral_milestones (
  id          bigserial primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  level       int not null check (level in (5, 10)),
  status      text not null default 'review' check (status in ('review', 'approved', 'sent', 'rejected')),
  note        text,
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid references public.profiles (id) on delete set null,
  unique (user_id, level)
);
alter table public.referral_milestones enable row level security;

-- Admin ko'rinishi: firibgarlik belgilari bilan (hisob-kitob shu yerda, triggerda emas)
--   fast24   — bir sutkada faollashgan do'stlar soni (eng ko'pi)
--   samename — ismi takrorlangan do'stlar
--   gone     — faollashgandan keyin 3 kundan ortiq hech narsa yechmagan do'stlar (faollashuv 3 kundan eski bo'lsa)
create or replace function public.admin_referral_milestones(p_admin uuid) returns table (
  id bigint, user_id uuid, full_name text, telegram_username text, telegram_id bigint, level int, status text, created_at timestamptz,
  active int, fast24 int, samename int, gone int
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  with f as (
    select rw.referrer, rw.created_at as at, p.full_name, p.last_active_on
    from referral_rewards rw join profiles p on p.id = rw.referee where rw.kind = 'mock'
  )
  select m.id, m.user_id, u.full_name, u.telegram_username, u.telegram_id, m.level, m.status, m.created_at,
    (select count(*)::int from f where f.referrer = m.user_id),
    (select coalesce(max(c), 0)::int from (select count(*) c from f where f.referrer = m.user_id group by date_trunc('day', f.at)) x),
    (select (count(*) - count(distinct lower(trim(f.full_name))))::int from f where f.referrer = m.user_id),
    (select count(*)::int from f where f.referrer = m.user_id and f.at < now() - interval '3 days'
       and (f.last_active_on is null or f.last_active_on <= (f.at at time zone 'Asia/Tashkent')::date + 1))
  from referral_milestones m join profiles u on u.id = m.user_id
  where m.status in ('review', 'approved') or m.decided_at > now() - interval '14 days'
  order by (m.status = 'review') desc, m.created_at;
end $$;

create or replace function public.admin_decide_milestone(p_admin uuid, p_id bigint, p_status text) returns table (user_id uuid, telegram_id bigint, full_name text, level int)
language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  if p_status not in ('approved', 'sent', 'rejected') then return; end if;
  return query
  update referral_milestones m set status = p_status, decided_at = now(), decided_by = p_admin
  from profiles u
  where m.id = p_id and u.id = m.user_id
    and (m.status = 'review' or (m.status = 'approved' and p_status = 'sent'))
  returning m.user_id, u.telegram_id, u.full_name, m.level;
end $$;

-- 3) Reyting: faol do'stlar soni (davr ichida faollashganlar)
create or replace function public.admin_ref_top(p_admin uuid, p_days int default 7) returns table (
  user_id uuid, full_name text, telegram_username text, active bigint, total bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  select r.id, r.full_name, r.telegram_username,
    count(*) filter (where rw.created_at >= now() - make_interval(days => greatest(1, least(p_days, 60))))::bigint,
    count(*)::bigint
  from referral_rewards rw join profiles r on r.id = rw.referrer
  where rw.kind = 'mock'
  group by r.id, r.full_name, r.telegram_username
  having count(*) filter (where rw.created_at >= now() - make_interval(days => greatest(1, least(p_days, 60)))) > 0
  order by 4 desc, 5 desc
  limit 20;
end $$;

-- Bildirishnomaga taraqqiyot: taklif qilganning jami faol do'stlari
drop function if exists public.referral_notices();
create function public.referral_notices() returns table (
  id bigint, kind text, days int, amount_uzs int, status text,
  referrer_tg bigint, referrer_bot boolean, referee_tg bigint, referee_bot boolean, referee_name text, referrer_active int
)
language sql stable security definer set search_path = public as $$
  select rw.id, rw.kind, rw.days, rw.amount_uzs, rw.status,
    a.telegram_id, a.bot_enabled, b.telegram_id, b.bot_enabled, split_part(b.full_name, ' ', 1),
    (select count(*)::int from referral_rewards x where x.referrer = rw.referrer and x.kind = 'mock')
  from referral_rewards rw join profiles a on a.id = rw.referrer join profiles b on b.id = rw.referee
  where rw.notified_at is null and rw.status <> 'void' and rw.created_at > now() - interval '7 days'
  order by rw.id limit 200;
$$;

revoke all on function public.admin_referral_milestones(uuid), public.admin_decide_milestone(uuid, bigint, text),
  public.admin_ref_top(uuid, int), public.referral_notices() from public, anon, authenticated;
grant execute on function public.admin_referral_milestones(uuid), public.admin_decide_milestone(uuid, bigint, text),
  public.admin_ref_top(uuid, int), public.referral_notices() to service_role;
