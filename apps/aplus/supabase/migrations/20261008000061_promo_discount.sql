-- Promo-kod: chegirma turi (% — Premium/Dars/hammasi), foydalanuvchida faol chegirma (bir martalik, 7 kun),
-- to'lov summalariga avtomatik qo'llanadi (qo'lda, Stars, guruh so'rovi).

alter table public.promo_codes
  add column if not exists kind text not null default 'days' check (kind in ('days', 'discount')),
  add column if not exists pct int check (pct is null or pct between 1 and 90),
  add column if not exists scope text not null default 'all' check (scope in ('all', 'premium', 'dars'));
alter table public.promo_codes alter column days drop not null;
alter table public.promo_codes drop constraint if exists promo_codes_days_check;
alter table public.promo_codes add constraint promo_codes_value_check check (
  (kind = 'days' and days between 1 and 365) or (kind = 'discount' and pct is not null));

alter table public.profiles
  add column if not exists discount_code text,
  add column if not exists discount_pct int,
  add column if not exists discount_scope text,
  add column if not exists discount_until timestamptz;
alter table public.payments add column if not exists promo_code text;

-- Foydalanuvchi uchun narx: faol chegirma (muddati o'tmagan, mos turdagi) bo'lsa — kamaytirilgan
create or replace function public.discount_code_for(p_user uuid, p_scope text) returns text
language sql stable security definer set search_path = public as $$
  select discount_code from profiles
  where id = p_user and discount_code is not null and discount_until > now() and discount_scope in ('all', p_scope);
$$;
create or replace function public.discounted(p_user uuid, p_price int, p_scope text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((
    select (round(p_price * (100 - discount_pct) / 100.0 / 1000) * 1000)::int from profiles
    where id = p_user and discount_code is not null and discount_until > now() and discount_scope in ('all', p_scope)
  ), p_price);
$$;
revoke all on function public.discount_code_for(uuid, text), public.discounted(uuid, int, text) from public, anon;
grant execute on function public.discount_code_for(uuid, text), public.discounted(uuid, int, text) to authenticated, service_role;

create or replace function public.redeem_promo(p_user uuid, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  c promo_codes%rowtype;
begin
  select * into c from promo_codes where code = upper(trim(p_code)) for update;
  if not found or not c.active then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if exists (select 1 from promo_redemptions where code = c.code and user_id = p_user) then return jsonb_build_object('ok', false, 'reason', 'already'); end if;
  if c.max_uses is not null and c.used >= c.max_uses then return jsonb_build_object('ok', false, 'reason', 'used_up'); end if;
  insert into promo_redemptions (code, user_id) values (c.code, p_user);
  update promo_codes set used = used + 1 where code = c.code;
  if c.kind = 'discount' then
    update profiles set discount_code = c.code, discount_pct = c.pct, discount_scope = c.scope,
      discount_until = least(coalesce(c.expires_at, now() + interval '7 days'), now() + interval '7 days')
    where id = p_user;
    return jsonb_build_object('ok', true, 'kind', 'discount', 'pct', c.pct, 'scope', c.scope);
  end if;
  perform public.add_premium_days(p_user, c.days, 'promo');
  return jsonb_build_object('ok', true, 'kind', 'days', 'days', c.days);
end $$;

create or replace function public.create_manual_payment(p_user uuid, p_plan text, p_receipt text, p_sha256 text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pl plans%rowtype;
  new_id bigint;
begin
  if (select fake_receipts from profiles where id = p_user) >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'blocked');
  end if;
  select * into pl from plans where code = p_plan and is_active;
  if not found or not public.plan_available(p_plan, p_user) then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
  if exists (select 1 from payments where user_id = p_user and status = 'pending' and provider = 'manual') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from payments where receipt_sha256 = p_sha256 and status in ('pending', 'paid')) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_receipt');
  end if;
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, plan_code, receipt_sha256, promo_code)
  values (p_user, 'manual', public.discounted(p_user, pl.price_uzs, 'premium'), pl.months, 'pending', p_receipt, pl.code, p_sha256, public.discount_code_for(p_user, 'premium'))
  returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;

create or replace function public.create_group_request(p_user uuid, p_group bigint, p_name text, p_phone text, p_receipt text, p_sha256 text, p_option text default 'oy')
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups%rowtype;
  opt jsonb;
  req_id bigint;
  pay_id bigint;
begin
  if (select fake_receipts from profiles where id = p_user) >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'blocked');
  end if;
  select * into g from groups where id = p_group and accepts_requests and archived_at is null;
  if not found then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
  if g.teacher_id = p_user then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  -- A'zo: muddatsiz bo'lsa — kerak emas; muddatli bo'lsa — uzaytirish (o'rin tekshirilmaydi)
  if exists (select 1 from group_members where group_id = p_group and user_id = p_user and paid_until is null) then
    return jsonb_build_object('ok', false, 'reason', 'member');
  end if;
  if not exists (select 1 from group_members where group_id = p_group and user_id = p_user)
     and g.seats is not null and (select count(*) from group_members where group_id = p_group) >= g.seats then
    return jsonb_build_object('ok', false, 'reason', 'full');
  end if;
  if exists (select 1 from payments where user_id = p_user and status = 'pending' and provider = 'manual') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from payments where receipt_sha256 = p_sha256 and status in ('pending', 'paid')) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_receipt');
  end if;
  opt := public.group_option(p_group, p_option);
  if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
  insert into group_requests (user_id, group_id, full_name, phone, option_code)
  values (p_user, p_group, left(trim(p_name), 120), left(trim(p_phone), 20), p_option)
  returning id into req_id;
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id, promo_code)
  values (p_user, 'manual', public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars'), (opt ->> 'months')::int, 'pending', p_receipt, p_sha256, req_id, public.discount_code_for(p_user, 'dars'))
  returning id into pay_id;
  update group_requests set payment_id = pay_id where id = req_id;
  return jsonb_build_object('ok', true, 'request_id', req_id, 'payment_id', pay_id, 'group_id', p_group, 'teacher_id', g.teacher_id);
end $$;

create or replace function public.record_stars_payment(
  p_user uuid, p_kind text, p_ref text, p_group bigint, p_charge text, p_stars int
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  existing bigint;
  opt jsonb;
  pl plans%rowtype;
  amount int;
  months int;
  plan_code text;
  req_id bigint;
  pay_id bigint;
  base timestamptz;
  p_name text;
  p_phone text;
begin
  select id into existing from payments where provider = 'stars' and external_id = p_charge;
  if existing is not null then return jsonb_build_object('ok', true, 'already', true, 'payment_id', existing); end if;

  if p_kind = 'group' then
    if not exists (select 1 from groups where id = p_group) then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
    opt := public.group_option(p_group, p_ref);
    if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
    amount := public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars');
    months := (opt ->> 'months')::int;
    select coalesce(nullif(full_name, ''), 'Stars'), coalesce(phone, '+0000000') into p_name, p_phone from profiles where id = p_user;
    insert into group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at)
    values (p_user, p_group, left(p_name, 120), left(p_phone, 20), p_ref, 'joined', now())
    returning id into req_id;
  elsif p_kind = 'plan' then
    select * into pl from plans where code = p_ref;
    if not found then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
    amount := public.discounted(p_user, pl.price_uzs, 'premium');
    months := pl.months;
    plan_code := pl.code;
  else
    return jsonb_build_object('ok', false, 'reason', 'kind');
  end if;

  insert into payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, group_request_id, paid_at, promo_code)
  values (p_user, 'stars', amount, months, 'paid', p_charge, plan_code, req_id, now(), public.discount_code_for(p_user, case when p_kind = 'group' then 'dars' else 'premium' end))
  returning id into pay_id;
  -- Chegirma bir martalik: ishlatildi
  update profiles set discount_code = null, discount_pct = null, discount_scope = null, discount_until = null
   where id = p_user and discount_code is not null and discount_code = (select promo_code from payments where id = pay_id);
  if req_id is not null then
    update group_requests set payment_id = pay_id where id = req_id;
    insert into group_members (group_id, user_id, paid_until) values (p_group, p_user, now() + make_interval(months => months))
    on conflict (group_id, user_id) do update
      set paid_until = greatest(now(), coalesce(group_members.paid_until, now())) + make_interval(months => months), expiry_notified_at = null;
  end if;

  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p_user;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
  values (p_user, coalesce(plan_code, 'guruh'), base, base + make_interval(months => months), 'payment', pay_id);

  return jsonb_build_object('ok', true, 'already', false, 'payment_id', pay_id, 'request_id', req_id, 'stars', p_stars);
