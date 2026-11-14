-- Guruh a'zoligini uzaytirish (muddati bor a'zo qayta so'rov yuborishi mumkin) va promo-kodlar (bepul Premium kunlari).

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
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id)
  values (p_user, 'manual', (opt ->> 'price_uzs')::int, (opt ->> 'months')::int, 'pending', p_receipt, p_sha256, req_id)
  returning id into pay_id;
  update group_requests set payment_id = pay_id where id = req_id;
  return jsonb_build_object('ok', true, 'request_id', req_id, 'payment_id', pay_id, 'group_id', p_group, 'teacher_id', g.teacher_id);
end $$;


create table if not exists public.promo_codes (
  code       text primary key check (code ~ '^[A-Z0-9_-]{3,32}$'),
  days       int not null check (days between 1 and 365),
  max_uses   int check (max_uses is null or max_uses > 0),
  used       int not null default 0,
  expires_at timestamptz,
  active     boolean not null default true,
  note       text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.promo_redemptions (
  code    text not null references public.promo_codes (code) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  at      timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
revoke all on public.promo_codes, public.promo_redemptions from anon, authenticated;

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
  perform public.add_premium_days(p_user, c.days, 'promo');
  return jsonb_build_object('ok', true, 'days', c.days);
end $$;
revoke all on function public.redeem_promo(uuid, text) from public, anon, authenticated;
grant execute on function public.redeem_promo(uuid, text) to service_role;
