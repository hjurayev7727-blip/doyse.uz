-- Guruhga qo'shilganda pulga olingan Premium kuymaydi: ishlatilmagan qismi (haqiqatda to'langan narxdan, kunlarga mutanosib)
-- Dars to'lovidan ayiriladi. Faqat to'lov orqali olingan Premium (sinov/sovrin/promo/do'st — yo'q). (2026-10-07)

alter table public.payments add column if not exists credit_uzs int;

-- Faol pulli Premium obunalarining qolgan qiymati (1000 so'mgacha pastga yaxlitlanadi)
create or replace function public.premium_credit(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((floor(sum(v) / 1000) * 1000)::int, 0) from (
    select coalesce(pay.amount_uzs, 0)
             * extract(epoch from (s.ends_at - greatest(s.starts_at, now())))
             / nullif(extract(epoch from (s.ends_at - s.starts_at)), 0) as v
    from subscriptions s
    cross join lateral (
      select p.amount_uzs from payments p
      where p.status = 'paid' and p.group_request_id is null and p.user_id = s.user_id
        and (p.id = s.payment_id or (s.payment_id is null and p.plan_code = s.plan))
      order by (p.id = s.payment_id) desc nulls last, abs(extract(epoch from (coalesce(p.paid_at, p.created_at) - s.starts_at)))
      limit 1
    ) pay
    where s.user_id = p_user and s.source = 'payment' and s.plan <> 'guruh' and s.ends_at > now()
  ) x;
$$;
revoke all on function public.premium_credit(uuid) from public, anon;
grant execute on function public.premium_credit(uuid) to authenticated, service_role;

-- Qoldiq Dars to'loviga o'tkazilgach: o'sha pulli Premium obunalari yakunlanadi (kelajakdagilari o'chiriladi)
create or replace function public.consume_premium_credit(p_user uuid) returns void
language sql volatile security definer set search_path = public as $$
  delete from subscriptions where user_id = p_user and source = 'payment' and plan <> 'guruh' and starts_at > now();
  update subscriptions set ends_at = now() where user_id = p_user and source = 'payment' and plan <> 'guruh' and ends_at > now();
$$;
revoke all on function public.consume_premium_credit(uuid) from public, anon, authenticated;
grant execute on function public.consume_premium_credit(uuid) to service_role;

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
  -- A'zo ham to'lay oladi: bepul (sinov) a'zo — birinchi to'lov, muddatli — uzaytirish (o'rin tekshirilmaydi)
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
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id, promo_code, credit_uzs)
  values (p_user, 'manual', greatest(0, public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars') - public.premium_credit(p_user)), (opt ->> 'months')::int, 'pending', p_receipt, p_sha256, req_id, public.discount_code_for(p_user, 'dars'),
          least(public.premium_credit(p_user), public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars')))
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
  credit int := 0;
begin
  select id into existing from payments where provider = 'stars' and external_id = p_charge;
  if existing is not null then return jsonb_build_object('ok', true, 'already', true, 'payment_id', existing); end if;

  if p_kind = 'group' then
    if not exists (select 1 from groups where id = p_group) then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
    opt := public.group_option(p_group, p_ref);
    if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
    amount := public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars');
    credit := least(public.premium_credit(p_user), amount);
    amount := amount - credit;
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

  insert into payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, group_request_id, paid_at, promo_code, credit_uzs)
  values (p_user, 'stars', amount, months, 'paid', p_charge, plan_code, req_id, now(), public.discount_code_for(p_user, case when p_kind = 'group' then 'dars' else 'premium' end), nullif(credit, 0))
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

  if credit > 0 then perform public.consume_premium_credit(p_user); end if;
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

  -- Dars to'lovida Premium qoldig'i hisobga olingan bo'lsa — o'sha Premium shu yerda yakunlanadi (guruh Premium'i davom etadi)
  if p.group_request_id is not null and coalesce(p.credit_uzs, 0) > 0 then perform public.consume_premium_credit(p.user_id); end if;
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
