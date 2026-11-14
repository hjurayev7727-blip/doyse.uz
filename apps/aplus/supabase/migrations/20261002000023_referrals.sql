-- Manba havolalari va referal (docs: femidaedu/docs/MARKETING.md, 6.5 va 11).
--   t.me/<bot>?start=src_<kod> — qaysi reklama/kanal/video olib kelganini o'lchash (birinchi tegish saqlanadi)
--   t.me/<bot>?start=ref_<kod> — do'st taklifi. Mukofotlar:
--     oddiy foydalanuvchi: do'sti birinchi sinov imtihonini tugatsa — taklif qilganga +3 kun;
--                          do'sti birinchi marta to'lasa — ikkalasiga +7 kun.
--     hamkor (partner = true yoki o'qituvchi): har to'lovdan 20% — pul (admin to'laydi) yoki shu summaga Premium kunlari.

create table public.bot_starts (
  telegram_id bigint primary key,
  source      text not null,
  referrer    uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index bot_starts_referrer_idx on public.bot_starts (referrer) where referrer is not null;
alter table public.bot_starts enable row level security;
revoke all on public.bot_starts from anon, authenticated;
grant all on public.bot_starts to service_role;

alter table public.profiles
  add column ref_code text unique check (ref_code ~ '^[a-z0-9]{6,16}$'),
  add column partner boolean not null default false,
  add column partner_payout text not null default 'premium' check (partner_payout in ('premium', 'cash'));

create table public.referral_rewards (
  id          bigserial primary key,
  referrer    uuid not null references public.profiles (id) on delete cascade,
  referee     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('mock', 'paid', 'commission')),
  payment_id  bigint references public.payments (id) on delete set null,
  days        int not null default 0 check (days >= 0),
  amount_uzs  int not null default 0 check (amount_uzs >= 0),
  status      text not null default 'credited' check (status in ('credited', 'accrued', 'paid_out', 'void')),
  notified_at timestamptz,
  created_at  timestamptz not null default now()
);
-- Bir do'st uchun "sinov" va "birinchi to'lov" mukofoti bir martadan; komissiya — har to'lovga bitta
create unique index referral_rewards_once on public.referral_rewards (referee, kind) where kind in ('mock', 'paid');
create unique index referral_rewards_payment on public.referral_rewards (payment_id, kind) where kind = 'commission';
create index referral_rewards_referrer_idx on public.referral_rewards (referrer, created_at desc);
alter table public.referral_rewards enable row level security;
revoke all on public.referral_rewards from anon, authenticated;
grant all on public.referral_rewards to service_role;
grant usage on sequence public.referral_rewards_id_seq to service_role;

-- /start parametri: [a-z0-9_], 40 belgigacha; boshqasi — 'organic'
create or replace function public.normalize_source(p text) returns text
language sql immutable as $$
  select case when lower(coalesce(p, '')) ~ '^[a-z0-9_]{1,40}$' then lower(p) else 'organic' end;
$$;

-- Botga birinchi kirish. Referal faqat hali profili yo'q (yangi) va o'zini taklif qilmagan foydalanuvchiga yoziladi.
-- Avval oddiy /start bosib, ro'yxatdan o'tmasdan turib do'st havolasini bossa — referal qo'shiladi.
create or replace function public.bot_record_start(p_telegram bigint, p_source text, p_ref text default null)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  ref_user profiles%rowtype;
  is_new boolean := not exists (select 1 from profiles where telegram_id = p_telegram);
  src text := normalize_source(p_source);
  r uuid;
begin
  if p_ref is not null and is_new then
    select * into ref_user from profiles where ref_code = lower(p_ref);
    if found and ref_user.telegram_id is distinct from p_telegram then r := ref_user.id; end if;
  end if;
  insert into bot_starts (telegram_id, source, referrer) values (p_telegram, src, r)
  on conflict (telegram_id) do update set referrer = excluded.referrer, source = excluded.source, created_at = now()
    where bot_starts.referrer is null and excluded.referrer is not null;
  return jsonb_build_object('new', is_new, 'referrer_name', case when r is not null then split_part(ref_user.full_name, ' ', 1) end);
end $$;

-- Foydalanuvchining referal kodi (birinchi so'rovda yaratiladi)
create or replace function public.ensure_ref_code(p_user uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  c text;
  abc constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
begin
  select ref_code into c from profiles where id = p_user;
  if c is not null then return c; end if;
  loop
    c := (select string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') from generate_series(1, 7));
    exit when not exists (select 1 from profiles where ref_code = c);
  end loop;
  update profiles set ref_code = c where id = p_user and ref_code is null;
  return (select ref_code from profiles where id = p_user);
end $$;

-- Kim taklif qilgan: botga birinchi kirishdagi referal, profil o'sha kirishdan keyin yaratilgan bo'lsa
create or replace function public.referrer_of(p_user uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select bs.referrer from bot_starts bs join profiles p on p.telegram_id = bs.telegram_id
  where p.id = p_user and bs.referrer is not null and bs.referrer <> p_user and p.created_at >= bs.created_at - interval '1 minute';
$$;

-- Premium kunlarini qo'shish (joriy muddat tugagan kundan uzaytiriladi)
create or replace function public.add_premium_days(p_user uuid, p_days int, p_source text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  base timestamptz;
begin
  if p_days <= 0 then return; end if;
  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p_user;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source) values (p_user, 'premium', base, base + make_interval(days => p_days), p_source);
end $$;

-- Sinov imtihoni yakunlanganda: taklif qilganga +3 kun (bir do'st uchun bir marta)
create or replace function public.referral_on_mock() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r uuid;
begin
  if new.mode <> 'mock' or new.finished_at is null or old.finished_at is not null then return new; end if;
  r := referrer_of(new.user_id);
  if r is null then return new; end if;
  insert into referral_rewards (referrer, referee, kind, days) values (r, new.user_id, 'mock', 3)
  on conflict do nothing;
  if found then perform add_premium_days(r, 3, 'referral'); end if;
  return new;
end $$;
create trigger attempts_referral after update of finished_at on public.attempts
  for each row execute function public.referral_on_mock();

-- To'lov tasdiqlanganda (qo'lda yoki Payme): hamkorga 20%, oddiy foydalanuvchiga birinchi to'lovda ikkalasiga +7 kun.
-- Qaytarilgan to'lov — hali to'lanmagan komissiya bekor qilinadi.
create or replace function public.referral_on_payment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r uuid;
  ref profiles%rowtype;
  commission int;
  day_price numeric;
  d int;
begin
  if new.status = 'refunded' and tg_op = 'UPDATE' and old.status = 'paid' then
    update referral_rewards set status = 'void' where payment_id = new.id and status = 'accrued';
    return new;
  end if;
  if new.status <> 'paid' or (tg_op = 'UPDATE' and old.status = 'paid') then return new; end if;
  r := referrer_of(new.user_id);
  if r is null then return new; end if;
  select * into ref from profiles where id = r;

  if ref.partner or ref.role = 'teacher' then
    commission := round(new.amount_uzs * 0.20);
    if commission <= 0 then return new; end if;
    if ref.partner_payout = 'cash' then
      insert into referral_rewards (referrer, referee, kind, payment_id, amount_uzs, status)
      values (r, new.user_id, 'commission', new.id, commission, 'accrued') on conflict do nothing;
    else
      -- Shu summaga Premium: eng arzon 1 oylik tarif narxi / 30 kun (tarif bo'lmasa 49 000)
      select coalesce(min(price_uzs), 49000) / 30.0 into day_price from plans where months = 1 and is_active and offer_until is null;
      d := greatest(1, round(commission / day_price));
      insert into referral_rewards (referrer, referee, kind, payment_id, amount_uzs, days)
      values (r, new.user_id, 'commission', new.id, commission, d) on conflict do nothing;
      if found then perform add_premium_days(r, d, 'referral'); end if;
    end if;
  else
    insert into referral_rewards (referrer, referee, kind, payment_id, days) values (r, new.user_id, 'paid', new.id, 7)
    on conflict do nothing;
    if found then
      perform add_premium_days(r, 7, 'referral');
      perform add_premium_days(new.user_id, 7, 'referral');
    end if;
  end if;
  return new;
end $$;
create trigger payments_referral after insert or update of status on public.payments
  for each row execute function public.referral_on_payment();

-- Bot: "Do'stlarni taklif qilish" ma'lumoti
create or replace function public.bot_referral_info(p_telegram bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p profiles%rowtype;
begin
  select * into p from profiles where telegram_id = p_telegram;
  if not found then return jsonb_build_object('linked', false); end if;
  return jsonb_build_object(
    'linked', true,
    'code', ensure_ref_code(p.id),
    'partner', p.partner or p.role = 'teacher',
    'payout', p.partner_payout,
    'invited', (select count(*) from bot_starts where referrer = p.id),
    'mocks', (select count(*) from referral_rewards where referrer = p.id and kind = 'mock'),
    'paid', (select count(distinct referee) from referral_rewards where referrer = p.id and kind in ('paid', 'commission') and status <> 'void'),
    'days', (select coalesce(sum(days), 0) from referral_rewards where referrer = p.id and status = 'credited'),
    'accrued', (select coalesce(sum(amount_uzs), 0) from referral_rewards where referrer = p.id and status = 'accrued'),
    'paid_out', (select coalesce(sum(amount_uzs), 0) from referral_rewards where referrer = p.id and status = 'paid_out')
  );
end $$;

create or replace function public.bot_set_payout(p_telegram bigint, p_mode text) returns boolean
language sql volatile security definer set search_path = public as $$
  update profiles set partner_payout = p_mode
  where telegram_id = p_telegram and (partner or role = 'teacher') and p_mode in ('premium', 'cash')
  returning true;
$$;

-- Bot xabari kutilayotgan mukofotlar (taklif qilganga; 'paid' — do'stiga ham)
create or replace function public.referral_notices() returns table (
  id bigint, kind text, days int, amount_uzs int, status text,
  referrer_tg bigint, referrer_bot boolean, referee_tg bigint, referee_bot boolean, referee_name text
)
language sql stable security definer set search_path = public as $$
  select rw.id, rw.kind, rw.days, rw.amount_uzs, rw.status,
    a.telegram_id, a.bot_enabled, b.telegram_id, b.bot_enabled, split_part(b.full_name, ' ', 1)
  from referral_rewards rw join profiles a on a.id = rw.referrer join profiles b on b.id = rw.referee
  where rw.notified_at is null and rw.status <> 'void' and rw.created_at > now() - interval '7 days'
  order by rw.id limit 200;
$$;

-- Admin: manbalar bo'yicha voronka
create or replace function public.admin_source_stats(p_admin uuid) returns table (
  source text, starts bigint, users bigint, mock_users bigint, paid_users bigint, revenue_uzs bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  select bs.source, count(*)::bigint, count(p.id)::bigint,
    count(p.id) filter (where exists (select 1 from attempts a where a.user_id = p.id and a.mode = 'mock' and a.finished_at is not null))::bigint,
    count(p.id) filter (where exists (select 1 from payments y where y.user_id = p.id and y.status = 'paid'))::bigint,
    coalesce(sum((select sum(y.amount_uzs) from payments y where y.user_id = p.id and y.status = 'paid')), 0)::bigint
  from bot_starts bs left join profiles p on p.telegram_id = bs.telegram_id
  group by bs.source
  order by count(*) desc;
end $$;

-- Admin: hamkorlar (taklif qilganlar) va to'lanmagan komissiya
create or replace function public.admin_referrers(p_admin uuid) returns table (
  user_id uuid, full_name text, telegram_username text, partner boolean, teacher boolean, payout text,
  invited bigint, paid bigint, days bigint, accrued bigint, paid_out bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  select p.id, p.full_name, p.telegram_username, p.partner, p.role = 'teacher', p.partner_payout,
    (select count(*) from bot_starts s where s.referrer = p.id)::bigint,
    (select count(distinct r.referee) from referral_rewards r where r.referrer = p.id and r.kind in ('paid', 'commission') and r.status <> 'void')::bigint,
    (select coalesce(sum(r.days), 0) from referral_rewards r where r.referrer = p.id and r.status = 'credited')::bigint,
    (select coalesce(sum(r.amount_uzs), 0) from referral_rewards r where r.referrer = p.id and r.status = 'accrued')::bigint,
    (select coalesce(sum(r.amount_uzs), 0) from referral_rewards r where r.referrer = p.id and r.status = 'paid_out')::bigint
  from profiles p
  where p.partner or exists (select 1 from bot_starts s where s.referrer = p.id)
  order by 10 desc, 8 desc, 7 desc
  limit 200;
end $$;

create or replace function public.admin_set_partner(p_admin uuid, p_user uuid, p_on boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return false; end if;
  update profiles set partner = p_on where id = p_user;
  return found;
end $$;

-- Komissiya to'landi (naqd/karta) — hamkorning barcha "accrued" yozuvlari
create or replace function public.admin_payout_partner(p_admin uuid, p_user uuid) returns bigint
language plpgsql volatile security definer set search_path = public as $$
declare
  total bigint;
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return 0; end if;
  with u as (update referral_rewards set status = 'paid_out' where referrer = p_user and status = 'accrued' returning amount_uzs)
  select coalesce(sum(amount_uzs), 0) into total from u;
  return total;
end $$;

revoke all on function public.bot_record_start(bigint, text, text), public.ensure_ref_code(uuid), public.referrer_of(uuid),
  public.add_premium_days(uuid, int, text), public.bot_referral_info(bigint), public.bot_set_payout(bigint, text),
  public.referral_notices(), public.admin_source_stats(uuid), public.admin_referrers(uuid),
  public.admin_set_partner(uuid, uuid, boolean), public.admin_payout_partner(uuid, uuid),
  public.referral_on_mock(), public.referral_on_payment() from public, anon, authenticated;
grant execute on function public.bot_record_start(bigint, text, text), public.ensure_ref_code(uuid), public.referrer_of(uuid),
  public.add_premium_days(uuid, int, text), public.bot_referral_info(bigint), public.bot_set_payout(bigint, text),
  public.referral_notices(), public.admin_source_stats(uuid), public.admin_referrers(uuid),
  public.admin_set_partner(uuid, uuid, boolean), public.admin_payout_partner(uuid, uuid) to service_role;