end $$;

create or replace function public.approve_payment(p_admin uuid, p_payment bigint)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p payments%rowtype;
  base timestamptz;
  gid bigint;
begin
  select * into p from payments where id = p_payment for update;
  if not (public.has_perm(p_admin, 'payments')
          or (p.group_request_id is not null and exists (
                select 1 from group_requests r join groups g on g.id = r.group_id
                where r.id = p.group_request_id and g.teacher_id = p_admin))) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if p.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;

  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p.user_id;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
  values (p.user_id, coalesce(p.plan_code, case when p.group_request_id is not null then 'guruh' else 'premium' end), base, base + make_interval(months => p.months), 'payment', p.id);

  update payments set status = 'paid', paid_at = now(), reviewed_by = p_admin where id = p_payment;
  -- Chegirma bir martalik: to'lov tasdiqlangach o'chadi
  if p.promo_code is not null then
    update profiles set discount_code = null, discount_pct = null, discount_scope = null, discount_until = null
     where id = p.user_id and discount_code = p.promo_code;
  end if;

  if p.group_request_id is not null then
    update group_requests set status = 'joined', decided_at = now() where id = p.group_request_id returning group_id into gid;
    if gid is not null then
      insert into group_members (group_id, user_id, paid_until) values (gid, p.user_id, now() + make_interval(months => p.months))
      on conflict (group_id, user_id) do update
        set paid_until = greatest(now(), coalesce(group_members.paid_until, now())) + make_interval(months => p.months),
            expiry_notified_at = null;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'already', false, 'ends_at', base + make_interval(months => p.months), 'group_id', gid);
end $$;
